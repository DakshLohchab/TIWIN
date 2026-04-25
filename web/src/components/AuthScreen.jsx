import { useState } from "react";
import { Heart, Mail, Phone, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const interests = ["music", "travel", "food", "books", "fitness", "gaming", "design", "cinema"];

export function AuthScreen() {
  const auth = useAuth();
  const [mode, setMode] = useState("signup");
  const [error, setError] = useState("");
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
    try {
      if (mode === "signup") {
        await auth.signup({
          name: form.name,
          email: form.email,
          password: form.password,
          birthDate: form.birthDate,
          interests: form.interests
        });
      } else {
        await auth.login({ email: form.email, password: form.password });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePhone() {
    setError("");
    try {
      if (phoneStep === "start") {
        await auth.phoneStart(form.phone);
        setPhoneStep("verify");
      } else {
        await auth.phoneVerify({ phone: form.phone, otp: form.otp });
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleGoogle() {
    setError("");
    try {
      await auth.googleLogin("mock-google-id-token");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <section className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-8 md:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80">
            <ShieldCheck className="h-4 w-4 text-lagoon" />
            Age-gated, moderated, privacy-first matching
          </div>
          <div className="max-w-xl space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ember-500">
                <Heart className="h-7 w-7 fill-white" />
              </span>
              <h1 className="text-5xl font-black tracking-normal md:text-7xl">SparkLink</h1>
            </div>
            <p className="text-lg leading-8 text-white/72">
              Swipe into mutual matches, jump into time-boxed anonymous chats, and reveal identity only when both people agree.
            </p>
          </div>
          <div className="grid max-w-xl grid-cols-3 gap-3 text-sm text-white/70">
            {["Verified profiles", "Live chat", "Admin safety"].map((label) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                {label}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-white/12 bg-white p-3 text-ink shadow-soft">
          <div className="rounded-[22px] bg-slate-50 p-5">
            <div className="mb-5 flex rounded-full bg-slate-200 p-1 text-sm font-semibold">
              {["signup", "login", "phone"].map((item) => (
                <button
                  key={item}
                  className={`flex-1 rounded-full px-3 py-2 capitalize transition ${mode === item ? "bg-white shadow-sm" : "text-slate-500"}`}
                  onClick={() => setMode(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            {mode !== "phone" ? (
              <form className="space-y-4" onSubmit={submitEmail}>
                {mode === "signup" && (
                  <label className="block text-sm font-semibold">
                    Name
                    <input className="field" value={form.name} onChange={(event) => update("name", event.target.value)} />
                  </label>
                )}
                <label className="block text-sm font-semibold">
                  Email
                  <input className="field" type="email" value={form.email} onChange={(event) => update("email", event.target.value)} />
                </label>
                <label className="block text-sm font-semibold">
                  Password
                  <input className="field" type="password" value={form.password} onChange={(event) => update("password", event.target.value)} />
                </label>
                {mode === "signup" && (
                  <>
                    <label className="block text-sm font-semibold">
                      Birth date
                      <input className="field" type="date" value={form.birthDate} onChange={(event) => update("birthDate", event.target.value)} />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {interests.map((interest) => (
                        <button
                          type="button"
                          key={interest}
                          className={`chip ${form.interests.includes(interest) ? "chip-active" : ""}`}
                          onClick={() =>
                            update(
                              "interests",
                              form.interests.includes(interest)
                                ? form.interests.filter((item) => item !== interest)
                                : [...form.interests, interest]
                            )
                          }
                        >
                          {interest}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <button className="primary-button w-full" type="submit">
                  <Mail className="h-4 w-4" />
                  {mode === "signup" ? "Create account" : "Log in"}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <label className="block text-sm font-semibold">
                  Phone
                  <input className="field" value={form.phone} onChange={(event) => update("phone", event.target.value)} />
                </label>
                {phoneStep === "verify" && (
                  <label className="block text-sm font-semibold">
                    OTP
                    <input className="field" value={form.otp} onChange={(event) => update("otp", event.target.value)} />
                  </label>
                )}
                <button className="primary-button w-full" onClick={handlePhone}>
                  <Phone className="h-4 w-4" />
                  {phoneStep === "start" ? "Send OTP" : "Verify OTP"}
                </button>
              </div>
            )}

            <button className="secondary-button mt-4 w-full" onClick={handleGoogle}>
              Continue with Google
            </button>
            <button className="secondary-button mt-3 w-full" onClick={auth.previewLogin}>
              Preview app locally
            </button>
            {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          </div>
        </div>
      </section>
    </main>
  );
}
