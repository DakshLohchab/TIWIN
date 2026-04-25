import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AdminScreen } from "./src/components/AdminScreen";
import { AuthScreen } from "./src/components/AuthScreen";
import { DiscoverScreen } from "./src/components/DiscoverScreen";
import { MessagesScreen } from "./src/components/MessagesScreen";
import { ProfileScreen } from "./src/components/ProfileScreen";
import { RandomScreen } from "./src/components/RandomScreen";
import { TabBar } from "./src/components/TabBar";
import { api, setToken } from "./src/api/client";
import { disconnectSocket } from "./src/api/socket";
import { styles } from "./src/components/styles";

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [active, setActive] = useState("discover");

  useEffect(() => {
    async function boot() {
      const token = await AsyncStorage.getItem("sparklink.token");
      if (!token) {
        setBooting(false);
        return;
      }
      try {
        await setToken(token);
        const response = await api("/auth/me", { token });
        setUser(response.user);
      } catch {
        await setToken(null);
      } finally {
        setBooting(false);
      }
    }
    boot();
  }, []);

  if (booting) return <SafeAreaView style={styles.safe} />;
  if (!user) return <AuthScreen onAuthed={setUser} />;

  function logout() {
    setToken(null);
    disconnectSocket();
    setUser(null);
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      {active === "discover" && <DiscoverScreen user={user} />}
      {active === "matches" && <MessagesScreen user={user} />}
      {active === "random" && <RandomScreen user={user} />}
      {active === "profile" && <ProfileScreen user={user} setUser={setUser} onLogout={logout} />}
      {active === "admin" && <AdminScreen />}
      <TabBar active={active} setActive={setActive} />
    </SafeAreaView>
  );
}
