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

export default function MessageCard({ data, theme }) {
  if (data?.error) {
    return (
      <div className={`w-full border rounded-2xl px-6 py-5 animate-in shake duration-500 ${theme === 'dark' ? 'bg-red-500/10 border-red-500/20 text-red-200' : 'bg-red-50 border-red-200 text-red-700'}`}>
        <p className="text-[10px] uppercase tracking-[0.2em] font-bold mb-2">System Error</p>
        <p className="text-sm opacity-90">{data.message}</p>
      </div>
    )
  }

  const graphData = data?.result ?? data;

  const judge = graphData?.judge ?? graphData?.judge_recommendation;
  if (!judge) return null;

  const solution1 = extractSolutionText(graphData.solution_1, 'solution_1');
  const solution2 = extractSolutionText(graphData.solution_2, 'solution_2');

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
      <div className={`min-w-0 rounded-2xl border overflow-hidden ${theme === 'dark' ? 'bg-[#0b0b14]/90 border-indigo-500/25' : 'bg-white border-slate-200'}`}>
        <SolutionPanel
          title="LLM Solution A"
          content={solution1}
          score={judge.solution_1_score}
          reasoning={judge.solution_1_reasoning}
          icon="A"
          theme={theme}
        />
      </div>
      <div className={`min-w-0 rounded-2xl border overflow-hidden ${theme === 'dark' ? 'bg-[#0b0b14]/90 border-indigo-500/25' : 'bg-white border-slate-200'}`}>
        <SolutionPanel
          title="LLM Solution B"
          content={solution2}
          score={judge.solution_2_score}
          reasoning={judge.solution_2_reasoning}
          icon="B"
          theme={theme}
        />
      </div>
    </div>
  )
}
