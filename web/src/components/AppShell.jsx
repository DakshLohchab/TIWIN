import { Heart, LogOut, MessageCircle, Moon, Radar, Shield, Sparkles, Sun, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const navItems = [
  { id: "discover", label: "Discover", icon: Heart },
  { id: "matches", label: "Matches", icon: MessageCircle },
  { id: "random", label: "Random", icon: Radar },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "admin", label: "Admin", icon: Shield }
];

export function AppShell({ view, setView, dark, setDark, children }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-100 text-ink transition dark:bg-slate-950 dark:text-white">
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/85 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <button className="flex items-center gap-2" onClick={() => setView("discover")}>
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-ember-500 text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-xl font-black">SparkLink</span>
          </button>
          <nav className="hidden items-center gap-1 rounded-full bg-slate-100 p-1 dark:bg-white/10 md:flex">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button key={id} className={`nav-pill ${view === id ? "nav-pill-active" : ""}`} onClick={() => setView(id)}>
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button className="icon-button" aria-label="Toggle dark mode" onClick={() => setDark(!dark)}>
              {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <div className="hidden text-right text-sm sm:block">
              <p className="font-bold">{user?.name || "Member"}</p>
              <p className="text-slate-500 dark:text-white/55">{user?.verification?.status || "unverified"}</p>
            </div>
            <button className="icon-button" aria-label="Log out" onClick={logout}>
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
        <nav className="grid grid-cols-5 gap-1 border-t border-black/5 bg-white p-1 dark:border-white/10 dark:bg-slate-900 md:hidden">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`mobile-tab ${view === id ? "mobile-tab-active" : ""}`} onClick={() => setView(id)}>
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-5">{children}</main>
    </div>
  );
}
