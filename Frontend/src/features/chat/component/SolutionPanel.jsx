import { useState, useEffect } from 'react';
import { Crown, Copy, Check, Clock, AlertCircle, ThumbsUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from './CodeBlock';

const PROVIDER_BADGE = {
  google: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  cohere: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  mistral: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
};

export default function SolutionPanel({
  title,
  provider,
  content,
  score,
  rank,
  reasoning,
  icon,
  theme,
  latencyMs,
  status = 'success',
  error,
  isWinner = false,
  isUserVoted = false,
  canVote = false,
  onVote,
}) {
  const [displayedContent, setDisplayedContent] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!content) {
      setDisplayedContent('');
      return;
    }
    const lines = content.split('\n');
    let currentIdx = 0;
    setDisplayedContent('');

    const timer = setInterval(() => {
      if (currentIdx < lines.length) {
        const nextLine = lines[currentIdx];
        setDisplayedContent(prev => prev === '' ? nextLine : prev + '\n' + nextLine);
        currentIdx++;
      } else {
        clearInterval(timer);
      }
    }, 30);

    return () => clearInterval(timer);
  }, [content]);

  const handleCopy = async () => {
    if (!content || !navigator.clipboard) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const getScoreColor = (sc) => {
    if (sc >= 8.5) return theme === 'dark' ? 'bg-amber-400/20 text-amber-300 border-amber-400/40' : 'bg-amber-100 text-amber-800 border-amber-300';
    if (sc >= 7) return theme === 'dark' ? 'bg-white/10 text-white border-white/20' : 'bg-slate-100 text-slate-700 border-slate-200';
    return theme === 'dark' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-red-50 text-red-600 border-red-200';
  };

  const formatLatency = (ms) => {
    if (!ms || ms <= 0) return null;
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
  };

  const isMathText = (text) => {
    if (!text || typeof text !== 'string') return false;
    const hasOperators = /[+\-*\/=<>^]/.test(text);
    const hasNumbers = /\d/.test(text);
    const isDollarEnclosed = /^\s*\$\$.*\$\$\s*$/.test(text) || /^\s*\$.*\$\s*$/.test(text);
    return isDollarEnclosed || (hasOperators && hasNumbers && text.length > 3);
  };

  const isDark = theme === 'dark';
  const latencyLabel = formatLatency(latencyMs);

  return (
    <div className={`flex flex-col h-full min-w-0 transition-colors group/panel ${isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50/50'}`}>
      <div className="p-5 flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-bold border shrink-0 ${
              isWinner
                ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                : isDark ? 'bg-white/5 text-white/60 border-white/10' : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}>
              {isWinner ? <Crown className="w-4 h-4" /> : icon}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className={`text-xs font-bold tracking-wide truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {title}
                </h4>
                {isWinner && (
                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">
                    Winner
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                {provider && (
                  <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${PROVIDER_BADGE[provider] || (isDark ? 'text-white/50 bg-white/5 border-white/10' : 'text-slate-500 bg-slate-100 border-slate-200')}`}>
                    {provider}
                  </span>
                )}
                {latencyLabel && (
                  <span className={`inline-flex items-center gap-1 text-[10px] ${isDark ? 'text-white/40' : 'text-slate-400'}`}>
                    <Clock className="w-2.5 h-2.5" />
                    {latencyLabel}
                  </span>
                )}
                {rank ? (
                  <span className={`text-[10px] font-bold ${isDark ? 'text-white/40' : 'text-slate-400'}`}>
                    #{rank}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {status === 'success' && typeof score === 'number' && score > 0 && (
              <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${getScoreColor(score)}`}>
                {score} / 10
              </div>
            )}
            {status === 'success' && content && (
              <button
                type="button"
                onClick={handleCopy}
                title="Copy response"
                className={`p-1.5 rounded-lg border transition-colors ${isDark ? 'border-white/10 text-white/40 hover:text-white hover:bg-white/10' : 'border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'}`}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        {status === 'error' ? (
          <div className={`rounded-xl border p-4 flex items-start gap-2.5 text-xs ${isDark ? 'bg-red-500/10 border-red-500/20 text-red-200' : 'bg-red-50 border-red-200 text-red-700'}`}>
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold mb-0.5">Model failed to respond</p>
              <p className="opacity-80">{error || 'Please try again or choose another model.'}</p>
            </div>
          </div>
        ) : (
          <div className={`prose prose-sm max-w-none break-words overflow-hidden ${isDark ? 'prose-invert' : 'prose-slate'}`}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                p({ children }) {
                  const textContent = String(children);
                  if (isMathText(textContent)) {
                    return (
                      <div className={`font-mono border rounded-2xl p-4 my-4 text-center text-lg shadow-inner ${isDark ? 'text-white/90 bg-white/5 border-white/10' : 'text-orange-700 bg-orange-50 border-orange-100'}`}>
                        {textContent.replace(/\$/g, '')}
                      </div>
                    );
                  }
                  return <p className={`leading-relaxed break-words ${isDark ? 'text-white/85' : 'text-slate-700'}`}>{children}</p>;
                },
                code({ inline, className, children }) {
                  const match = /language-(\w+)/.exec(className || '');
                  const codeStr = String(children).replace(/\n$/, '');
                  return !inline && match ? (
                    <CodeBlock language={match[1]} codeString={codeStr} theme={theme} />
                  ) : (
                    <code className={`px-1.5 py-0.5 rounded font-mono text-xs ${isDark ? 'bg-white/10 text-white/90' : 'bg-slate-100 text-slate-700'}`}>
                      {children}
                    </code>
                  );
                }
              }}
            >
              {displayedContent}
            </ReactMarkdown>
          </div>
        )}
      </div>

      {/* Footer: Evaluation + Vote */}
      <div className={`px-5 py-4 mt-auto border-t flex flex-col gap-3 ${isDark ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50/50 border-slate-100'}`}>
        {reasoning && (
          <p className={`text-xs leading-relaxed font-light line-clamp-3 group-hover/panel:line-clamp-none transition-all ${isDark ? 'text-white/45' : 'text-slate-500'}`}>
            <span className={`font-bold uppercase tracking-[0.15em] text-[9px] mr-2 ${isDark ? 'text-white/30' : 'text-slate-400'}`}>Evaluation</span>
            {reasoning}
          </p>
        )}

        {status === 'success' && canVote && onVote && (
          <button
            type="button"
            onClick={onVote}
            className={`self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
              isUserVoted
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : isDark
                  ? 'bg-white/[0.04] text-white/60 border-white/10 hover:text-white hover:bg-white/10'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <ThumbsUp className="w-3 h-3" />
            <span>{isUserVoted ? 'Your Pick' : 'Mark as Best'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
