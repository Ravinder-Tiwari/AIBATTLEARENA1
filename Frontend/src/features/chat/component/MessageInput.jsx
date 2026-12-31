import { useState, useRef, useEffect } from 'react';
import { Paperclip, Send, FileText, X, ChevronDown, Check, Sparkles, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toggleSelectedModel, setJudgeModelId } from '../state/chat.slice';

const PROVIDER_DOT = {
  google: 'bg-blue-400',
  cohere: 'bg-emerald-400',
  mistral: 'bg-orange-400',
};

export default function MessageInput({
  theme,
  input,
  setInput,
  handleSend,
  selectedFile,
  setSelectedFile,
  fileInputRef,
  handleFileChange,
  user
}) {
  const dispatch = useDispatch();
  const { loading: authLoading } = useSelector(state => state.auth || {});
  const {
    availableModels = [],
    selectedModels = [],
    judgeModelId = 'auto',
    maxModels = 4,
  } = useSelector(state => state.chat || {});

  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const selectedEntries = availableModels.filter(m => selectedModels.includes(m.id));
  const judgeOptions = availableModels.filter(m => m.available && m.supportsJudge);
  const isDark = theme === 'dark';

  return (
    <footer className="p-4 sm:p-6 pb-8">
      <div className="max-w-5xl mx-auto relative flex flex-col items-center">

        {authLoading && !user ? null : !user ? (
          <div id="login-prompt-box" className={`w-full flex flex-col items-center justify-center p-6 rounded-3xl shadow-lg border transition-all ${isDark ? 'bg-[#0b0b14] border-indigo-500/25' : 'bg-white border-slate-200'}`}>
            <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-800'}`}>Log in to start chatting</h3>
            <p className={`text-sm mb-6 ${isDark ? 'text-white/60' : 'text-slate-500'}`}>You need an account to use the AI Arena.</p>
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className={`px-6 py-2.5 rounded-full text-sm font-bold transition-colors border ${isDark ? 'hover:bg-white/10 text-white border-white/20' : 'hover:bg-slate-50 text-slate-700 border-slate-200'}`}
              >
                Log in
              </Link>
              <Link
                to="/register"
                className={`px-6 py-2.5 rounded-full text-sm font-bold transition-all shadow-sm ${isDark ? 'bg-white text-black hover:bg-white/90' : 'bg-black text-white hover:bg-slate-800'}`}
              >
                Sign up
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Compact Multi-LLM Selector Bar */}
            {availableModels.length > 0 && (
              <div ref={pickerRef} className="w-full mb-2.5 flex flex-wrap items-center justify-between gap-2 relative">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(prev => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                      isDark
                        ? 'bg-white/[0.06] border-white/15 text-white hover:bg-white/10'
                        : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                    <span>Models ({selectedModels.length}/{maxModels})</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${pickerOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {selectedEntries.map(model => (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => dispatch(toggleSelectedModel(model.id))}
                      title={selectedModels.length > 1 ? `Remove ${model.label}` : 'At least 1 model required'}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                        isDark
                          ? 'bg-white/[0.04] border-white/10 text-white/85 hover:border-white/30'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${PROVIDER_DOT[model.provider] || 'bg-slate-400'}`} />
                      <span>{model.label}</span>
                      {selectedModels.length > 1 && <X className="w-3 h-3 opacity-50" />}
                    </button>
                  ))}
                </div>

                {/* Judge selector */}
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border ${
                  isDark
                    ? 'bg-white/[0.04] border-white/10 text-white/70'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}>
                  <Scale className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="font-bold uppercase tracking-wider text-[10px] opacity-70">Judge</span>
                  <select
                    value={judgeModelId}
                    onChange={(e) => dispatch(setJudgeModelId(e.target.value))}
                    className={`bg-transparent outline-none font-semibold text-[11px] cursor-pointer ${
                      isDark ? 'text-white' : 'text-slate-800'
                    }`}
                  >
                    <option value="auto" className={isDark ? 'bg-[#121212] text-white' : 'bg-white text-slate-800'}>
                      Auto
                    </option>
                    {judgeOptions.map(m => (
                      <option
                        key={m.id}
                        value={m.id}
                        className={isDark ? 'bg-[#121212] text-white' : 'bg-white text-slate-800'}
                      >
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Popover Menu */}
                {pickerOpen && (
                  <div
                    className={`absolute left-0 bottom-full mb-2 w-full sm:w-[460px] max-h-72 overflow-y-auto rounded-2xl border p-3 shadow-2xl z-50 ${
                      isDark
                        ? 'bg-[#101018]/95 border-white/15 backdrop-blur-xl text-white'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2 px-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-60">
                        Select 1–{maxModels} free models to compare
                      </span>
                      <button
                        type="button"
                        onClick={() => setPickerOpen(false)}
                        className="text-[11px] font-bold opacity-60 hover:opacity-100"
                      >
                        Done
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {availableModels.map(model => {
                        const isSelected = selectedModels.includes(model.id);
                        const atMax = !isSelected && selectedModels.length >= maxModels;
                        const disabled = !model.available || atMax;

                        return (
                          <button
                            key={model.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => dispatch(toggleSelectedModel(model.id))}
                            title={!model.available ? model.reason : atMax ? `Max ${maxModels} models selected` : model.modelName}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all ${
                              isSelected
                                ? isDark
                                  ? 'bg-orange-500/15 border-orange-500/50 text-white'
                                  : 'bg-orange-50 border-orange-400 text-slate-900'
                                : isDark
                                  ? 'bg-white/[0.03] border-white/10 text-white/80 hover:bg-white/[0.07]'
                                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                            } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full shrink-0 ${PROVIDER_DOT[model.provider] || 'bg-slate-400'}`} />
                                <span className="text-xs font-bold truncate">{model.label}</span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] uppercase opacity-55">{model.provider}</span>
                                <span className="text-[10px] opacity-35">·</span>
                                <span className="text-[10px] opacity-65 truncate">
                                  {model.available ? model.badge : 'Unavailable'}
                                </span>
                              </div>
                            </div>
                            <span className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-orange-500 border-orange-500 text-white'
                                : isDark ? 'border-white/20' : 'border-slate-300'
                            }`}>
                              {isSelected && <Check className="w-3 h-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />

            {selectedFile && (
              <div className="w-full mb-2">
                <div className={`inline-flex px-3 py-1.5 rounded-full text-xs font-medium items-center gap-2 border animate-in zoom-in-95 duration-200 ${isDark ? 'bg-white/5 text-white/80 border-white/10' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                  <FileText className="w-3 h-3" />
                  {selectedFile.name}
                  <button onClick={() => setSelectedFile(null)} className="hover:opacity-70 transition-opacity">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            <div className={`w-full flex items-center pl-4 pr-2 py-1.5 rounded-[1.5rem] shadow-lg border-2 transition-all ${isDark ? 'bg-[#0a0a0a] border-white/20 focus-within:border-orange-500' : 'bg-white border-slate-800 focus-within:border-orange-500'}`}>

              <button
                onClick={() => fileInputRef.current.click()}
                className={`p-2 transition-colors shrink-0 ${isDark ? 'text-white/40 hover:text-white' : 'text-slate-400 hover:text-orange-500'}`}
                title="Upload file"
              >
                <Paperclip className="w-5 h-5" />
              </button>

              <input
                className={`flex-1 bg-transparent border-none focus:ring-0 px-3 py-3 outline-none font-bold text-sm tracking-widest ${isDark ? 'text-white placeholder-white/20' : 'text-slate-800 placeholder-slate-400'}`}
                placeholder="ASK ANYTHING"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    handleSend();
                  }
                }}
              />

              <button
                onClick={handleSend}
                disabled={!input.trim() && !selectedFile}
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all shadow-sm disabled:opacity-50 ${isDark ? 'bg-white text-black hover:bg-white/90' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            </div>

            <p className={`text-[10px] mt-4 font-bold text-center opacity-40 uppercase tracking-tighter ${isDark ? 'text-white' : 'text-slate-800'}`}>
              AI Battle Arena compares selected free LLM models side-by-side. Always verify important info.
            </p>
          </>
        )}
      </div>
    </footer>
  );
}
