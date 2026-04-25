import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Eye, Send, Shuffle, SkipForward, Video } from "lucide-react-native";
import { getSocket } from "../api/socket";
import { styles } from "./styles";

export function RandomScreen({ user }) {
  const [socket, setSocket] = useState(null);
  const [queued, setQueued] = useState(false);
  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    getSocket().then((connected) => {
      setSocket(connected);
      connected?.on("random:matched", ({ session: nextSession }) => {
        setQueued(false);
        setSession(nextSession);
        setMessages([{ _id: "system", sender: "system", body: "Anonymous stranger connected." }]);
      });
      connected?.on("random:message", (message) => setMessages((current) => [...current, message]));
      connected?.on("random:ended", () => {
        setSession(null);
        setQueued(false);
      });
    });
  }, []);

  function start() {
    setQueued(true);
    socket?.emit("random:join", {});
    setTimeout(() => {
      setQueued(false);
      setSession((current) => current || { _id: `demo-${Date.now()}` });
      setMessages((current) => (current.length ? current : [{ _id: "demo", sender: "system", body: "Demo stranger connected." }]));
    }, 1600);
  }

  function send() {
    if (!draft.trim() || !session) return;
    const body = draft.trim();
    setDraft("");
    setMessages((current) => [...current, { _id: `local-${Date.now()}`, sender: user?._id, body }]);
    socket?.emit("message:send", { conversationType: "random", randomSessionId: session._id, body });
  }

  function skip() {
    if (session) socket?.emit("random:skip", { sessionId: session._id });
    setSession(null);
    setQueued(false);
    setMessages([]);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.kicker}>Random</Text>
      <Text style={styles.title}>Anonymous chat</Text>
      <View style={styles.videoBox}>
        <Video color="#19a7a5" size={44} />
        <Text style={styles.videoText}>Video placeholder</Text>
      </View>
      {!session && !queued && (
        <Pressable style={styles.primaryButton} onPress={start}>
          <Shuffle color="#fff" size={18} />
          <Text style={styles.primaryButtonText}>Find someone</Text>
        </Pressable>
      )}
      {queued && <Text style={styles.centerNote}>Finding a safe chat partner...</Text>}
      <View style={styles.chatPanelCompact}>
        {messages.map((message) => {
          const mine = message.sender === user?._id;
          return (
            <View key={message._id} style={[styles.messageRow, mine && styles.messageRowMine]}>
              <Text style={[styles.messageBubble, mine && styles.messageBubbleMine]}>{message.body}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.controlRow}>
        <Pressable style={styles.secondaryButton} onPress={() => socket?.emit("random:reveal", { sessionId: session?._id })}>
          <Eye color="#101828" size={18} />
          <Text style={styles.secondaryButtonText}>Reveal</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={skip}>
          <SkipForward color="#101828" size={18} />
          <Text style={styles.secondaryButtonText}>Skip</Text>
        </Pressable>
      </View>
      <View style={styles.composer}>
        <TextInput style={styles.composerInput} value={draft} onChangeText={setDraft} placeholder="Type anonymously" placeholderTextColor="#94a3b8" />
        <Pressable style={styles.sendButton} onPress={send}>
          <Send color="#fff" size={18} />
        </Pressable>
      </View>
    </View>
  );
}
