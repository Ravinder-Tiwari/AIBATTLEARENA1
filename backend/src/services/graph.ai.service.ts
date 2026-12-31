import { StateSchema, StateGraph, START, END } from "@langchain/langgraph";
import type { GraphNode } from "@langchain/langgraph";
import z from "zod";
import {
  extractTextContent,
  getAvailableModels,
  getDefaultJudgeId,
  getDefaultSelectedIds,
  getModelById,
  getModelEntry,
  markModelUnavailable,
} from "./models.service.js";

export type SolutionResult = {
  modelId: string;
  label: string;
  provider: string;
  badge: string;
  text: string;
  status: "success" | "error";
  error?: string;
  latencyMs: number;
};

export type JudgeEvaluation = {
  modelId: string;
  score: number;
  reasoning: string;
  rank: number;
};

export type JudgeResult = {
  judgeModelId: string;
  judgeLabel: string;
  winnerModelId: string | null;
  summary: string;
  evaluations: JudgeEvaluation[];
};

const MODEL_TIMEOUT_MS = 35000;

function formatFriendlyError(err: any): { message: string; status?: number } {
  const status =
    err?.status ??
    err?.statusCode ??
    err?.response?.status ??
    err?.lc_kwargs?.status;
  const raw = String(err?.message || "Model request failed");

  if (status === 402 || /402|billing|budget/i.test(raw)) {
    return {
      status: 402,
      message: "API billing/budget not available for this model.",
    };
  }
  if (status === 401 || /401|unauthorized|invalid api key/i.test(raw)) {
    return { status: 401, message: "Invalid or unauthorized API key." };
  }
  if (status === 429 || /429|rate limit|quota|resource exhausted/i.test(raw)) {
    return {
      status: 429,
      message: "Free-tier rate limit reached. Try again in a moment.",
    };
  }
  if (status === 404 || /404|not found/i.test(raw)) {
    return { status: 404, message: "Model is currently unavailable." };
  }
  if (/timeout|timed out/i.test(raw)) {
    return { message: "Request timed out. Try again or pick a faster model." };
  }
  return { status, message: raw.slice(0, 180) };
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Request timed out")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function parseJsonFromText(text: string): any | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

const solutionSchema = z.object({
  modelId: z.string(),
  label: z.string(),
  provider: z.string(),
  badge: z.string(),
  text: z.string(),
  status: z.enum(["success", "error"]),
  error: z.string().optional(),
  latencyMs: z.number(),
});

const judgeResultSchema = z.object({
  judgeModelId: z.string(),
  judgeLabel: z.string(),
  winnerModelId: z.string().nullable(),
  summary: z.string(),
  evaluations: z.array(
    z.object({
      modelId: z.string(),
      score: z.number(),
      reasoning: z.string(),
      rank: z.number(),
    })
  ),
});

const state = new StateSchema({
  problem: z.string().default(""),
  selectedModelIds: z.array(z.string()).default([]),
  judgeModelId: z.string().nullable().default(null),
  solutions: z.array(solutionSchema).default([]),
  judge_result: judgeResultSchema.nullable().default(null),
});

const solutionNode: GraphNode<typeof state> = async (currentState) => {
  const ids =
    currentState.selectedModelIds.length > 0
      ? currentState.selectedModelIds
      : getDefaultSelectedIds();

  const tasks = ids.map(async (modelId): Promise<SolutionResult> => {
    const entry = getModelEntry(modelId);
    const label = entry?.label ?? modelId;
    const provider = entry?.provider ?? "unknown";
    const badge = entry?.badge ?? "";
    const started = Date.now();

    try {
      const model = getModelById(modelId);
      const response = await withTimeout(
        model.invoke(currentState.problem),
        MODEL_TIMEOUT_MS
      );
      const text = extractTextContent(response);

      return {
        modelId,
        label,
        provider,
        badge,
        text: text || "Empty response returned by model.",
        status: text ? "success" : "error",
        ...(text ? {} : { error: "Model returned an empty response." }),
        latencyMs: Date.now() - started,
      };
    } catch (err) {
      const friendly = formatFriendlyError(err);
      if (friendly.status === 402 || friendly.status === 401 || friendly.status === 404) {
        markModelUnavailable(modelId, friendly.message);
      }
      return {
        modelId,
        label,
        provider,
        badge,
        text: "",
        status: "error",
        error: friendly.message,
        latencyMs: Date.now() - started,
      };
    }
  });

  const solutions = await Promise.all(tasks);
  return { solutions };
};

const judgeNode: GraphNode<typeof state> = async (currentState) => {
  const successful = currentState.solutions.filter(
    (s) => s.status === "success" && s.text.trim().length > 0
  );

  // Not enough successful answers to run a comparison
  if (successful.length === 0) {
    return { judge_result: null };
  }

  if (successful.length === 1) {
    const only = successful[0];
    return {
      judge_result: {
        judgeModelId: "auto",
        judgeLabel: "Auto",
        winnerModelId: only.modelId,
        summary: `Only ${only.label} succeeded, so it wins by default.`,
        evaluations: [
          {
            modelId: only.modelId,
            score: 10,
            reasoning: "Only successful response returned for this prompt.",
            rank: 1,
          },
        ],
      },
    };
  }

  // Build anonymous blind-evaluation prompt to avoid model name bias
  const labeledResponses = successful
    .map(
      (sol, idx) =>
        `=== Response ${idx + 1} ===\n${sol.text.slice(0, 6000)}`
    )
    .join("\n\n");

  const judgePrompt = `You are an impartial AI judge comparing ${successful.length} anonymous answers to the same user query.

Evaluate each response from 0 to 10 based on:
- Correctness & factual accuracy
- Completeness & depth
- Clarity & structure
- Conciseness (no unnecessary fluff)

Return ONLY valid JSON with this exact shape (no markdown commentary outside JSON):
{
  "summary": "1-2 sentence explanation of which response won and why",
  "evaluations": [
    {
      "index": 1,
      "score": 8.5,
      "reasoning": "Concise 1-2 sentence critique referencing correctness, clarity, and completeness."
    }
  ]
}

User Query:
${currentState.problem.slice(0, 3000)}

${labeledResponses}`;

  // Build fallback list of judge-capable available models
  const allJudgeIds = getAvailableModels()
    .filter((m) => m.available && m.supportsJudge)
    .map((m) => m.id);

  const preferredOrder = [
    ...(currentState.judgeModelId ? [currentState.judgeModelId] : []),
    ...allJudgeIds,
  ];
  const judgeCandidates = [...new Set(preferredOrder)];

  for (const judgeId of judgeCandidates) {
    const judgeEntry = getModelEntry(judgeId);
    if (!judgeEntry) continue;

    try {
      const judgeModel = getModelById(judgeId);
      const rawResponse = await withTimeout(
        judgeModel.invoke(judgePrompt),
        MODEL_TIMEOUT_MS
      );
      const parsed = parseJsonFromText(extractTextContent(rawResponse));

      if (!parsed || !Array.isArray(parsed.evaluations)) {
        continue;
      }

      const evalMap = new Map<number, { score: number; reasoning: string }>();
      for (const item of parsed.evaluations) {
        const idx = Number(item?.index);
        if (!Number.isFinite(idx)) continue;
        const score = Math.max(0, Math.min(10, Number(item?.score ?? 0)));
        evalMap.set(idx, {
          score: Number.isFinite(score) ? Math.round(score * 10) / 10 : 0,
          reasoning: String(item?.reasoning || "No reasoning provided.").trim(),
        });
      }

      const mapped = successful.map((sol, i) => {
        const ev = evalMap.get(i + 1) ?? {
          score: 0,
          reasoning: "No score returned by judge for this response.",
        };
        return {
          modelId: sol.modelId,
          score: ev.score,
          reasoning: ev.reasoning,
          rank: 1,
        };
      });

      const sorted = [...mapped].sort((a, b) => b.score - a.score);
      sorted.forEach((ev, idx) => {
        if (idx > 0 && ev.score === sorted[idx - 1].score) {
          ev.rank = sorted[idx - 1].rank;
        } else {
          ev.rank = idx + 1;
        }
      });

      const winner = sorted[0]?.modelId ?? null;
      const summary =
        typeof parsed.summary === "string" && parsed.summary.trim()
          ? parsed.summary.trim()
          : winner
          ? `${getModelEntry(winner)?.label ?? winner} scored highest.`
          : "Comparison complete.";

      return {
        judge_result: {
          judgeModelId: judgeId,
          judgeLabel: judgeEntry.label,
          winnerModelId: winner,
          summary,
          evaluations: sorted,
        },
      };
    } catch (err) {
      const friendly = formatFriendlyError(err);
      console.warn(
        `Judge model ${judgeId} failed (${friendly.message}), trying next...`
      );
      if (friendly.status === 402 || friendly.status === 401 || friendly.status === 404) {
        markModelUnavailable(judgeId, friendly.message);
      }
    }
  }

  // Honest fallback if every judge model failed (never invent fake scores)
  return {
    judge_result: {
      judgeModelId: "unavailable",
      judgeLabel: "Judge Unavailable",
      winnerModelId: null,
      summary:
        "AI judging was temporarily unavailable (rate limit or timeout). Compare the answers below and pick the best one yourself.",
      evaluations: successful.map((sol, idx) => ({
        modelId: sol.modelId,
        score: 0,
        reasoning: "Judge unavailable — review this response directly.",
        rank: idx + 1,
      })),
    },
  };
};

const graph = new StateGraph(state)
  .addNode("solution", solutionNode)
  .addNode("judge", judgeNode)
  .addEdge(START, "solution")
  .addEdge("solution", "judge")
  .addEdge("judge", END)
  .compile();

export type GraphOptions = {
  selectedModelIds?: string[];
  judgeModelId?: string | null;
};

const useGraph = async (message: string, options: GraphOptions = {}) => {
  const defaultIds = getDefaultSelectedIds();
  const selectedModelIds =
    options.selectedModelIds && options.selectedModelIds.length > 0
      ? options.selectedModelIds
      : defaultIds;
  const judgeModelId = options.judgeModelId ?? getDefaultJudgeId();

  const result = await graph.invoke({
    problem: message,
    selectedModelIds,
    judgeModelId,
  });

  return result;
};

export default useGraph;
