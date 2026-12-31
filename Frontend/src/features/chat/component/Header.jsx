import { useState } from 'react';
import { Menu, Sun, Moon, Share2, Check } from 'lucide-react';

export default function Header({ 
  theme, 
  setTheme, 
  sidebarOpen, 
  setSidebarOpen,
  onShare
}) {
  const [copied, setCopied] = useState(false);

  const handleShareClick = async () => {
    if (onShare) {
      await onShare();
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col w-full">
      <header className="h-14 flex items-center justify-between px-6 shrink-0 w-full">
        <div className="flex items-center gap-4">
          {!sidebarOpen && (
            <button 
              onClick={() => setSidebarOpen(true)}
              className={`p-1.5 rounded-md transition-colors ${theme === 'dark' ? 'hover:bg-indigo-500/10 text-indigo-300/70 hover:text-indigo-200' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          
          <h1 className={`text-sm font-bold tracking-[0.2em] uppercase italic ${theme === 'dark' ? 'text-indigo-100' : 'text-slate-800'}`}>
            CP ARENA
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={handleShareClick}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-xl border text-xs font-bold transition-all ${theme === 'dark' ? 'border-indigo-500/30 text-indigo-200 hover:bg-indigo-500/15 hover:border-indigo-400/60' : 'border-slate-800 text-slate-800 hover:bg-slate-100'}`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Share'}
          </button>
        </div>
      </header>
      <div className={`h-[1px] w-full mx-auto max-w-[calc(100%-3rem)] ${theme === 'dark' ? 'bg-indigo-500/20' : 'bg-slate-800'}`} />
    </div>
  )
}
