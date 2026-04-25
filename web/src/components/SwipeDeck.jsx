import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Ban, Flag, Heart, MapPin, ShieldCheck, Undo2, X } from "lucide-react";
import { endpoints } from "../api/client.js";
import { demoProfiles } from "../data/demoProfiles.js";

export function SwipeDeck() {
  const [profiles, setProfiles] = useState([]);
  const [toast, setToast] = useState("");
  const [reporting, setReporting] = useState(null);
  const active = profiles[0];
  const stack = useMemo(() => profiles.slice(0, 3), [profiles]);

  useEffect(() => {
    endpoints
      .discover()
      .then(({ profiles: loaded }) => setProfiles(loaded.length ? loaded : demoProfiles))
      .catch(() => setProfiles(demoProfiles));
  }, []);

  async function swipe(direction) {
    if (!active) return;
    setProfiles((current) => current.slice(1));
    try {
      const result = await endpoints.swipe(active._id, direction);
      if (result.isMatch) setToast(`You matched with ${active.name}`);
    } catch {
      if (direction === "right") setToast(`${active.name} liked in demo mode`);
    }
  }

  async function report(reason) {
    if (!reporting) return;
    try {
      await endpoints.report({ targetUserId: reporting._id, reason, details: "Reported from swipe deck." });
      setToast("Report sent to moderation");
      setReporting(null);
    } catch (error) {
      setToast(error.message);
    }
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="relative min-h-[680px] overflow-hidden rounded-[32px] bg-white p-4 shadow-soft dark:bg-slate-900">
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ember-100 to-transparent dark:from-ember-500/10" />
        <div className="relative mx-auto flex max-w-md flex-col items-center">
          <div className="mb-4 w-full">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember-600">Discover</p>
            <h2 className="text-3xl font-black">Swipe with intent</h2>
          </div>
          <div className="relative h-[520px] w-full">
            <AnimatePresence>
              {stack.map((profile, index) => (
                <motion.article
                  key={profile._id}
                  className="swipe-card"
                  style={{ zIndex: 10 - index, scale: 1 - index * 0.045, y: index * 16 }}
                  drag={index === 0 ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 130) swipe("right");
                    if (info.offset.x < -130) swipe("left");
                  }}
                  initial={{ opacity: 0, y: 30, rotate: -2 }}
                  animate={{ opacity: 1, y: index * 16, rotate: 0 }}
                  exit={{ opacity: 0, x: -260, rotate: -12 }}
                >
                  <img className="h-full w-full object-cover" src={profile.photos?.[0]?.url} alt={profile.name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                  <button className="absolute right-4 top-4 rounded-full bg-black/35 p-3 text-white backdrop-blur" onClick={() => setReporting(profile)}>
                    <Flag className="h-5 w-5" />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 space-y-4 p-5 text-white">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-4xl font-black">
                          {profile.name}, {profile.age || "?"}
                        </h3>
                        {profile.verification?.status === "verified" && <ShieldCheck className="h-6 w-6 text-lagoon" />}
                      </div>
                      <p className="mt-2 max-w-sm text-sm leading-6 text-white/82">{profile.bio}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {profile.interests?.map((interest) => (
                        <span key={interest} className="rounded-full bg-white/18 px-3 py-1 text-sm backdrop-blur">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
            {!active && (
              <div className="grid h-full place-items-center rounded-[28px] border border-dashed border-slate-300 text-center dark:border-white/20">
                <div>
                  <Heart className="mx-auto h-10 w-10 text-ember-500" />
                  <h3 className="mt-3 text-2xl font-black">Fresh profiles soon</h3>
                  <button className="secondary-button mt-4" onClick={() => setProfiles(demoProfiles)}>
                    <Undo2 className="h-4 w-4" />
                    Replay demo deck
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="mt-5 flex items-center gap-4">
            <button className="swipe-action bg-slate-900 text-white dark:bg-white dark:text-slate-900" onClick={() => swipe("left")}>
              <X className="h-8 w-8" />
            </button>
            <button className="swipe-action bg-ember-500 text-white" onClick={() => swipe("right")}>
              <Heart className="h-8 w-8 fill-current" />
            </button>
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="panel">
          <h3 className="panel-title">Recommendation logic</h3>
          <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-white/65">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-lagoon" />
              Location radius is applied before interest scoring.
            </p>
            <p>Shared interests lift profiles to the top while blocks and prior swipes are excluded.</p>
          </div>
        </div>
        <div className="panel">
          <h3 className="panel-title">Safety controls</h3>
          <div className="mt-4 grid gap-2">
            {["Report", "Block", "Image moderation", "Text filtering"].map((item) => (
              <div key={item} className="flex items-center gap-2 rounded-2xl bg-slate-100 p-3 text-sm dark:bg-white/10">
                <Ban className="h-4 w-4 text-ember-500" />
                {item}
              </div>
            ))}
          </div>
        </div>
        {toast && <div className="rounded-2xl bg-lagoon/12 p-4 text-sm font-semibold text-lagoon">{toast}</div>}
      </aside>

      {reporting && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-ink dark:bg-slate-900 dark:text-white">
            <h3 className="text-xl font-black">Report {reporting.name}</h3>
            <div className="mt-4 grid gap-2">
              {["harassment", "spam", "impersonation", "explicit_content", "other"].map((reason) => (
                <button key={reason} className="secondary-button justify-start" onClick={() => report(reason)}>
                  {reason.replace("_", " ")}
                </button>
              ))}
            </div>
            <button className="mt-3 text-sm font-bold text-slate-500" onClick={() => setReporting(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
