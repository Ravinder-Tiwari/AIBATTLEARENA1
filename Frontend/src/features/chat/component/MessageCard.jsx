import { Crown, Scale } from 'lucide-react';
import SolutionPanel from './SolutionPanel';

function extractSolutionText(raw, key) {
  if (typeof raw !== 'string') return raw ? String(raw) : '';
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        return parsed[key] || parsed.solution_1 || parsed.solution_2 || parsed.message || raw;
      }
    } catch {
      // Not valid JSON, return as-is
    }
  }
  return raw;
}

function normalizeBattleData(rawData) {
  const data = rawData?.result ?? rawData;
  if (!data || typeof data !== 'object') return null;

  // New v2 multi-LLM format
  if (Array.isArray(data.solutions)) {
    const judgeResult = data.judge_result || null;
    const evalById = new Map(
      (judgeResult?.evaluations || []).map(ev => [ev.modelId, ev])
    );

    const items = data.solutions.map((sol, idx) => {
      const ev = evalById.get(sol.modelId);
      return {
        modelId: sol.modelId,
        title: sol.label || sol.modelId,
        provider: sol.provider || '',
        icon: String.fromCharCode(65 + idx),
        content: sol.text || '',
        status: sol.status || 'success',
        error: sol.error,
        latencyMs: sol.latencyMs,
        score: ev?.score,
        rank: ev?.rank,
        reasoning: ev?.reasoning || '',
      };
    });

    return {
      isV2: true,
      items,
      judgeLabel: judgeResult?.judgeLabel || '',
      summary: judgeResult?.summary || '',
      winnerModelId: judgeResult?.winnerModelId || null,
      userVote: data.userVote || null,
    };
  }

  // Legacy 2-model format backward compatibility
  const judge = data?.judge ?? data?.judge_recommendation;
  if (!judge) return null;

  const s1Score = Number(judge.solution_1_score ?? 0);
  const s2Score = Number(judge.solution_2_score ?? 0);
  const winner = s1Score === s2Score ? null : s1Score > s2Score ? 'legacy-1' : 'legacy-2';

  return {
    isV2: false,
    items: [
      {
        modelId: 'legacy-1',
        title: 'LLM Solution A',
        provider: '',
        icon: 'A',
        content: extractSolutionText(data.solution_1, 'solution_1'),
        status: 'success',
        score: s1Score,
        rank: s1Score >= s2Score ? 1 : 2,
        reasoning: judge.solution_1_reasoning || '',
      },
      {
        modelId: 'legacy-2',
        title: 'LLM Solution B',
        provider: '',
        icon: 'B',
        content: extractSolutionText(data.solution_2, 'solution_2'),
        status: 'success',
        score: s2Score,
        rank: s2Score >= s1Score ? 1 : 2,
        reasoning: judge.solution_2_reasoning || '',
      },
    ],
    judgeLabel: 'AI Judge',
    summary: '',
    winnerModelId: winner,
    userVote: data.userVote || null,
  };
}

export default function MessageCard({ data, theme, messageId, chatId, onVote }) {
  const isDark = theme === 'dark';

  if (data?.error) {
    return (
      <div className={`w-full border rounded-2xl px-6 py-5 animate-in shake duration-500 ${isDark ? 'bg-red-500/10 border-red-500/20 text-red-200' : 'bg-red-50 border-red-200 text-red-700'}`}>
        <p className="text-[10px] uppercase tracking-[0.2em] font-bold mb-2">System Error</p>
        <p className="text-sm opacity-90">{data.message}</p>
      </div>
    );
  }

  const normalized = normalizeBattleData(data);
  if (!normalized || normalized.items.length === 0) return null;

  const { items, judgeLabel, summary, winnerModelId, userVote, isV2 } = normalized;
  const winnerItem = items.find(i => i.modelId === winnerModelId);
  const canVote = Boolean(isV2 && messageId && chatId && onVote);

  const rankedItems = [...items]
    .filter(i => i.status === 'success')
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const gridCols =
    items.length === 1
      ? 'grid-cols-1'
      : items.length === 3
        ? 'grid-cols-1 lg:grid-cols-3'
        : 'grid-cols-1 lg:grid-cols-2';

  return (
    <div className="w-full space-y-3">
      {/* Winner & Ranking Summary Bar */}
      {(winnerItem || summary) && items.length > 1 && (
        <div className={`rounded-2xl border px-4 py-3 flex flex-col gap-2 ${
          isDark
            ? 'bg-gradient-to-r from-amber-500/10 via-white/[0.03] to-indigo-500/10 border-white/10'
            : 'bg-gradient-to-r from-amber-50 via-white to-indigo-50 border-slate-200'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {winnerItem ? (
                <>
                  <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className={`text-xs font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Best: {winnerItem.title}
                    {typeof winnerItem.score === 'number' && winnerItem.score > 0 && (
                      <span className="ml-1.5 text-amber-400">({winnerItem.score}/10)</span>
                    )}
                  </span>
                </>
              ) : (
                <>
                  <Scale className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className={`text-xs font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Comparison Complete
                  </span>
                </>
              )}
            </div>

            {judgeLabel && (
              <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                isDark ? 'bg-white/5 border-white/10 text-white/50' : 'bg-white border-slate-200 text-slate-500'
              }`}>
                <Scale className="w-3 h-3" />
                Judge: {judgeLabel}
              </span>
            )}
          </div>

          {summary && (
            <p className={`text-xs leading-relaxed ${isDark ? 'text-white/65' : 'text-slate-600'}`}>
              {summary}
            </p>
          )}

          {rankedItems.length > 1 && rankedItems.some(i => (i.score ?? 0) > 0) && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {rankedItems.map(item => (
                <span
                  key={item.modelId}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    item.modelId === winnerModelId
                      ? isDark
                        ? 'bg-amber-400/15 border-amber-400/35 text-amber-300'
                        : 'bg-amber-100 border-amber-300 text-amber-800'
                      : isDark
                        ? 'bg-white/5 border-white/10 text-white/60'
                        : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  <span>#{item.rank || '-'}</span>
                  <span>{item.title}</span>
                  {item.score > 0 && <span>· {item.score}/10</span>}
                  {item.latencyMs ? <span className="opacity-65">· {(item.latencyMs / 1000).toFixed(1)}s</span> : null}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Side-by-Side Solutions Grid */}
      <div className={`w-full grid ${gridCols} gap-4 items-stretch`}>
        {items.map(item => {
          const isWinner = item.modelId === winnerModelId && items.length > 1;
          const isUserVoted = userVote === item.modelId;
          return (
            <div
              key={item.modelId}
              className={`min-w-0 rounded-2xl border backdrop-blur-xl overflow-hidden transition-all ${
                isWinner
                  ? isDark
                    ? 'bg-white/[0.04] border-amber-400/40 shadow-[0_8px_32px_rgba(251,191,36,0.08)]'
                    : 'bg-white border-amber-300 shadow-sm'
                  : isDark
                    ? 'bg-white/[0.03] border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)]'
                    : 'bg-white border-slate-200'
              }`}
            >
              <SolutionPanel
                title={item.title}
                provider={item.provider}
                content={item.content}
                score={item.score}
                rank={item.rank}
                reasoning={item.reasoning}
                icon={item.icon}
                theme={theme}
                latencyMs={item.latencyMs}
                status={item.status}
                error={item.error}
                isWinner={isWinner}
                isUserVoted={isUserVoted}
                canVote={canVote}
                onVote={() =>
                  onVote({
                    chatId,
                    messageId,
                    winnerModelId: isUserVoted ? null : item.modelId,
                  })
                }
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
