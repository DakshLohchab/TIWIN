import { useEffect, useMemo, useState } from "react";
import { Image, Send, ShieldCheck } from "lucide-react";
import { endpoints } from "../api/client.js";
import { getSocket } from "../api/socket.js";
import { useAuth } from "../context/AuthContext.jsx";
import { demoMatches } from "../data/demoProfiles.js";

export function MessagingPanel() {
  const { token, user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [activeMatchId, setActiveMatchId] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");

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
      status: "sent"
    };
    setMessages((current) => [...current, optimistic]);
    setDraft("");

    const socket = getSocket(token);
    if (socket?.connected) {
      socket.emit(
        "message:send",
        {
          conversationType: "match",
          matchId: activeMatchId,
          body,
          type,
          mediaUrl: type === "image" ? "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80" : undefined
        },
        () => {}
      );
    } else {
      endpoints.sendMessage(activeMatchId, { body, type }).catch(() => {});
    }
  }

  return (
    <section className="grid min-h-[720px] overflow-hidden rounded-[32px] bg-white shadow-soft dark:bg-slate-900 lg:grid-cols-[320px_1fr]">
      <aside className="border-b border-slate-200 p-4 dark:border-white/10 lg:border-b-0 lg:border-r">
        <h2 className="text-2xl font-black">Matches</h2>
        <div className="mt-4 space-y-2">
          {matches.map((match) => {
            const peer = match.participants?.find((participant) => participant._id !== user?._id) || match.participants?.[1];
            return (
              <button
                key={match._id}
                className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${activeMatchId === match._id ? "bg-ember-50 dark:bg-ember-500/15" : "hover:bg-slate-100 dark:hover:bg-white/10"}`}
                onClick={() => setActiveMatchId(match._id)}
              >
                <img className="h-12 w-12 rounded-full object-cover" src={peer?.photos?.[0]?.url || "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80"} alt={peer?.name} />
                <div>
                  <p className="font-bold">{peer?.name || "Match"}</p>
                  <p className="text-sm text-slate-500 dark:text-white/50">Matched recently</p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex min-h-[620px] flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <img className="h-12 w-12 rounded-full object-cover" src={otherUser?.photos?.[0]?.url || "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80"} alt={otherUser?.name} />
            <div>
              <h3 className="text-lg font-black">{otherUser?.name || "Pick a match"}</h3>
              <p className="flex items-center gap-1 text-sm text-slate-500 dark:text-white/55">
                <ShieldCheck className="h-4 w-4 text-lagoon" />
                Mock E2E encrypted at rest
              </p>
            </div>
          </div>
        </header>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((message) => {
            const mine = String(message.sender) === String(user?._id);
            return (
              <div key={message._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[78%] rounded-3xl px-4 py-3 text-sm ${mine ? "bg-ember-500 text-white" : "bg-slate-100 dark:bg-white/10"}`}>
                  {message.type === "image" && <Image className="mb-2 h-5 w-5" />}
                  <p>{message.body}</p>
                  <p className={`mt-1 text-[11px] ${mine ? "text-white/70" : "text-slate-500"}`}>{message.status || "sent"}</p>
                </div>
              </div>
            );
          })}
        </div>
        <footer className="flex gap-2 border-t border-slate-200 p-4 dark:border-white/10">
          <button className="icon-button" onClick={() => send("image")}>
            <Image className="h-5 w-5" />
          </button>
          <input className="field mt-0" placeholder="Write a message" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => event.key === "Enter" && send()} />
          <button className="primary-button" onClick={() => send()}>
            <Send className="h-4 w-4" />
            Send
          </button>
        </footer>
      </div>
    </section>
  );
}
