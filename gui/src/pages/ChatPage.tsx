import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  MessageSquare, 
  Settings, 
  History, 
  LayoutGrid, 
  Send, 
  Mic, 
  Bot, 
  User,
  ChevronRight,
  Plus,
  Zap
} from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: Date;
}

const ChatPage = () => {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'chat' | 'integrations' | 'history' | 'settings'>('chat');
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'agent', text: 'Hello! I am your Automation Agent. How can I help you today?', timestamp: new Date() }
  ]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const [ws, setWs] = useState<WebSocket | null>(null);

  useEffect(() => {
    try {
      const socket = new WebSocket('ws://127.0.0.1:8000/chat');
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'text') {
            setMessages(prev => {
              const last = prev[prev.length - 1];
              if (last && last.role === 'agent' && last.id.startsWith('streaming-')) {
                return [...prev.slice(0, -1), { ...last, text: data.content }];
              }
              return [...prev, { id: 'streaming-' + Date.now(), role: 'agent', text: data.content, timestamp: new Date() }];
            });
          }
        } catch (e) {
          console.error("Failed to parse websocket message", e);
        }
      };
      setWs(socket);
      return () => socket.close();
    } catch (e) {
      console.error("WebSocket connection failed", e);
    }
  }, []);

  const handleSend = () => {
    if (!input.trim() || !ws) return;
    
    const newMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };
    
    setMessages([...messages, newMessage]);
    ws.send(input);
    setInput('');
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden relative">
      {/* Mesh Background */}
      <div className="absolute inset-0 bg-mesh-gradient opacity-30 pointer-events-none" />

      {/* Sidebar */}
      <div className="w-72 bg-surface-100 backdrop-blur-3xl border-r border-surface-300 flex flex-col relative z-10">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl bg-premium-btn flex items-center justify-center shadow-lg shadow-accent-blue/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">Agent Alpha</span>
          </div>
          
          <button 
            onClick={() => {
              setMessages([{ id: Date.now().toString(), role: 'agent', text: 'New session started. How can I assist you?', timestamp: new Date() }]);
              setActiveTab('chat');
            }}
            className="w-full py-4 px-4 bg-surface-100 hover:bg-surface-200 rounded-2xl border border-surface-300 flex items-center justify-center gap-3 transition-all mb-8 group active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
            <span className="text-sm font-bold text-white uppercase tracking-widest">New Session</span>
          </button>

          <nav className="space-y-2">
            <NavItem 
              icon={<MessageSquare className="w-4 h-4" />} 
              label="Command Center" 
              active={activeTab === 'chat'} 
              onClick={() => setActiveTab('chat')}
            />
            <NavItem 
              icon={<LayoutGrid className="w-4 h-4" />} 
              label="Integrations" 
              active={activeTab === 'integrations'} 
              onClick={() => setActiveTab('integrations')}
            />
            <NavItem 
              icon={<History className="w-4 h-4" />} 
              label="Task History" 
              active={activeTab === 'history'} 
              onClick={() => setActiveTab('history')}
            />
            <NavItem 
              icon={<Settings className="w-4 h-4" />} 
              label="System Settings" 
              active={activeTab === 'settings'} 
              onClick={() => setActiveTab('settings')}
            />
          </nav>
        </div>
        
        <div className="mt-auto p-8 border-t border-surface-300">
          <div className="flex items-center gap-4 group cursor-pointer" onClick={() => signOut()}>
            <div className="w-10 h-10 rounded-full bg-surface-200 flex items-center justify-center group-hover:ring-2 ring-accent-blue/50 transition-all border border-surface-300">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-bold text-white truncate">{user?.email?.split('@')[0] || 'Operator'}</span>
              <span className="text-[10px] text-gray-500 font-black uppercase tracking-widest group-hover:text-red-400 transition-colors">Sign Out</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col relative z-10">
        {activeTab === 'chat' && (
          <>
            {/* Header */}
            <header className="h-20 border-b border-surface-300 flex items-center justify-between px-10 bg-background/50 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gray-500">
                <span>Sessions</span>
                <ChevronRight className="w-3 h-3 text-gray-700" />
                <span className="text-accent-blue">Main Terminal</span>
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-10 space-y-10 scroll-smooth">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-500`}>
                  <div className={`max-w-3xl flex gap-5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg ${
                      m.role === 'agent' ? 'bg-accent-blue/20 text-accent-blue ring-1 ring-accent-blue/50' : 'bg-surface-200 text-white border border-surface-300'
                    }`}>
                      {m.role === 'agent' ? <Bot className="w-6 h-6" /> : <User className="w-5 h-5" />}
                    </div>
                    <div className={`p-5 rounded-2xl leading-relaxed text-sm ${
                      m.role === 'agent' ? 'bg-surface-100 border border-surface-300 text-gray-200' : 'bg-accent-blue text-white shadow-xl shadow-accent-blue/10'
                    }`}>
                      {m.text}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-10 pt-0">
              <div className="max-w-4xl mx-auto relative group">
                <div className="absolute -inset-0.5 bg-accent-blue/20 rounded-[2rem] blur opacity-0 group-focus-within:opacity-100 transition duration-500" />
                <div className="relative bg-surface-100 rounded-[2rem] border border-surface-300 p-3 flex items-end gap-3 focus-within:border-accent-blue/50 focus-within:bg-surface-200 transition-all shadow-2xl">
                  <button className="p-4 text-gray-500 hover:text-white hover:bg-surface-300 rounded-2xl transition-all">
                    <Mic className="w-5 h-5" />
                  </button>
                  <textarea
                    rows={1}
                    className="flex-1 bg-transparent border-none focus:ring-0 text-white placeholder-gray-600 py-4 resize-none min-h-[56px] max-h-48 text-sm"
                    placeholder="Initialize command sequence..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                  />
                  <button 
                    onClick={handleSend}
                    disabled={!input.trim()}
                    className="p-4 bg-premium-btn disabled:opacity-30 disabled:grayscale rounded-2xl text-white transition-all shadow-xl shadow-accent-blue/20 hover:scale-[1.05] active:scale-[0.95]"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex justify-center gap-8 mt-4">
                  <p className="text-[10px] text-gray-600 uppercase tracking-[0.3em] font-black">
                    Neural Link Active
                  </p>
                  <p className="text-[10px] text-gray-600 uppercase tracking-[0.3em] font-black">
                    Shift+Enter for newline
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'integrations' && (
          <div className="flex-1 flex items-center justify-center animate-in fade-in zoom-in-95 duration-500">
            <div className="text-center p-10 glass rounded-3xl border border-surface-300">
              <LayoutGrid className="w-16 h-16 text-accent-blue mx-auto mb-6 opacity-50" />
              <h3 className="text-xl font-bold text-white mb-2">Integrations Portal</h3>
              <p className="text-gray-500 max-w-sm">Connect your workspace tools to expand your agent's capabilities. Gmail, Slack, and GitHub modules coming soon.</p>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="flex-1 flex items-center justify-center animate-in fade-in zoom-in-95 duration-500">
            <div className="text-center p-10 glass rounded-3xl border border-surface-300">
              <History className="w-16 h-16 text-accent-purple mx-auto mb-6 opacity-50" />
              <h3 className="text-xl font-bold text-white mb-2">Neural Task History</h3>
              <p className="text-gray-500 max-w-sm">A comprehensive audit log of all autonomous actions and decisions performed by your agent.</p>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="flex-1 flex items-center justify-center animate-in fade-in zoom-in-95 duration-500">
            <div className="text-center p-10 glass rounded-3xl border border-surface-300">
              <Settings className="w-16 h-16 text-accent-teal mx-auto mb-6 opacity-50" />
              <h3 className="text-xl font-bold text-white mb-2">Core System Settings</h3>
              <p className="text-gray-500 max-w-sm">Adjust cognitive thresholds, behavioral parameters, and hardware resource allocation.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const NavItem = ({ icon, label, active = false, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick?: () => void }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 ${
    active 
      ? 'bg-accent-blue/10 text-accent-blue border border-accent-blue/20 shadow-[inset_0_0_20px_rgba(59,130,246,0.05)]' 
      : 'text-gray-500 hover:bg-surface-200 hover:text-white'
  }`}>
    <div className={`${active ? 'text-accent-blue' : 'text-gray-600 group-hover:text-white'} transition-colors`}>
      {icon}
    </div>
    <span className="text-xs font-bold uppercase tracking-widest">{label}</span>
  </button>
);

export default ChatPage;
