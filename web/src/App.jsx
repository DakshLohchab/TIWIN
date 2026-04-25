import { useEffect, useState } from "react";
import { AdminPanel } from "./components/AdminPanel.jsx";
import { AppShell } from "./components/AppShell.jsx";
import { AuthScreen } from "./components/AuthScreen.jsx";
import { MessagingPanel } from "./components/MessagingPanel.jsx";
import { ProfileSettings } from "./components/ProfileSettings.jsx";
import { RandomChat } from "./components/RandomChat.jsx";
import { SwipeDeck } from "./components/SwipeDeck.jsx";
import { useAuth } from "./context/AuthContext.jsx";

export function App() {
  const { user, loading } = useAuth();
  const [view, setView] = useState("discover");
  const [dark, setDark] = useState(() => localStorage.getItem("sparklink.theme") === "dark");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("sparklink.theme", dark ? "dark" : "light");
  }, [dark]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-950 text-white">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/15 border-t-ember-500" />
      </div>
    );
  }

  if (!user) return <AuthScreen />;

  return (
    <AppShell view={view} setView={setView} dark={dark} setDark={setDark}>
      {view === "discover" && <SwipeDeck />}
      {view === "matches" && <MessagingPanel />}
      {view === "random" && <RandomChat />}
      {view === "profile" && <ProfileSettings />}
      {view === "admin" && <AdminPanel />}
    </AppShell>
  );
}
