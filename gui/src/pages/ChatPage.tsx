import React, { useState, useEffect, useRef } from 'react';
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
  Plus
} from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: Date;
}

const ChatPage = () => {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'agent', text: 'Hello! I am your Codex Agent. How can I help you today?', timestamp: new Date() }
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
    const socket = new WebSocket('ws://127.0.0.1:8000/chat');
    socket.onmessage = (event) => {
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
    };
    setWs(socket);
    return () => socket.close();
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
    <div className="flex h-screen bg-dark-900 overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 glass border-r border-white/5 flex flex-col">
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-8 h-8 bg-accent-primary rounded-lg flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight">Codex</span>
          </div>
          
          <button className="w-full py-3 px-4 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 flex items-center justify-center space-x-2 transition-all mb-6">
            <Plus className="w-4 h-4" />
            <span className="text-sm font-medium">New Session</span>
          </button>

          <nav className="space-y-2">
            <NavItem icon={<MessageSquare className="w-4 h-4" />} label="Chat" active />
            <NavItem icon={<LayoutGrid className="w-4 h-4" />} label="Integrations" />
            <NavItem icon={<History className="w-4 h-4" />} label="Audit Log" />
            <NavItem icon={<Settings className="w-4 h-4" />} label="Settings" />
          </nav>
        </div>
        
        <div className="mt-auto p-6 border-t border-white/5">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-primary to-accent-secondary flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold">Admin</span>
              <span className="text-xs text-gray-500">Local Operator</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative">
        {/* Header */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 bg-dark-900/50 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center space-x-2 text-sm text-gray-400">
            <span>Sessions</span>
            <ChevronRight className="w-4 h-4" />
            <span className="text-white font-medium">Current Chat</span>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-2xl flex space-x-4 ${m.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  m.role === 'agent' ? 'bg-accent-primary/20 text-accent-primary' : 'bg-white/10 text-white'
                }`}>
                  {m.role === 'agent' ? <Bot className="w-5 h-5" /> : <User className="w-4 h-4" />}
                </div>
                <div className={`p-4 rounded-2xl ${
                  m.role === 'agent' ? 'bg-white/5 border border-white/5 text-gray-200' : 'bg-accent-primary text-white shadow-lg shadow-accent-primary/20'
                }`}>
                  <p className="text-sm leading-relaxed">{m.text}</p>
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-8 pt-0">
          <div className="max-w-4xl mx-auto relative">
            <div className="glass rounded-2xl border border-white/10 p-2 flex items-end space-x-2 focus-within:border-accent-primary/50 transition-all">
              <button className="p-3 text-gray-500 hover:text-white transition-colors">
                <Mic className="w-5 h-5" />
              </button>
              <textarea
                rows={1}
                className="flex-1 bg-transparent border-none focus:ring-0 text-white placeholder-gray-500 py-3 resize-none min-h-[44px] max-h-48"
                placeholder="Ask me anything..."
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
                className="p-3 bg-accent-primary hover:bg-accent-primary/80 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white transition-all shadow-lg shadow-accent-primary/20"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            <p className="text-[10px] text-center mt-3 text-gray-600 uppercase tracking-widest font-bold">
              Autonomous Agent Mode • Press Shift+Enter for new line
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const NavItem = ({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) => (
  <a href="#" className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
    active ? 'bg-accent-primary/10 text-accent-primary border border-accent-primary/20' : 'text-gray-400 hover:bg-white/5 hover:text-white'
  }`}>
    {icon}
    <span className="text-sm font-medium">{label}</span>
  </a>
);

export default ChatPage;
