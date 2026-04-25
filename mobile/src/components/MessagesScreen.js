import { useEffect, useState } from "react";
import { FlatList, Image, Pressable, Text, TextInput, View } from "react-native";
import { Send } from "lucide-react-native";
import { endpoints } from "../api/client";
import { getSocket } from "../api/socket";
import { demoMatches } from "./demoData";
import { styles } from "./styles";

export function MessagesScreen({ user }) {
  const [matches, setMatches] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    endpoints.matches().then(({ matches: loaded }) => {
      const next = loaded.length ? loaded : demoMatches;
      setMatches(next);
      setActiveMatch(next[0]);
    }).catch(() => {
      setMatches(demoMatches);
      setActiveMatch(demoMatches[0]);
    });
  }, []);

  useEffect(() => {
    if (!activeMatch?._id) return;
    endpoints.messages(activeMatch._id).then(({ messages: loaded }) => setMessages(loaded)).catch(() =>
      setMessages([
        { _id: "m1", sender: "peer", body: "Hey, glad we matched." },
        { _id: "m2", sender: user?._id, body: "Same here." }
      ])
    );
  }, [activeMatch?._id]);

  async function send() {
    if (!draft.trim() || !activeMatch) return;
    const body = draft.trim();
    setDraft("");
    setMessages((current) => [...current, { _id: `local-${Date.now()}`, sender: user?._id, body }]);
    const socket = await getSocket();
    socket?.emit("message:send", { conversationType: "match", matchId: activeMatch._id, body });
    endpoints.sendMessage(activeMatch._id, { body }).catch(() => {});
  }

  const peer = activeMatch?.participants?.find((participant) => participant._id !== user?._id) || activeMatch?.participants?.[1];

  return (
    <View style={styles.screen}>
      <Text style={styles.kicker}>Messages</Text>
      <Text style={styles.title}>Real-time chat</Text>
      <FlatList
        horizontal
        data={matches}
        keyExtractor={(item) => item._id}
        style={styles.matchStrip}
        renderItem={({ item }) => {
          const matchPeer = item.participants?.find((participant) => participant._id !== user?._id) || item.participants?.[1];
          return (
            <Pressable style={[styles.matchBubble, activeMatch?._id === item._id && styles.matchBubbleActive]} onPress={() => setActiveMatch(item)}>
              <Image source={{ uri: matchPeer?.photos?.[0]?.url }} style={styles.avatar} />
              <Text style={styles.matchName}>{matchPeer?.name || "Match"}</Text>
            </Pressable>
          );
        }}
      />
      <View style={styles.chatPanel}>
        <Text style={styles.chatTitle}>{peer?.name || "Select a match"}</Text>
        <FlatList
          data={messages}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => {
            const mine = item.sender === user?._id;
            return (
              <View style={[styles.messageRow, mine && styles.messageRowMine]}>
                <Text style={[styles.messageBubble, mine && styles.messageBubbleMine]}>{item.body}</Text>
              </View>
            );
          }}
        />
        <View style={styles.composer}>
          <TextInput style={styles.composerInput} value={draft} onChangeText={setDraft} placeholder="Write a message" placeholderTextColor="#94a3b8" />
          <Pressable style={styles.sendButton} onPress={send}>
            <Send color="#fff" size={18} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
