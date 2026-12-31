import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import useChat from "../hook/useChat.js";
import useAuth from "../../auth/hook/useAuth.js";
import { useSelector, useDispatch } from 'react-redux';
import { setCurrentChatId } from '../state/chat.slice';

import Sidebar from '../component/Sidebar';
import Header from '../component/Header';
import EmptyState from '../component/EmptyState';
import MessageInput from '../component/MessageInput';
import ChatMessage from '../component/ChatMessage';
import BattleArena3D from '../component/BattleArena3D';
import { useNavigate } from 'react-router';

function Dashboard() {
  const { handleChat, handleVote, handleLoadModels, handleGetMyChats, handleGetMessages, handleCreateProject, handleSetCurrentProject } = useChat();
  const { handleGetMyProfile, handleLogout } = useAuth();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { chats = {}, projects = {}, currentProjectId = null, currentChatId = null, isLoading = false } = useSelector(state => state.chat || {});
  const { user } = useSelector(state => state.auth || {});
  
  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState('dark');
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768);
  const [selectedFile, setSelectedFile] = useState(null);

  const historyList = Object.values(chats).sort((a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated));
  const filteredHistory = historyList.filter(chat => 
    chat.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const currentMessages = currentChatId && chats[currentChatId] ? chats[currentChatId].messages : [];

  const handleShare = async () => {
    const shareText = currentMessages.length > 0
      ? currentMessages.map(m => `${m.role === 'user' ? 'You' : 'AI'}: ${m.content}`).join('\n\n')
      : window.location.href;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
    }
  };

  const endRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    handleGetMyProfile().catch(() => {});
    handleGetMyChats().catch(() => {});
    handleLoadModels().catch(() => {});
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() && !selectedFile) return;
    const currentInput = input;
    const currentFile = selectedFile;
    setInput('');
    setSelectedFile(null);
    try {
      await handleChat({ message: currentInput, chatId: currentChatId });
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) setSelectedFile(file);
  };

  const startNewChat = () => {
    dispatch(setCurrentChatId(null));
    setSidebarOpen(false);
  };

  return (
    <div className={`flex h-screen items-center justify-center transition-colors duration-300 ${theme === 'dark' ? 'bg-[#111]' : 'bg-[#e5e5e5]'}`}>
      <div className={`flex w-full h-full shadow-2xl overflow-hidden relative ${theme === 'dark' ? 'bg-black text-white' : 'bg-white text-slate-900'} font-sans`}>

        <Sidebar 
          theme={theme}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filteredHistory={filteredHistory}
          currentChatId={currentChatId}
          handleGetMessages={handleGetMessages}
          startNewChat={startNewChat}
          handleLogout={handleLogout}
          handleCreateProject={handleCreateProject}
          handleSetCurrentProject={handleSetCurrentProject}
          projects={projects}
          currentProjectId={currentProjectId}
          user={user}
        />

        {/* Main Content */}
        <main className="flex-1 flex flex-col relative min-w-0 z-10 w-full overflow-hidden">
          {/* Background LLM Battle Animation */}
          {theme === 'dark' && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
              <BattleArena3D />
              {/* Model A Energy Orb (Indigo/Blue) */}
              <motion.div
                animate={{
                  x: ['-10%', '12%', '-10%'],
                  y: ['-5%', '8%', '-5%'],
                  scale: [1, 1.18, 1],
                }}
                transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -left-24 top-1/4 w-[420px] h-[420px] rounded-full bg-indigo-600/20 blur-[120px]"
              />
              {/* Model B Energy Orb (Violet/Purple) */}
              <motion.div
                animate={{
                  x: ['10%', '-12%', '10%'],
                  y: ['5%', '-8%', '5%'],
                  scale: [1.15, 0.95, 1.15],
                }}
                transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-24 bottom-1/4 w-[420px] h-[420px] rounded-full bg-violet-600/20 blur-[120px]"
              />
              {/* Center Clash Pulse */}
              <motion.div
                animate={{
                  opacity: [0.08, 0.28, 0.08],
                  scale: [0.85, 1.35, 0.85],
                }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full bg-blue-500/20 blur-[90px]"
              />
              {/* Model A Energy Beam (Left -> Center) */}
              <motion.div
                animate={{
                  x: ['-100%', '45%'],
                  opacity: [0, 0.6, 0],
                }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute top-[42%] left-0 w-1/2 h-[2px] bg-gradient-to-r from-transparent via-indigo-400 to-cyan-300 blur-[1px]"
              />
              {/* Model B Energy Beam (Right -> Center) */}
              <motion.div
                animate={{
                  x: ['100%', '-45%'],
                  opacity: [0, 0.6, 0],
                }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                className="absolute top-[58%] right-0 w-1/2 h-[2px] bg-gradient-to-l from-transparent via-violet-400 to-fuchsia-400 blur-[1px]"
              />
              {/* Center Shockwave Ring */}
              <motion.div
                animate={{
                  scale: [0.2, 2.2],
                  opacity: [0.35, 0],
                }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeOut', delay: 1.2 }}
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border border-indigo-400/30"
              />
            </div>
          )}
          
          <Header 
            theme={theme}
            setTheme={setTheme}
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            onShare={handleShare}
          />

          <div className="flex-1 flex flex-col p-4 sm:p-8 overflow-hidden">
            <div className={`flex-1 w-full ${currentMessages.length === 0 && !isLoading ? 'overflow-y-auto md:overflow-hidden flex items-center justify-center' : 'overflow-y-auto custom-scrollbar'} ${theme === 'dark' ? 'bg-black' : 'bg-white'}`}>
              <div className={`max-w-6xl mx-auto px-4 sm:px-6 w-full ${currentMessages.length === 0 && !isLoading ? 'h-full py-2' : 'py-8 space-y-8 pb-32'}`}>
                
                {currentMessages.length === 0 && !isLoading && <EmptyState theme={theme} user={user} />}

                {currentMessages.map((msg, idx) => (
                  <ChatMessage
                    key={msg.id || idx}
                    msg={msg}
                    idx={idx}
                    theme={theme}
                    chatId={currentChatId}
                    onVote={handleVote}
                  />
                ))}

                {isLoading && (
                  <div className="flex justify-start px-4">
                    <div className="flex gap-4 items-start">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-1 ${theme === 'dark' ? 'bg-white/10 text-white/40' : 'bg-slate-200 text-slate-400'}`}>
                        <Zap className="w-5 h-5 text-orange-500" />
                      </div>
                      <div className={`border px-6 py-4 rounded-2xl flex gap-3 items-center text-sm ${theme === 'dark' ? 'bg-[#141414] border-white/5 text-white/60' : 'bg-white border-slate-200 text-slate-600'}`}>
                        <span className="font-medium tracking-wide">Processing response</span>
                        <span className="flex gap-1">
                          <span className={`w-1 h-1 rounded-full animate-bounce bg-orange-500`} style={{ animationDelay: '0ms' }}></span>
                          <span className={`w-1 h-1 rounded-full animate-bounce bg-orange-500`} style={{ animationDelay: '150ms' }}></span>
                          <span className={`w-1 h-1 rounded-full animate-bounce bg-orange-500`} style={{ animationDelay: '300ms' }}></span>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={endRef} className="h-4" />
              </div>
            </div>
          </div>

          <MessageInput 
            theme={theme}
            input={input}
            setInput={setInput}
            handleSend={handleSend}
            selectedFile={selectedFile}
            setSelectedFile={setSelectedFile}
            fileInputRef={fileInputRef}
            handleFileChange={handleFileChange}
            user={user}
          />
        </main>
      </div>
    </div>
  )
}

export default Dashboard;
