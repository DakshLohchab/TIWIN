import { useEffect, useRef, useState } from "react";
import { Clock3, Eye, EyeOff, Send, Shuffle, SkipForward, Video, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { getSocket } from "../api/socket.js";
import { useAuth } from "../context/AuthContext.jsx";
import { motion, AnimatePresence } from "framer-motion";

const SESSION_SECONDS = 10 * 60;

export function RandomChat() {
  const { token, user } = useAuth();
  const [session, setSession] = useState(null);
  const [queued, setQueued] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [remaining, setRemaining] = useState(SESSION_SECONDS);
  const socketRef = useRef(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    socketRef.current = getSocket(token);
    const socket = socketRef.current;
    if (!socket) return;

    const matched = ({ session: nextSession }) => {
      setQueued(false);
      setSession(nextSession);
      setMessages([{ _id: "system", body: "Connected anonymously. Respect the SparkLink guidelines.", sender: "system" }]);
      setRemaining(SESSION_SECONDS);
    };
    const onMessage = (message) => setMessages((current) => [...current, message]);
    const ended = () => {
      setSession(null);
      setQueued(false);
    };
    const revealUpdated = ({ session: nextSession }) => setSession(nextSession);

    socket.on("random:matched", matched);
    socket.on("random:message", onMessage);
    socket.on("random:ended", ended);
    socket.on("random:reveal-updated", revealUpdated);
    return () => {
      socket.off("random:matched", matched);
      socket.off("random:message", onMessage);
      socket.off("random:ended", ended);
      socket.off("random:reveal-updated", revealUpdated);
    };
  }, [token]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (!session) return undefined;
    const timer = setInterval(() => {
      setRemaining((value) => Math.max(value - 1, 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [session]);

  function start() {
    setQueued(true);
    socketRef.current?.emit("random:join", {}, () => {});
    window.setTimeout(() => {
      if (!session) {
        setQueued(false);
        setSession({ _id: `demo-${Date.now()}`, identityRevealed: false, revealConsentedBy: [] });
        setMessages([{ _id: "demo-system", sender: "system", body: "A curious stranger has joined the chat." }]);
      }
    }, 1600);
  }

  function send() {
    if (!draft.trim() || !session) return;
    const body = draft.trim();
    setDraft("");
    setMessages((current) => [...current, { _id: `local-${Date.now()}`, sender: user?._id, body }]);
    socketRef.current?.emit("message:send", {
      conversationType: "random",
      randomSessionId: session._id,
      body
    });
  }

  function reveal() {
    if (!session) return;
    socketRef.current?.emit("random:reveal", { sessionId: session._id });
    setSession((current) => ({
      ...current,
      revealConsentedBy: [...(current?.revealConsentedBy || []), user?._id]
    }));
  }

  function skip() {
    if (session?._id) socketRef.current?.emit("random:skip", { sessionId: session._id });
    setSession(null);
    setMessages([]);
    setQueued(false);
  }

  const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");

  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="overflow-hidden rounded-[40px] bg-white shadow-2xl ring-1 ring-black/[0.03] dark:bg-slate-900">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-white/50 p-6 backdrop-blur-md dark:border-white/5 dark:bg-slate-900/50">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-lagoon">Anonymous Mode</p>
            </div>
            <h2 className="text-3xl font-black tracking-tight">Meet a stranger</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-2xl bg-slate-50 px-4 py-2.5 font-black text-slate-600 ring-1 ring-slate-100 dark:bg-white/5 dark:text-white/70 dark:ring-white/5">
              <Clock3 className="h-4 w-4" />
              {minutes}:{seconds}
            </div>
            {session && (
              <button className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-50 text-rose-500 transition hover:bg-rose-100 dark:bg-rose-500/10" onClick={skip}>
                <SkipForward className="h-5 w-5" />
              </button>
            )}
          </div>
        </header>

        <div className="grid min-h-[640px] lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col bg-slate-50/30 dark:bg-black/10">
            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-6">
              {!session && !queued && (
                <div className="grid h-full place-items-center text-center">
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="max-w-sm">
                    <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-[32px] bg-ember-50 text-ember-500 dark:bg-ember-500/10">
                      <Shuffle className="h-10 w-10" />
                    </div>
                    <h3 className="text-3xl font-black tracking-tight">Jump into a chat</h3>
                    <p className="mt-3 text-slate-500 dark:text-white/50">Your identity is hidden. Chat for 10 minutes, and reveal only if you both agree.</p>
                    <button className="primary-button mx-auto mt-8" onClick={start}>
                      <Sparkles className="h-4 w-4" />
                      Find a Connection
                    </button>
                  </motion.div>
                </div>
              )}
              {queued && (
                <div className="grid h-full place-items-center text-center">
                  <div className="relative">
                    <div className="mx-auto h-24 w-24 animate-spin rounded-full border-[6px] border-ember-100 border-t-ember-500 dark:border-white/5" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <ShieldCheck className="h-8 w-8 text-ember-500" />
                    </div>
                    <p className="mt-8 text-lg font-black tracking-tight">Finding someone safe...</p>
                  </div>
                </div>
              )}
              <AnimatePresence>
                {messages.map((message) => {
                  const mine = message.sender === user?._id;
                  const isSystem = message.sender === "system" || message.sender === "demo-system";
                  return (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={message._id} 
                      className={`flex ${isSystem ? "justify-center py-4" : mine ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[85%] rounded-[24px] px-5 py-3 text-sm font-medium ${
                        isSystem 
                          ? "bg-white text-[11px] font-black uppercase tracking-widest text-slate-400 ring-1 ring-black/[0.03] dark:bg-slate-800" 
                          : mine 
                            ? "bg-ember-500 text-white shadow-lg shadow-ember-500/20" 
                            : "bg-white shadow-sm ring-1 ring-black/[0.03] dark:bg-slate-800 dark:text-white"
                      }`}>
                        {message.body}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
            <footer className="bg-white/50 p-6 backdrop-blur-md dark:bg-slate-900/50">
              <div className="relative flex items-center gap-3 rounded-[28px] bg-white p-2 shadow-xl ring-1 ring-black/[0.03] dark:bg-slate-800">
                <input 
                  className="flex-1 bg-transparent px-4 py-2 text-sm font-medium outline-none dark:text-white disabled:opacity-50" 
                  disabled={!session} 
                  placeholder={session ? "Type anonymously..." : "Connect first to chat"} 
                  value={draft} 
                  onChange={(e) => setDraft(e.target.value)} 
                  onKeyDown={(e) => e.key === "Enter" && send()} 
                />
                <button 
                  className={`grid h-11 w-11 place-items-center rounded-2xl transition-all ${
                    draft.trim() && session ? "bg-ember-500 text-white shadow-lg shadow-ember-500/30" : "bg-slate-100 text-slate-300"
                  }`} 
                  disabled={!session || !draft.trim()} 
                  onClick={send}
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
            </footer>
          </div>

          <aside className="flex flex-col border-l border-slate-100 bg-white/50 p-6 backdrop-blur-md dark:border-white/5 dark:bg-slate-900/50">
            <div className="relative aspect-[3/4] overflow-hidden rounded-[32px] bg-slate-950 shadow-2xl group">
              <div className="absolute inset-0 grid place-items-center text-center p-6">
                <div className="space-y-4">
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/10 text-white/40 backdrop-blur-md">
                    <Video className="h-8 w-8" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-white">Video Placeholder</p>
                    <p className="mt-1 text-xs font-medium text-white/40">Real-time WebRTC feed appears here upon mutual reveal.</p>
                  </div>
                </div>
              </div>
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-black/40 p-3 backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-rose-500" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-white">Live Stream Off</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex-1 space-y-3">
              <button 
                className={`flex w-full items-center justify-between rounded-[24px] p-5 font-black transition-all ${
                  session?.identityRevealed 
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30" 
                    : "bg-white text-slate-700 shadow-sm ring-1 ring-black/[0.03] hover:ring-slate-200 dark:bg-slate-800 dark:text-white"
                }`} 
                disabled={!session} 
                onClick={reveal}
              >
                <div className="flex items-center gap-3">
                  {session?.identityRevealed ? <UserCheck className="h-5 w-5" /> : <EyeOff className="h-5 w-5 text-ember-500" />}
                  <span>{session?.identityRevealed ? "Profile Revealed" : "Reveal Identity"}</span>
                </div>
                {!session?.identityRevealed && <div className="h-2 w-2 rounded-full bg-slate-200" />}
              </button>
              
              <div className="rounded-[28px] border border-dashed border-slate-200 p-4 text-center dark:border-white/10">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Consent required</p>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-white/40">You must both agree to reveal profiles.</p>
              </div>
            </div>

            <button className="secondary-button w-full mt-auto" disabled={!session && !queued} onClick={skip}>
              <SkipForward className="h-4 w-4" />
              Skip to Next
            </button>
          </aside>
        </div>
      </div>

      <aside className="space-y-6">
        <div className="panel border border-black/5 dark:border-white/5">
          <h3 className="panel-title flex items-center gap-2 text-ember-600">
            <ShieldCheck className="h-5 w-5" />
            Safety First
          </h3>
          <div className="mt-4 space-y-4 text-sm text-slate-600 dark:text-white/65">
            <p>Identity is hidden until both opt in. No PII is shared during the anonymous phase.</p>
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-white/5">
              <Clock3 className="h-5 w-5 text-lagoon" />
              <span className="font-bold">10-minute timeout</span>
            </div>
          </div>
        </div>

        <div className="panel border border-black/5 dark:border-white/5">
          <h3 className="panel-title">Moderation</h3>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-white/65">
            All text is scanned for safety. Our <span className="font-bold text-slate-900 dark:text-white">Real-time Trust Score</span> ensures you match with quality partners.
          </p>
        </div>
      </aside>
    </section>
  );
}
