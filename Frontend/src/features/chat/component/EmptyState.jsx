import { motion } from 'framer-motion';
import { Globe, Zap, FileText } from 'lucide-react';

export default function EmptyState({ theme, user }) {
  const displayName = user ? (user.username || user.fullName || 'User') : 'Guest';

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-between h-full text-center pt-4 pb-0"
    >
      <div>
        <h1 className={`text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-2 bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-violet-400 to-blue-500 drop-shadow-[0_0_20px_rgba(99,102,241,0.35)]`}>
          Hello {displayName} 👋
        </h1>
        <h2 className={`text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight ${theme === 'dark' ? 'text-slate-300/60' : 'text-slate-400'}`}>
          How can I help you today?
        </h2>
      </div>
      
      <div className="hidden min-[1052px]:grid grid-cols-3 gap-4 w-full max-w-4xl">
        {[
          { icon: Globe, title: "Compare Reasoning & Logic 🧠", desc: "Test how different LLM models solve complex reasoning prompts side by side" },
          { icon: Zap, title: "Evaluate Speed & Accuracy ⚡", desc: "Benchmark response quality, clarity, and judge scores across models" },
          { icon: FileText, title: "Benchmark Code & Analysis 💻", desc: "Compare technical explanations, code output, and structured solutions" }
        ].map((item, i) => (
          <button key={i} className={`flex flex-col text-left p-4 rounded-2xl border backdrop-blur-md transition-all group ${theme === 'dark' ? 'bg-black/25 border-white/10 hover:border-indigo-400/50 hover:bg-white/[0.06] shadow-[0_8px_32px_rgba(0,0,0,0.35)]' : 'bg-white/70 border-indigo-100 shadow-sm hover:shadow-md'}`}>
            <div className={`p-3 rounded-xl mb-4 inline-flex shadow-sm ${theme === 'dark' ? 'bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-400/30' : 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white'}`}>
              <item.icon className="w-5 h-5" />
            </div>
            <span className={`text-sm font-bold mb-2 ${theme === 'dark' ? 'text-white/90' : 'text-slate-800'}`}>{item.title}</span>
            <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-white/40' : 'text-slate-500'}`}>{item.desc}</p>
          </button>
        ))}
      </div>
    </motion.div>
  )
}
