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
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-white">
      <header className="sticky top-0 z-40 border-b border-black/[0.03] bg-white/70 backdrop-blur-xl dark:border-white/[0.03] dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <button className="flex items-center gap-3 transition hover:opacity-80" onClick={() => setView("discover")}>
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-ember-400 to-ember-600 text-white shadow-lg shadow-ember-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-2xl font-black tracking-tighter">SparkLink</span>
          </button>
          
          <nav className="hidden items-center gap-1 rounded-2xl bg-slate-100/50 p-1.5 dark:bg-white/5 md:flex">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button 
                key={id} 
                className={`nav-pill ${view === id ? "nav-pill-active" : ""}`} 
                onClick={() => setView(id)}
              >
                <Icon className={`h-4.5 w-4.5 ${view === id ? "text-ember-500" : ""}`} />
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <button 
              className="icon-button hidden sm:grid" 
              aria-label="Toggle dark mode" 
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-slate-600" />}
            </button>
            
            <div className="h-10 w-[1px] bg-slate-200 dark:bg-white/10 hidden sm:block" />

            <div className="flex items-center gap-3 pl-1">
              <div className="hidden text-right text-xs sm:block">
                <p className="font-black text-slate-900 dark:text-white">{user?.name || "Member"}</p>
                <p className="font-bold text-ember-600 uppercase tracking-wider scale-90 origin-right">
                  {user?.verification?.status || "unverified"}
                </p>
              </div>
              <button 
                className="group relative h-11 w-11 overflow-hidden rounded-2xl ring-2 ring-slate-100 transition-all hover:ring-ember-500/30 dark:ring-white/10" 
                onClick={() => setView("profile")}
              >
                <img 
                  src={user?.photos?.[0]?.url || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} 
                  className="h-full w-full object-cover"
                  alt="Avatar"
                />
              </button>
              <button 
                className="icon-button text-slate-400 hover:text-rose-500" 
                aria-label="Log out" 
                onClick={logout}
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
        
        {/* Mobile Nav */}
        <nav className="flex justify-around border-t border-black/[0.03] bg-white px-2 py-1 dark:border-white/[0.03] dark:bg-slate-900 md:hidden">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button 
              key={id} 
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-3 text-[10px] font-black uppercase tracking-widest transition-all ${
                view === id 
                  ? "bg-ember-50 text-ember-600 dark:bg-ember-500/10 dark:text-ember-400" 
                  : "text-slate-400 dark:text-white/30"
              }`} 
              onClick={() => setView(id)}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
