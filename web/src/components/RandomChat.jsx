import { useEffect, useRef, useState } from "react";
import { Clock3, Eye, EyeOff, Send, Shuffle, SkipForward, Video } from "lucide-react";
import { getSocket } from "../api/socket.js";
import { useAuth } from "../context/AuthContext.jsx";

const SESSION_SECONDS = 10 * 60;

export function RandomChat() {
  const { token, user } = useAuth();
  const [session, setSession] = useState(null);
  const [queued, setQueued] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [remaining, setRemaining] = useState(SESSION_SECONDS);
  const socketRef = useRef(null);

  useEffect(() => {
    socketRef.current = getSocket(token);
    const socket = socketRef.current;
    if (!socket) return;

    const matched = ({ session: nextSession }) => {
      setQueued(false);
      setSession(nextSession);
      setMessages([{ _id: "system", body: "You are connected anonymously.", sender: "system" }]);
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
        setMessages([{ _id: "demo-system", sender: "system", body: "Demo stranger connected." }]);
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
    <section className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="overflow-hidden rounded-[32px] bg-white shadow-soft dark:bg-slate-900">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-white/10">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-lagoon">Anonymous random</p>
            <h2 className="text-3xl font-black">Meet a stranger</h2>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 font-bold dark:bg-white/10">
            <Clock3 className="h-4 w-4" />
            {minutes}:{seconds}
          </div>
        </header>

        <div className="grid min-h-[620px] lg:grid-cols-[1fr_300px]">
          <div className="flex flex-col">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {!session && !queued && (
                <div className="grid h-full min-h-[420px] place-items-center text-center">
                  <div className="max-w-sm">
                    <Shuffle className="mx-auto h-12 w-12 text-ember-500" />
                    <h3 className="mt-3 text-2xl font-black">Start an anonymous chat</h3>
                    <p className="mt-2 text-slate-500 dark:text-white/55">Text chat is live. Video is represented as a production placeholder.</p>
                    <button className="primary-button mx-auto mt-5" onClick={start}>
                      <Shuffle className="h-4 w-4" />
                      Find someone
                    </button>
                  </div>
                </div>
              )}
              {queued && (
                <div className="grid h-full min-h-[420px] place-items-center text-center">
                  <div>
                    <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-ember-200 border-t-ember-500" />
                    <p className="mt-4 font-bold">Finding a safe chat partner...</p>
                  </div>
                </div>
              )}
              {messages.map((message) => {
                const mine = message.sender === user?._id;
                return (
                  <div key={message._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[82%] rounded-3xl px-4 py-3 text-sm ${message.sender === "system" ? "bg-lagoon/12 text-lagoon" : mine ? "bg-ember-500 text-white" : "bg-slate-100 dark:bg-white/10"}`}>
                      {message.body}
                    </div>
                  </div>
                );
              })}
            </div>
            <footer className="flex gap-2 border-t border-slate-200 p-4 dark:border-white/10">
              <input className="field mt-0" disabled={!session} placeholder="Type anonymously" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => event.key === "Enter" && send()} />
              <button className="primary-button" disabled={!session} onClick={send}>
                <Send className="h-4 w-4" />
                Send
              </button>
            </footer>
          </div>

          <aside className="border-t border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5 lg:border-l lg:border-t-0">
            <div className="grid aspect-[4/5] place-items-center rounded-[28px] bg-slate-950 text-white">
              <div className="text-center">
                <Video className="mx-auto h-10 w-10 text-lagoon" />
                <p className="mt-3 font-bold">Video placeholder</p>
                <p className="mt-1 text-sm text-white/55">Add WebRTC when moderation is ready.</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2">
              <button className="secondary-button" disabled={!session} onClick={reveal}>
                {session?.identityRevealed ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                Request reveal
              </button>
              <button className="secondary-button" disabled={!session && !queued} onClick={skip}>
                <SkipForward className="h-4 w-4" />
                Skip
              </button>
            </div>
          </aside>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="panel">
          <h3 className="panel-title">Consent reveal</h3>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-white/65">Identity remains hidden until both participants opt in. Sessions expire after ten minutes and can be skipped instantly.</p>
        </div>
        <div className="panel">
          <h3 className="panel-title">Moderation</h3>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-white/65">Chat text is scanned server-side before storage and delivery. Image and selfie verification are mockable extension points.</p>
        </div>
      </aside>
    </section>
  );
}
