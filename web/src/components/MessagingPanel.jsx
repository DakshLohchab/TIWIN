import { useEffect, useMemo, useState, useRef } from "react";
import { Image, Send, ShieldCheck, Sparkles, MoreHorizontal, Phone, Video, Search } from "lucide-react";
import { endpoints } from "../api/client.js";
import { getSocket } from "../api/socket.js";
import { useAuth } from "../context/AuthContext.jsx";
import { demoMatches } from "../data/demoProfiles.js";
import { motion, AnimatePresence } from "framer-motion";

export function MessagingPanel() {
  const { token, user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [activeMatchId, setActiveMatchId] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef(null);

  const activeMatch = useMemo(() => matches.find((match) => match._id === activeMatchId), [matches, activeMatchId]);
  const otherUser = activeMatch?.participants?.find((participant) => participant._id !== user?._id) || activeMatch?.participants?.[1];

  useEffect(() => {
    endpoints
      .matches()
      .then(({ matches: loaded }) => {
        const next = loaded.length ? loaded : demoMatches;
        setMatches(next);
        setActiveMatchId(next[0]?._id || "");
      })
      .catch(() => {
        setMatches(demoMatches);
        setActiveMatchId(demoMatches[0]._id);
      });
  }, []);

  useEffect(() => {
    if (!activeMatchId) return;
    endpoints
      .messages(activeMatchId)
      .then(({ messages: loaded }) => setMessages(loaded))
      .catch(() =>
        setMessages([
          { _id: "m1", sender: otherUser?._id, body: "Hey, glad we matched.", status: "seen" },
          { _id: "m2", sender: user?._id, body: "Same here. Coffee or a walk?", status: "delivered" }
        ])
      );
  }, [activeMatchId, otherUser?._id, user?._id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const socket = getSocket(token);
    if (!socket) return;
    const onMessage = (message) => {
      if (message.match === activeMatchId || message.matchId === activeMatchId) {
        setMessages((current) => [...current, message]);
      }
    };
    socket.on("message:new", onMessage);
    return () => socket.off("message:new", onMessage);
  }, [token, activeMatchId]);

  function send(type = "text") {
    if (!draft.trim() && type === "text") return;
    const body = type === "image" ? "Image shared" : draft.trim();
    const optimistic = {
      _id: `local-${Date.now()}`,
      sender: user?._id,
      body,
      type,
      status: "sent",
      timestamp: new Date().toISOString()
    };
    setMessages((current) => [...current, optimistic]);
    setDraft("");

    const socket = getSocket(token);
    if (socket?.connected) {
      socket.emit(
        "message:send",
        { conversationType: "match", matchId: activeMatchId, body, type },
        () => {}
      );
    } else {
      endpoints.sendMessage(activeMatchId, { body, type }).catch(() => {});
    }
  }

  return (
    <section className="grid min-h-[760px] max-h-[760px] overflow-hidden rounded-[40px] bg-white shadow-2xl ring-1 ring-black/[0.03] dark:bg-slate-900 lg:grid-cols-[360px_1fr]">
      <aside className="flex flex-col border-r border-slate-100 dark:border-white/5">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-black tracking-tight">Messages</h2>
            <button className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-50 text-slate-500 hover:bg-slate-100 dark:bg-white/5 dark:text-white/50">
              <Search className="h-4.5 w-4.5" />
            </button>
          </div>
          
          <div className="mt-6 flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {matches.map((match) => {
              const peer = match.participants?.find((p) => p._id !== user?._id) || match.participants?.[1];
              return (
                <button 
                  key={`avatar-${match._id}`}
                  className="flex-shrink-0 relative group"
                  onClick={() => setActiveMatchId(match._id)}
                >
                  <div className={`h-16 w-16 rounded-[24px] p-1 ring-2 transition-all ${activeMatchId === match._id ? "ring-ember-500" : "ring-transparent group-hover:ring-slate-200"}`}>
                    <img src={peer?.photos?.[0]?.url} className="h-full w-full rounded-[20px] object-cover" alt="" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-4 border-white bg-emerald-500 dark:border-slate-900" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
          {matches.map((match) => {
            const peer = match.participants?.find((p) => p._id !== user?._id) || match.participants?.[1];
            const isActive = activeMatchId === match._id;
            return (
              <button
                key={match._id}
                className={`flex w-full items-center gap-4 rounded-[24px] p-3 text-left transition-all ${isActive ? "bg-ember-50 dark:bg-ember-500/10" : "hover:bg-slate-50 dark:hover:bg-white/5"}`}
                onClick={() => setActiveMatchId(match._id)}
              >
                <div className="relative">
                  <img className="h-14 w-14 rounded-2xl object-cover shadow-sm" src={peer?.photos?.[0]?.url} alt="" />
                  {isActive && <div className="absolute -left-1 top-1/2 -translate-y-1/2 h-8 w-1.5 rounded-full bg-ember-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-0.5">
                    <p className={`font-black truncate ${isActive ? "text-ember-600 dark:text-ember-400" : "text-slate-900 dark:text-white"}`}>
                      {peer?.name || "Match"}
                    </p>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">2m ago</span>
                  </div>
                  <p className="text-sm font-medium text-slate-500 dark:text-white/40 truncate">
                    {isActive ? "Typing..." : "Hey, how's it going?"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex flex-col bg-slate-50/30 dark:bg-black/10">
        <header className="flex items-center justify-between border-b border-slate-100 bg-white/50 px-6 py-4 backdrop-blur-md dark:border-white/5 dark:bg-slate-900/50">
          <div className="flex items-center gap-4">
            <div className="relative">
              <img className="h-12 w-12 rounded-2xl object-cover" src={otherUser?.photos?.[0]?.url} alt="" />
              <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-tight">{otherUser?.name || "Spark User"}</h3>
                {otherUser?.verification?.status === "verified" && <ShieldCheck className="h-5 w-5 text-lagoon" />}
              </div>
              <p className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Online Now</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="icon-button h-10 w-10"><Phone className="h-4.5 w-4.5" /></button>
            <button className="icon-button h-10 w-10"><Video className="h-4.5 w-4.5" /></button>
            <button className="icon-button h-10 w-10"><MoreHorizontal className="h-4.5 w-4.5" /></button>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <div className="rounded-2xl bg-white px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 shadow-sm ring-1 ring-black/[0.03] dark:bg-slate-800">
              Today
            </div>
            <p className="flex items-center gap-2 text-xs font-bold text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Messages are end-to-end encrypted
            </p>
          </div>

          <AnimatePresence initial={false}>
            {messages.map((message) => {
              const mine = String(message.sender) === String(user?._id);
              return (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  key={message._id} 
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div className={`group relative max-w-[70%] space-y-1`}>
                    <div className={`rounded-[26px] px-5 py-3.5 text-sm font-medium shadow-sm ring-1 ring-black/[0.03] ${
                      mine 
                        ? "bg-gradient-to-br from-ember-500 to-ember-600 text-white" 
                        : "bg-white dark:bg-slate-800 dark:text-white"
                    }`}>
                      {message.type === "image" && (
                        <img src={message.mediaUrl} className="mb-2 rounded-xl" alt="" />
                      )}
                      <p className="leading-relaxed">{message.body}</p>
                    </div>
                    <div className={`flex items-center gap-2 px-2 text-[10px] font-bold uppercase tracking-wider ${mine ? "flex-row-reverse text-ember-600" : "text-slate-400"}`}>
                      <span>12:45 PM</span>
                      {mine && <span className="text-emerald-500">Seen</span>}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        <footer className="bg-white/50 p-6 backdrop-blur-md dark:bg-slate-900/50">
          <div className="relative flex items-center gap-3 rounded-[28px] bg-white p-2 shadow-xl ring-1 ring-black/[0.03] dark:bg-slate-800">
            <button className="grid h-11 w-11 place-items-center rounded-2xl text-slate-400 hover:bg-slate-50 hover:text-ember-500 dark:hover:bg-white/5">
              <Image className="h-5.5 w-5.5" onClick={() => send("image")} />
            </button>
            <input 
              className="flex-1 bg-transparent px-2 text-sm font-medium outline-none dark:text-white" 
              placeholder="Type your message..." 
              value={draft} 
              onChange={(e) => setDraft(e.target.value)} 
              onKeyDown={(e) => e.key === "Enter" && send()} 
            />
            <button 
              className={`grid h-11 w-11 place-items-center rounded-2xl transition-all ${
                draft.trim() ? "bg-ember-500 text-white shadow-lg shadow-ember-500/30 scale-100" : "bg-slate-100 text-slate-300 scale-90"
              }`} 
              onClick={() => send()}
              disabled={!draft.trim()}
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
