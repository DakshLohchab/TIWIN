import { useState } from "react";
import { Camera, Eye, Save, ShieldCheck } from "lucide-react";
import { endpoints } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export function ProfileSettings() {
  const { user, setUser } = useAuth();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: user?.name || "",
    birthDate: user?.birthDate ? user.birthDate.slice(0, 10) : "2000-01-01",
    bio: user?.bio || "",
    interests: user?.interests?.join(", ") || "music, travel, food",
    photoUrl: user?.photos?.[0]?.url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80",
    selfieUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80",
    visibility: user?.privacy?.visibility || "everyone",
    radiusKm: user?.matchPreferences?.radiusKm || 50,
    minAge: user?.matchPreferences?.minAge || 18,
    maxAge: user?.matchPreferences?.maxAge || 45
  });

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setMessage("");
    try {
      const response = await endpoints.updateProfile({
        name: form.name,
        birthDate: form.birthDate,
        bio: form.bio,
        interests: form.interests.split(",").map((item) => item.trim()).filter(Boolean),
        photos: [{ url: form.photoUrl }],
        matchPreferences: {
          minAge: Number(form.minAge),
          maxAge: Number(form.maxAge),
          radiusKm: Number(form.radiusKm),
          interestedIn: ["everyone"]
        }
      });
      const privacy = await endpoints.updatePrivacy({ visibility: form.visibility });
      setUser({ ...response.user, privacy: privacy.privacy });
      setMessage("Profile saved");
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function verify() {
    setMessage("");
    try {
      const { verification } = await endpoints.verifySelfie(form.selfieUrl);
      setUser({ ...user, verification });
      setMessage(`Verification ${verification.status}`);
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="rounded-[32px] bg-white p-5 shadow-soft dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember-600">Profile</p>
            <h2 className="text-3xl font-black">Edit your presence</h2>
          </div>
          <button className="primary-button" onClick={save}>
            <Save className="h-4 w-4" />
            Save
          </button>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-[300px_1fr]">
          <div>
            <img className="aspect-[4/5] w-full rounded-[28px] object-cover" src={form.photoUrl} alt="Profile preview" />
            <label className="mt-4 block text-sm font-semibold">
              Photo URL
              <input className="field" value={form.photoUrl} onChange={(event) => update("photoUrl", event.target.value)} />
            </label>
          </div>
          <div className="grid gap-4">
            <label className="block text-sm font-semibold">
              Name
              <input className="field" value={form.name} onChange={(event) => update("name", event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              Birth date
              <input className="field" type="date" value={form.birthDate} onChange={(event) => update("birthDate", event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              Bio
              <textarea className="field min-h-28" value={form.bio} onChange={(event) => update("bio", event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              Interests
              <input className="field" value={form.interests} onChange={(event) => update("interests", event.target.value)} />
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-sm font-semibold">
                Min age
                <input className="field" type="number" value={form.minAge} onChange={(event) => update("minAge", event.target.value)} />
              </label>
              <label className="block text-sm font-semibold">
                Max age
                <input className="field" type="number" value={form.maxAge} onChange={(event) => update("maxAge", event.target.value)} />
              </label>
              <label className="block text-sm font-semibold">
                Radius km
                <input className="field" type="number" value={form.radiusKm} onChange={(event) => update("radiusKm", event.target.value)} />
              </label>
            </div>
            <label className="block text-sm font-semibold">
              Visibility
              <select className="field" value={form.visibility} onChange={(event) => update("visibility", event.target.value)}>
                <option value="everyone">Everyone</option>
                <option value="matches">Matches only</option>
                <option value="hidden">Hidden</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="panel">
          <h3 className="panel-title">Selfie verification</h3>
          <label className="mt-4 block text-sm font-semibold">
            Selfie URL
            <input className="field" value={form.selfieUrl} onChange={(event) => update("selfieUrl", event.target.value)} />
          </label>
          <button className="secondary-button mt-3 w-full" onClick={verify}>
            <Camera className="h-4 w-4" />
            Verify selfie
          </button>
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-white/65">
            <ShieldCheck className="h-4 w-4 text-lagoon" />
            Current status: {user?.verification?.status || "unverified"}
          </p>
        </div>
        <div className="panel">
          <h3 className="panel-title">Privacy</h3>
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-white/65">
            <Eye className="h-4 w-4 text-lagoon" />
            Visibility can be set to everyone, matches only, or hidden.
          </p>
        </div>
        {message && <div className="rounded-2xl bg-lagoon/12 p-4 text-sm font-semibold text-lagoon">{message}</div>}
      </aside>
    </section>
  );
}
