import { Ban, Flag, ShieldCheck, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

/**
 * @param {{
 *   activeProfile: object | undefined,
 *   toast: string,
 *   sharedInterests: string[],
 *   locationRadius: number,
 *   onRadiusChange: (r: number) => void,
 *   ageRange: [number, number],
 *   onAgeRangeChange: (range: [number, number]) => void,
 * }} props
 */
export function ActionSidebar({
  activeProfile,
  toast,
  sharedInterests,
  locationRadius,
  onRadiusChange,
  ageRange,
  onAgeRangeChange,
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <aside className="space-y-6">
      {/* Smart Matching */}
      <div className="panel border border-black/5 dark:border-white/5">
        <h3 className="panel-title flex items-center gap-2 text-ember-600">
          <Sparkles className="h-5 w-5" />
          Smart Matching
        </h3>
        <div className="mt-4 space-y-4 text-sm text-slate-600 dark:text-white/65">
          <div className="flex gap-3">
            <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-lagoon" />
            <p>
              Location radius applied:{" "}
              <span className="font-bold text-slate-900 dark:text-white">{locationRadius}km</span>
            </p>
          </div>
          <div className="flex gap-3">
            <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-ember-500" />
            <p>
              {sharedInterests.length > 0 ? (
                <>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {sharedInterests.length} shared interests
                  </span>{" "}
                  with this profile
                </>
              ) : (
                <>
                  Profiles scored on{" "}
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeProfile?.interests?.length ?? 0} interests
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Shared interests chips */}
          {sharedInterests.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {sharedInterests.map((i) => (
                <span
                  key={i}
                  className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                >
                  {i}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Filter toggle */}
        <button
          className="mt-5 w-full rounded-2xl bg-slate-100 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-white/5 dark:text-white/70 dark:hover:bg-white/10"
          onClick={() => setFiltersOpen((o) => !o)}
        >
          {filtersOpen ? "Hide Filters ▲" : "Adjust Filters ▼"}
        </button>

        <AnimatePresence>
          {filtersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="mt-4 space-y-5 pb-1">
                {/* Location radius */}
                <div>
                  <div className="mb-1.5 flex justify-between text-xs font-bold text-slate-500 dark:text-white/50">
                    <span>Location radius</span>
                    <span>{locationRadius} km</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={200}
                    step={5}
                    value={locationRadius}
                    onChange={(e) => onRadiusChange(Number(e.target.value))}
                    className="w-full accent-ember-500"
                  />
                  <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                    <span>5 km</span>
                    <span>200 km</span>
                  </div>
                </div>

                {/* Age range */}
                <div>
                  <div className="mb-1.5 flex justify-between text-xs font-bold text-slate-500 dark:text-white/50">
                    <span>Age range</span>
                    <span>{ageRange[0]}–{ageRange[1]}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={18}
                      max={ageRange[1] - 1}
                      value={ageRange[0]}
                      onChange={(e) => onAgeRangeChange([Number(e.target.value), ageRange[1]])}
                      className="flex-1 accent-ember-500"
                    />
                    <input
                      type="range"
                      min={ageRange[0] + 1}
                      max={80}
                      value={ageRange[1]}
                      onChange={(e) => onAgeRangeChange([ageRange[0], Number(e.target.value)])}
                      className="flex-1 accent-ember-500"
                    />
                  </div>
                  <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                    <span>18</span>
                    <span>80</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Community Safety */}
      <div className="panel border border-black/5 dark:border-white/5">
        <h3 className="panel-title">Community Safety</h3>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {[
            { label: "Verified", icon: ShieldCheck, color: "text-lagoon" },
            { label: "Report", icon: Flag, color: "text-amber-500" },
            { label: "Block", icon: Ban, color: "text-rose-500" },
            { label: "Encrypted", icon: ShieldCheck, color: "text-emerald-500" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex flex-col items-center gap-2 rounded-2xl bg-slate-50 p-4 text-center dark:bg-white/5"
            >
              <item.icon className={`h-5 w-5 ${item.color}`} />
              <span className="text-xs font-bold">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-3 rounded-2xl bg-emerald-500 p-4 font-bold text-white shadow-lg shadow-emerald-500/20"
          >
            <Sparkles className="h-5 w-5 flex-shrink-0" />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
}
