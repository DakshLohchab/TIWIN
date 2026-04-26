import { useState } from "react";
import { Camera, Eye, Save, ShieldCheck, Upload, Trash2, Plus } from "lucide-react";
import { endpoints } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { motion } from "framer-motion";

export function ProfileSettings() {
  const { user, setUser } = useAuth();
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState(user?.photos || []);
  const [uploading, setUploading] = useState(false);
  
  const [form, setForm] = useState({
    name: user?.name || "",
    birthDate: user?.birthDate ? user.birthDate.slice(0, 10) : "2000-01-01",
    bio: user?.bio || "",
    interests: user?.interests?.join(", ") || "music, travel, food",
    selfieUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80",
    visibility: user?.privacy?.visibility || "everyone",
    radiusKm: user?.matchPreferences?.radiusKm || 50,
    minAge: user?.matchPreferences?.minAge || 18,
    maxAge: user?.matchPreferences?.maxAge || 45
  });

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function showMessage(text, type = "success") {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(""), 3000);
  }

  async function handlePhotoUpload(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    try {
      for (const file of files) {
        if (photos.length >= 9) {
          showMessage("Maximum 9 photos allowed", "error");
          break;
        }
        
        if (file.size > 5 * 1024 * 1024) {
          showMessage("File size must be less than 5MB", "error");
          continue;
        }

        const uploadedPhoto = await endpoints.uploadPhoto(file);
        setPhotos([...photos, uploadedPhoto.photo]);
        showMessage("Photo uploaded successfully!");
      }
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setUploading(false);
    }
  }

  async function removePhoto(photoUrl) {
    try {
      await endpoints.removePhoto(photoUrl);
      setPhotos(photos.filter(p => p.url !== photoUrl));
      showMessage("Photo removed");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function save() {
    setLoading(true);
    try {
      const response = await endpoints.updateProfile({
        name: form.name,
        birthDate: form.birthDate,
        bio: form.bio,
        interests: form.interests.split(",").map((item) => item.trim()).filter(Boolean),
        photos: photos,
        matchPreferences: {
          minAge: Number(form.minAge),
          maxAge: Number(form.maxAge),
          radiusKm: Number(form.radiusKm),
          interestedIn: ["everyone"]
        }
      });
      const privacy = await endpoints.updatePrivacy({ visibility: form.visibility });
      setUser({ ...response.user, privacy: privacy.privacy });
      showMessage("Profile saved successfully!", "success");
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  async function verify() {
    setLoading(true);
    try {
      const { verification } = await endpoints.verifySelfie(form.selfieUrl);
      setUser({ ...user, verification });
      showMessage(`Verification ${verification.status}`, "success");
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="rounded-[32px] bg-white p-8 shadow-soft dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3 mb-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember-600">Profile</p>
            <h2 className="text-3xl font-black">Edit your presence</h2>
          </div>
          <button className="primary-button" onClick={save} disabled={loading}>
            <Save className="h-4 w-4" />
            {loading ? "Saving..." : "Save"}
          </button>
        </div>

        {/* Photo Gallery */}
        <div className="mb-8">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Camera className="h-5 w-5 text-ember-600" />
            Your Photos ({photos.length}/9)
          </h3>
          
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-5 mb-4">
            {photos.map((photo, i) => (
              <motion.div
                key={photo.url}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative group"
              >
                <img
                  src={photo.url}
                  alt={`Photo ${i + 1}`}
                  className="w-full aspect-square rounded-2xl object-cover border-2 border-slate-200 dark:border-slate-700"
                />
                <button
                  onClick={() => removePhoto(photo.url)}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center"
                >
                  <Trash2 className="h-6 w-6 text-white" />
                </button>
              </motion.div>
            ))}
            
            {photos.length < 9 && (
              <label className="aspect-square rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                <div className="text-center">
                  <Plus className="h-6 w-6 text-slate-400 mx-auto mb-1" />
                  <span className="text-xs font-semibold text-slate-500">Add</span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">JPG or PNG, max 5MB per photo</p>
        </div>

        {/* Personal Info */}
        <div className="space-y-4 mb-8">
          <h3 className="text-lg font-bold">Basic Info</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Name
              <input className="field" value={form.name} onChange={(event) => update("name", event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              Birth date
              <input className="field" type="date" value={form.birthDate} onChange={(event) => update("birthDate", event.target.value)} />
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Bio
            <textarea className="field min-h-24" placeholder="Tell us about yourself..." value={form.bio} onChange={(event) => update("bio", event.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            Interests
            <input className="field" placeholder="music, travel, fitness..." value={form.interests} onChange={(event) => update("interests", event.target.value)} />
          </label>
        </div>

        {/* Preferences */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold">Preferences</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-semibold">
              Min age
              <input className="field" type="number" min="16" max="100" value={form.minAge} onChange={(event) => update("minAge", event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              Max age
              <input className="field" type="number" min="16" max="100" value={form.maxAge} onChange={(event) => update("maxAge", event.target.value)} />
            </label>
            <label className="block text-sm font-semibold">
              Radius (km)
              <input className="field" type="number" min="1" max="500" value={form.radiusKm} onChange={(event) => update("radiusKm", event.target.value)} />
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

      <aside className="space-y-4">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[28px] bg-white dark:bg-slate-900 p-6 shadow-soft space-y-4"
        >
          <h3 className="font-bold flex items-center gap-2">
            <Camera className="h-5 w-5 text-amber-500" />
            Verification
          </h3>
          <label className="block text-sm font-semibold">
            Selfie URL
            <input className="field" value={form.selfieUrl} onChange={(event) => update("selfieUrl", event.target.value)} />
          </label>
          <button className="secondary-button w-full text-center" onClick={verify} disabled={loading}>
            <Camera className="h-4 w-4" />
            {loading ? "Verifying..." : "Verify selfie"}
          </button>
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-white/65">
            <ShieldCheck className="h-4 w-4 text-lagoon-500" />
            Status: <span className="font-bold capitalize">{user?.verification?.status || "unverified"}</span>
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-[28px] bg-white dark:bg-slate-900 p-6 shadow-soft"
        >
          <h3 className="font-bold flex items-center gap-2 mb-3">
            <Eye className="h-5 w-5 text-lagoon-500" />
            Privacy Tips
          </h3>
          <ul className="text-sm text-slate-600 dark:text-white/65 space-y-2">
            <li>• Use clear, recent photos</li>
            <li>• Smile in your main photo</li>
            <li>• Variety shows personality</li>
            <li>• Verify to increase trust</li>
          </ul>
        </motion.div>

        {message && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`rounded-2xl p-4 text-sm font-semibold ${
              messageType === "success"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                : "bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400"
            }`}
          >
            {message}
          </motion.div>
        )}
      </aside>
    </section>
  );
}
