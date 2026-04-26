import { useState } from "react";
import { Heart, Mail, Phone, ShieldCheck, Sparkles, ArrowRight, Github, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { motion, AnimatePresence } from "framer-motion";

const interests = ["music", "travel", "food", "books", "fitness", "gaming", "design", "cinema"];

export function AuthScreen() {
  const auth = useAuth();
  const [mode, setMode] = useState("signup");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [phoneStep, setPhoneStep] = useState("start");
  const [form, setForm] = useState({
    name: "Demo Member",
    email: "demo@example.com",
    password: "Password123",
    birthDate: "2000-01-01",
    phone: "+15550101010",
    otp: "123456",
    interests: ["music", "travel", "food"]
  });

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submitEmail(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "signup") {
        await auth.signup({
          name: form.name,
          email: form.email,
          password: form.password,
          birthDate: form.birthDate,
          interests: form.interests
        });
        setSignupSuccess(true);
      } else {
        await auth.login({ email: form.email, password: form.password });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePhone() {
    setError("");
    setLoading(true);
    try {
      if (phoneStep === "start") {
        await auth.phoneStart(form.phone);
        setPhoneStep("verify");
      } else {
        await auth.phoneVerify({ phone: form.phone, otp: form.otp });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 selection:bg-ember-500/30">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-ember-600/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-lagoon-600/20 blur-[120px] rounded-full" />
      </div>

      <section className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-16 px-6 py-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold text-white/80 backdrop-blur-md"
          >
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            Moderated & Privacy-First Matching
          </motion.div>

          <div className="space-y-6">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-4"
            >
              <div className="grid h-16 w-16 place-items-center rounded-[24px] bg-gradient-to-br from-ember-400 to-ember-600 shadow-2xl shadow-ember-500/40">
                <Heart className="h-9 w-9 fill-white text-white" />
              </div>
              <h1 className="text-6xl font-black tracking-tighter text-white md:text-8xl">SparkLink</h1>
            </motion.div>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="max-w-xl text-xl leading-relaxed text-slate-400"
            >
              The dating app for <span className="text-white font-bold underline decoration-ember-500/50 underline-offset-4">intent-driven</span> connections. 
              Swipe into matches, chat anonymously, and reveal your identity only when you're ready.
            </motion.p>
          </div>

          <div className="grid max-w-xl grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: "Verified Only", icon: ShieldCheck, color: "text-emerald-400" },
              { label: "Real-time Chat", icon: Sparkles, color: "text-amber-400" },
              { label: "Safe & Secure", icon: ShieldCheck, color: "text-lagoon-400" }
            ].map((item, i) => (
              <motion.div 
                key={item.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="group rounded-3xl border border-white/5 bg-white/[0.03] p-5 transition-all hover:bg-white/[0.06] hover:border-white/10"
              >
                <item.icon className={`h-6 w-6 ${item.color} mb-3`} />
                <p className="font-black text-white text-sm">{item.label}</p>
              </motion.div>
            ))}
          </div>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-[42px] border border-white/10 bg-white/5 p-2 backdrop-blur-2xl shadow-2xl"
        >
          <div className="rounded-[36px] bg-white p-8 text-slate-900">
            <div className="mb-8 flex rounded-2xl bg-slate-100 p-1.5">
              {["signup", "login", "phone"].map((item) => (
                <button
                  key={item}
                  className={`flex-1 rounded-xl py-3 text-sm font-black uppercase tracking-wider transition-all ${
                    mode === item ? "bg-white text-ember-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                  }`}
                  onClick={() => { setMode(item); setError(""); }}
                >
                  {item}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {signupSuccess ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex flex-col items-center justify-center text-center py-8"
                >
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="mb-6"
                  >
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg">
                      <Check className="h-10 w-10 text-white" />
                    </div>
                  </motion.div>
                  <h3 className="text-2xl font-black mb-2">Welcome, {form.name}!</h3>
                  <p className="text-slate-600 mb-6">Your account has been created successfully</p>
                  <div className="space-y-3 w-full">
                    <p className="text-sm text-slate-500">Redirecting to app...</p>
                    <motion.div
                      animate={{ width: "100%" }}
                      transition={{ duration: 2 }}
                      className="h-1 bg-emerald-400 rounded-full"
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {mode !== "phone" ? (
                    <form className="space-y-5" onSubmit={submitEmail}>
                    {mode === "signup" && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Name</label>
                        <input className="field" placeholder="Felix Jones" value={form.name} onChange={(e) => update("name", e.target.value)} />
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Email Address</label>
                      <input className="field" type="email" placeholder="hello@example.com" value={form.email} onChange={(e) => update("email", e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Password</label>
                      <input className="field" type="password" placeholder="••••••••" value={form.password} onChange={(e) => update("password", e.target.value)} />
                    </div>
                    {mode === "signup" && (
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Birth Date</label>
                          <input className="field" type="date" value={form.birthDate} onChange={(e) => update("birthDate", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Interests</label>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {interests.map((interest) => (
                              <button
                                type="button"
                                key={interest}
                                className={`chip py-1.5 px-3 text-xs ${form.interests.includes(interest) ? "chip-active" : ""}`}
                                onClick={() =>
                                  update(
                                    "interests",
                                    form.interests.includes(interest)
                                      ? form.interests.filter((i) => i !== interest)
                                      : [...form.interests, interest]
                                  )
                                }
                              >
                                {interest}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    <button className="primary-button w-full mt-2" type="submit" disabled={loading}>
                      {loading ? (
                        <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }}>
                          ⏳
                        </motion.span>
                      ) : (
                        <>
                          {mode === "signup" ? "Create Free Account" : "Welcome Back"}
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Phone Number</label>
                      <input className="field" placeholder="+1 (555) 000-0000" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
                    </div>
                    {phoneStep === "verify" && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Verification Code</label>
                        <input className="field" placeholder="123456" value={form.otp} onChange={(e) => update("otp", e.target.value)} />
                      </div>
                    )}
                    <button className="primary-button w-full" onClick={handlePhone} disabled={loading}>
                      {loading ? (
                        <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }}>
                          ⏳
                        </motion.span>
                      ) : (
                        <>
                          {phoneStep === "start" ? "Send Code" : "Verify & Continue"}
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </motion.div>
              )}
            </AnimatePresence>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
              <div className="relative flex justify-center text-xs uppercase font-black tracking-widest"><span className="bg-white px-4 text-slate-400">Or continue with</span></div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button className="secondary-button" onClick={() => {}}>
                <Github className="h-4 w-4" />
                Github
              </button>
              <button className="secondary-button" onClick={auth.previewLogin}>
                <Sparkles className="h-4 w-4 text-ember-500" />
                Demo
              </button>
            </div>

            {error && (
              <motion.p 
                initial={{ opacity: 0, y: 5 }} 
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 rounded-2xl bg-rose-50 p-4 text-sm font-bold text-rose-600 border border-rose-100"
              >
                {error}
              </motion.p>
            )}
          </div>
        </motion.div>
      </section>
    </main>
  );
}
