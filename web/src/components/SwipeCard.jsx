import { motion, useMotionValue, useTransform } from "framer-motion";
import { Flag, Info, ShieldCheck } from "lucide-react";

/**
 * @param {{
 *   profile: object,
 *   index: number,
 *   isTop: boolean,
 *   x: import("framer-motion").MotionValue<number>,
 *   onSwipe: (direction: "left"|"right") => void,
 *   onReport: (profile: object) => void,
 *   onToggleDetail: () => void,
 *   showDetail: boolean,
 *   sharedInterests: string[],
 * }} props
 */
export function SwipeCard({
  profile,
  index,
  isTop,
  x,
  onSwipe,
  onReport,
  onToggleDetail,
  showDetail,
  sharedInterests,
}) {
  const rotate = useTransform(x, [-200, 200], [-25, 25]);
  const opacityNope = useTransform(x, [-150, -50], [1, 0]);
  const opacityLike = useTransform(x, [50, 150], [0, 1]);

  const photoUrl = profile.photos?.[0]?.url;

  return (
    <motion.article
      key={profile._id}
      className="swipe-card cursor-grab active:cursor-grabbing"
      style={{
        zIndex: 10 - index,
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
      }}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={(_, info) => {
        if (info.offset.x > 150) onSwipe("right");
        else if (info.offset.x < -150) onSwipe("left");
      }}
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{
        opacity: 1,
        scale: 1 - index * 0.05,
        y: index * 12,
        transition: { duration: 0.3, type: "spring", stiffness: 180, damping: 20 },
      }}
      exit={{
        opacity: 0,
        x: x.get() > 0 ? 500 : -500,
        rotate: x.get() > 0 ? 35 : -35,
        transition: { duration: 0.3, ease: "easeOut" },
      }}
    >
      {/* Photo */}
      {photoUrl ? (
        <img
          className="h-full w-full object-cover"
          src={photoUrl}
          alt={profile.name}
          onError={(e) => {
            e.target.style.display = "none";
            e.target.nextSibling?.style.removeProperty("display");
          }}
        />
      ) : null}
      {/* Fallback */}
      <div
        className="absolute inset-0 grid place-items-center bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800"
        style={{ display: photoUrl ? "none" : undefined }}
      >
        <span className="text-7xl font-black text-slate-400 dark:text-slate-600 select-none">
          {profile.name?.[0] ?? "?"}
        </span>
      </div>

      {/* Like / Nope stamps */}
      {isTop && (
        <>
          <motion.div
            style={{ opacity: opacityLike }}
            className="absolute left-8 top-10 z-20 -rotate-12 rounded-xl border-4 border-emerald-500 px-4 py-1 text-4xl font-black text-emerald-500 pointer-events-none"
          >
            LIKE
          </motion.div>
          <motion.div
            style={{ opacity: opacityNope }}
            className="absolute right-8 top-10 z-20 rotate-12 rounded-xl border-4 border-rose-500 px-4 py-1 text-4xl font-black text-rose-500 pointer-events-none"
          >
            NOPE
          </motion.div>
        </>
      )}

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none" />

      {/* Top-right action buttons */}
      <div className="absolute right-4 top-4 flex flex-col gap-2">
        <button
          className="rounded-full bg-black/40 p-3 text-white backdrop-blur-md transition hover:bg-black/60 active:scale-90"
          onClick={(e) => { e.stopPropagation(); onReport(profile); }}
          aria-label="Report profile"
        >
          <Flag className="h-5 w-5" />
        </button>
        <button
          className="rounded-full bg-black/40 p-3 text-white backdrop-blur-md transition hover:bg-black/60 active:scale-90"
          onClick={(e) => { e.stopPropagation(); onToggleDetail(); }}
          aria-label="Toggle detail"
        >
          <Info className="h-5 w-5" />
        </button>
      </div>

      {/* Card footer */}
      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-3xl font-black">
              {profile.name}, {profile.age ?? "?"}
            </h3>
            {profile.verification?.status === "verified" && (
              <ShieldCheck className="h-6 w-6 text-lagoon" />
            )}
          </div>
          <p className={`mt-2 text-sm leading-relaxed text-white/90 ${showDetail ? "" : "line-clamp-2"}`}>
            {profile.bio}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {profile.interests?.slice(0, showDetail ? 10 : 3).map((interest) => {
            const isShared = sharedInterests.includes(interest);
            return (
              <span
                key={interest}
                className={`rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md transition ${
                  isShared
                    ? "bg-emerald-500/80 text-white ring-2 ring-emerald-400"
                    : "bg-white/20 text-white"
                }`}
                title={isShared ? "Shared interest!" : undefined}
              >
                {isShared ? "✦ " : ""}{interest}
              </span>
            );
          })}
          {!showDetail && profile.interests?.length > 3 && (
            <span className="text-xs font-bold text-white/60">
              +{profile.interests.length - 3} more
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
