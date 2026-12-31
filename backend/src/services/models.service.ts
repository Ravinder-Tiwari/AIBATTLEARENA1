import { ChatGoogle } from "@langchain/google";
import { ChatMistralAI } from "@langchain/mistralai";
import { ChatCohere } from "@langchain/cohere";
import appConfig from "../config/config.js";

export type ModelProvider = "google" | "cohere" | "mistral";

export type ModelEntry = {
  id: string;
  label: string;
  provider: ModelProvider;
  modelName: string;
  envKey: "GOOGLE_API_KEY" | "COHERE_API_KEY" | "MISTRAL_API_KEY";
  badge: string;
  supportsJudge: boolean;
  defaultSelected?: boolean;
  defaultDisabledReason?: string;
  createInstance: () => ChatGoogle | ChatCohere | ChatMistralAI;
};

export type PublicModelInfo = {
  id: string;
  label: string;
  provider: ModelProvider;
  modelName: string;
  badge: string;
  tier: "free";
  available: boolean;
  supportsJudge: boolean;
  reason?: string;
};

const runtimeUnavailable = new Map<string, string>();

export const MODEL_REGISTRY: ModelEntry[] = [
  // Google Gemini & Gemma 4 (verified working with GOOGLE_API_KEY)
  {
    id: "gemini-3-flash",
    label: "Gemini 3 Flash",
    provider: "google",
    modelName: "gemini-3-flash-preview",
    envKey: "GOOGLE_API_KEY",
    badge: "Fast",
    supportsJudge: true,
    defaultSelected: true,
    createInstance: () =>
      new ChatGoogle({
        apiKey: appConfig.GOOGLE_API_KEY,
        model: "gemini-3-flash-preview",
      }),
  },
  {
    id: "gemini-flash-lite",
    label: "Gemini Flash Lite",
    provider: "google",
    modelName: "gemini-flash-lite-latest",
    envKey: "GOOGLE_API_KEY",
    badge: "Ultra Fast",
    supportsJudge: true,
    createInstance: () =>
      new ChatGoogle({
        apiKey: appConfig.GOOGLE_API_KEY,
        model: "gemini-flash-lite-latest",
      }),
  },
  {
    id: "gemma-4-31b",
    label: "Gemma 4 31B",
    provider: "google",
    modelName: "gemma-4-31b-it",
    envKey: "GOOGLE_API_KEY",
    badge: "Open",
    supportsJudge: false,
    createInstance: () =>
      new ChatGoogle({
        apiKey: appConfig.GOOGLE_API_KEY,
        model: "gemma-4-31b-it",
      }),
  },
  {
    id: "gemma-4-26b",
    label: "Gemma 4 26B A4B",
    provider: "google",
    modelName: "gemma-4-26b-a4b-it",
    envKey: "GOOGLE_API_KEY",
    badge: "Open MoE",
    supportsJudge: false,
    createInstance: () =>
      new ChatGoogle({
        apiKey: appConfig.GOOGLE_API_KEY,
        model: "gemma-4-26b-a4b-it",
      }),
  },

  // Cohere (verified working with COHERE_API_KEY)
  {
    id: "cohere-command-a",
    label: "Command A",
    provider: "cohere",
    modelName: "command-a-03-2025",
    envKey: "COHERE_API_KEY",
    badge: "Flagship",
    supportsJudge: true,
    defaultSelected: true,
    createInstance: () =>
      new ChatCohere({
        apiKey: appConfig.COHERE_API_KEY,
        model: "command-a-03-2025",
      }),
  },
  {
    id: "cohere-command-a-reasoning",
    label: "Command A Reasoning",
    provider: "cohere",
    modelName: "command-a-reasoning-08-2025",
    envKey: "COHERE_API_KEY",
    badge: "Reasoning",
    supportsJudge: true,
    createInstance: () =>
      new ChatCohere({
        apiKey: appConfig.COHERE_API_KEY,
        model: "command-a-reasoning-08-2025",
      }),
  },
  {
    id: "cohere-command-r-plus",
    label: "Command R+",
    provider: "cohere",
    modelName: "command-r-plus-08-2024",
    envKey: "COHERE_API_KEY",
    badge: "Detailed",
    supportsJudge: true,
    createInstance: () =>
      new ChatCohere({
        apiKey: appConfig.COHERE_API_KEY,
        model: "command-r-plus-08-2024",
      }),
  },
  {
    id: "cohere-command-r",
    label: "Command R",
    provider: "cohere",
    modelName: "command-r-08-2024",
    envKey: "COHERE_API_KEY",
    badge: "Balanced",
    supportsJudge: false,
    createInstance: () =>
      new ChatCohere({
        apiKey: appConfig.COHERE_API_KEY,
        model: "command-r-08-2024",
      }),
  },
  {
    id: "cohere-command-r7b",
    label: "Command R 7B",
    provider: "cohere",
    modelName: "command-r7b-12-2024",
    envKey: "COHERE_API_KEY",
    badge: "Lite",
    supportsJudge: false,
    createInstance: () =>
      new ChatCohere({
        apiKey: appConfig.COHERE_API_KEY,
        model: "command-r7b-12-2024",
      }),
  },
  {
    id: "cohere-aya-expanse",
    label: "Aya Expanse 32B",
    provider: "cohere",
    modelName: "c4ai-aya-expanse-32b",
    envKey: "COHERE_API_KEY",
    badge: "Multilingual",
    supportsJudge: false,
    createInstance: () =>
      new ChatCohere({
        apiKey: appConfig.COHERE_API_KEY,
        model: "c4ai-aya-expanse-32b",
      }),
  },
  {
    id: "cohere-north-code",
    label: "North Mini Code",
    provider: "cohere",
    modelName: "north-mini-code-1.0",
    envKey: "COHERE_API_KEY",
    badge: "Coding",
    supportsJudge: false,
    createInstance: () =>
      new ChatCohere({
        apiKey: appConfig.COHERE_API_KEY,
        model: "north-mini-code-1.0",
      }),
  },

  // Mistral (no silent Cohere fallback; disabled when account has no API budget)
  {
    id: "mistral-small",
    label: "Mistral Small",
    provider: "mistral",
    modelName: "mistral-small-latest",
    envKey: "MISTRAL_API_KEY",
    badge: "General",
    supportsJudge: true,
    defaultDisabledReason: "Unavailable on current Mistral key (402 no API budget)",
    createInstance: () =>
      new ChatMistralAI({
        apiKey: appConfig.MISTRAL_API_KEY,
        model: "mistral-small-latest",
      }),
  },
];

const modelByIdMap = new Map<string, ModelEntry>(
  MODEL_REGISTRY.map((entry) => [entry.id, entry])
);

const instanceCache = new Map<string, ChatGoogle | ChatCohere | ChatMistralAI>();

export function markModelUnavailable(id: string, reason: string) {
  runtimeUnavailable.set(id, reason);
}

export function isModelAvailable(entry: ModelEntry): { available: boolean; reason?: string } {
  if (!appConfig[entry.envKey]) {
    return { available: false, reason: `${entry.envKey} is not configured` };
  }
  const runtimeReason = runtimeUnavailable.get(entry.id);
  if (runtimeReason) {
    return { available: false, reason: runtimeReason };
  }
  if (entry.defaultDisabledReason) {
    return { available: false, reason: entry.defaultDisabledReason };
  }
  return { available: true };
}

export function getAvailableModels(): PublicModelInfo[] {
  return MODEL_REGISTRY.map((entry) => {
    const status = isModelAvailable(entry);
    return {
      id: entry.id,
      label: entry.label,
      provider: entry.provider,
      modelName: entry.modelName,
      badge: entry.badge,
      tier: "free",
      available: status.available,
      supportsJudge: entry.supportsJudge,
      ...(status.reason ? { reason: status.reason } : {}),
    };
  });
}

export function getModelEntry(id: string): ModelEntry | undefined {
  return modelByIdMap.get(id);
}

export function getModelById(id: string): ChatGoogle | ChatCohere | ChatMistralAI {
  const entry = modelByIdMap.get(id);
  if (!entry) {
    throw new Error(`Unknown model ID: ${id}`);
  }
  const status = isModelAvailable(entry);
  if (!status.available) {
    throw new Error(`Model ${entry.label} is unavailable: ${status.reason}`);
  }
  const cached = instanceCache.get(id);
  if (cached) return cached;

  const instance = entry.createInstance();
  instanceCache.set(id, instance);
  return instance;
}

export function getDefaultSelectedIds(): string[] {
  const defaults = MODEL_REGISTRY.filter(
    (entry) => entry.defaultSelected && isModelAvailable(entry).available
  ).map((entry) => entry.id);

  if (defaults.length >= 2) return defaults.slice(0, 2);

  const available = MODEL_REGISTRY.filter(
    (entry) => isModelAvailable(entry).available
  ).map((entry) => entry.id);

  return available.slice(0, 2);
}

export function getDefaultJudgeId(): string | null {
  const preferred = MODEL_REGISTRY.find(
    (entry) => entry.supportsJudge && isModelAvailable(entry).available
  );
  return preferred?.id ?? null;
}

export function extractTextContent(response: any): string {
  if (!response) return "";
  if (typeof response === "string") return response;
  if (typeof response.text === "string" && response.text.length > 0) {
    return response.text;
  }
  if (typeof response.content === "string") {
    return response.content;
  }
  if (Array.isArray(response.content)) {
    return response.content
      .map((part: any) => {
        if (typeof part === "string") return part;
        if (typeof part?.text === "string") return part.text;
        return "";
      })
      .join("")
      .trim();
  }
  return String(response.content ?? "");
}

// Legacy exports kept for backward compatibility (e.g., title.service.js)
export const geminiModel = new ChatGoogle({
  apiKey: appConfig.GOOGLE_API_KEY,
  model: "gemini-3-flash-preview",
});

export const cohereModel = new ChatCohere({
  apiKey: appConfig.COHERE_API_KEY,
  model: "command-a-03-2025",
});
