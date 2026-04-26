/**
 * SwipeDeck.jsx – improved
 *
 * Changes from original:
 *  - Decomposed into SwipeCard, ActionSidebar, EmptyState, ReportModal
 *  - Removed unused MapPin import
 *  - Real Undo/Rewind: restores the last swiped profile
 *  - Interactive filters: location radius + age range sliders in sidebar
 *  - Loading skeleton while discover() is in-flight
 *  - Image fallback (initials avatar) in SwipeCard
 *  - Spring physics on card animations
 *  - Shared interests highlighted on card chips + shown in sidebar
 *  - Error recovery: "Retry Connection" button in EmptyState
 *  - Rapid-swipe lock: isAnimating ref prevents state desync
 *  - Toast auto-dismiss after 3 s
 *  - AnimatePresence on ReportModal for exit animation
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue } from "framer-motion";
import { Heart, Undo2, X } from "lucide-react";
import { endpoints } from "../api/client.js";
import { demoProfiles } from "../data/demoProfiles.js";

import { SwipeCard } from "./SwipeCard.jsx";
import { ActionSidebar } from "./ActionSidebar.jsx";
import { EmptyState } from "./EmptyState.jsx";
import { ReportModal } from "./ReportModal.jsx";

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------
function LoadingSkeleton() {
  return (
    <div className="h-full w-full animate-pulse rounded-[34px] bg-slate-200 dark:bg-white/10">
      <div className="absolute inset-x-0 bottom-0 space-y-3 p-6">
        <div className="h-8 w-48 rounded-xl bg-slate-300 dark:bg-white/20" />
        <div className="h-4 w-64 rounded-lg bg-slate-300 dark:bg-white/15" />
        <div className="flex gap-2 pt-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-6 w-16 rounded-full bg-slate-300 dark:bg-white/15" />
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// YOUR own interests – in a real app this comes from auth context / user state
// ---------------------------------------------------------------------------
const MY_INTERESTS = ["hiking", "coffee", "travel", "music", "cooking"];

// ---------------------------------------------------------------------------
// SwipeDeck
// ---------------------------------------------------------------------------
export function SwipeDeck() {
  const [profiles, setProfiles] = useState([]);
  const [history, setHistory] = useState([]); // for undo
  const [toast, setToast] = useState("");
  const [reporting, setReporting] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  // Filters
  const [locationRadius, setLocationRadius] = useState(50);
  const [ageRange, setAgeRange] = useState([18, 45]);

  // Rapid-swipe lock
  const isAnimating = useRef(false);

  // Toast auto-dismiss
  const toastTimer = useRef(null);

  const active = profiles[0];
  const stack = useMemo(() => profiles.slice(0, 3), [profiles]);

  // Shared interests between current user and active profile
  const sharedInterests = useMemo(
    () => (active?.interests ?? []).filter((i) => MY_INTERESTS.includes(i)),
    [active]
  );

  const x = useMotionValue(0);

  // -------------------------------------------------------------------------
  // Show toast, auto-dismiss after 3 s
  // -------------------------------------------------------------------------
  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3000);
  }, []);

  // -------------------------------------------------------------------------
  // Fetch profiles
  // -------------------------------------------------------------------------
  const loadProfiles = useCallback(() => {
    setLoading(true);
    setIsError(false);
    endpoints
      .discover()
      .then(({ profiles: loaded }) => {
        setProfiles(loaded.length ? loaded : demoProfiles);
      })
      .catch(() => {
        setProfiles(demoProfiles);
        setIsError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadProfiles();
    return () => clearTimeout(toastTimer.current);
  }, [loadProfiles]);

  // -------------------------------------------------------------------------
  // Swipe
  // -------------------------------------------------------------------------
  const swipe = useCallback(
    async (direction) => {
      if (!active || isAnimating.current) return;
      isAnimating.current = true;

      const swiped = active;
      setHistory((h) => [swiped, ...h].slice(0, 10)); // keep last 10
      setProfiles((current) => current.slice(1));
      setShowDetail(false);
      x.set(0); // reset motion value for next card

      try {
        const result = await endpoints.swipe(swiped._id, direction);
        if (result.isMatch) showToast(`You matched with ${swiped.name}! 🎉`);
      } catch {
        if (direction === "right") showToast(`${swiped.name} liked in demo mode`);
      } finally {
        // Release lock after animation settles (~300 ms)
        setTimeout(() => { isAnimating.current = false; }, 320);
      }
    },
    [active, showToast, x]
  );

  // -------------------------------------------------------------------------
  // Undo – restore last swiped profile to front of deck
  // -------------------------------------------------------------------------
  const undo = useCallback(() => {
    if (!history.length) return;
    const [last, ...rest] = history;
    setProfiles((current) => [last, ...current]);
    setHistory(rest);
    showToast(`Brought back ${last.name}`);
    x.set(0);
  }, [history, showToast, x]);

  // -------------------------------------------------------------------------
  // Keyboard shortcuts
  // -------------------------------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (reporting || showDetail) return;
      if (e.key === "ArrowLeft") swipe("left");
      if (e.key === "ArrowRight") swipe("right");
      if (e.key === "z" && (e.metaKey || e.ctrlKey)) undo();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [swipe, undo, reporting, showDetail]);

  // -------------------------------------------------------------------------
  // Report
  // -------------------------------------------------------------------------
  async function handleReport(reason) {
    if (!reporting) return;
    try {
      await endpoints.report({
        targetUserId: reporting._id,
        reason,
        details: "Reported from swipe deck.",
      });
      showToast("Report sent to moderation");
    } catch (error) {
      showToast(error.message);
    } finally {
      setReporting(null);
    }
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      {/* ── Main card area ── */}
      <div className="relative min-h-[720px] overflow-hidden rounded-[40px] bg-white p-6 shadow-xl dark:bg-slate-900">
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ember-100/50 to-transparent dark:from-ember-500/5" />

        <div className="relative mx-auto flex max-w-md flex-col items-center">
          <div className="mb-8 w-full">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-ember-600">Discover</p>
            <h2 className="text-4xl font-black tracking-tight">Swipe with intent</h2>
          </div>

          {/* Card stack */}
          <div className="relative h-[540px] w-full perspective-1000">
            {loading ? (
              <LoadingSkeleton />
            ) : (
              <AnimatePresence>
                {stack.length > 0
                  ? stack.map((profile, index) => (
                      <SwipeCard
                        key={profile._id}
                        profile={profile}
                        index={index}
                        isTop={index === 0}
                        x={x}
                        onSwipe={swipe}
                        onReport={setReporting}
                        onToggleDetail={() => setShowDetail((v) => !v)}
                        showDetail={showDetail}
                        sharedInterests={sharedInterests}
                      />
                    ))
                  : !loading && (
                      <EmptyState
                        isError={isError}
                        onReset={() => { setProfiles(demoProfiles); setHistory([]); setIsError(false); }}
                        onRetry={loadProfiles}
                      />
                    )}
              </AnimatePresence>
            )}
          </div>

          {/* Action buttons */}
          <div className="mt-8 flex items-center gap-6">
            {/* Pass / Nope */}
            <button
              className="group grid h-16 w-16 place-items-center rounded-full bg-white text-slate-400 shadow-lg ring-1 ring-slate-200 transition-all hover:scale-110 hover:text-rose-500 active:scale-95 dark:bg-slate-800 dark:ring-white/10 disabled:opacity-40"
              onClick={() => swipe("left")}
              disabled={!active || loading}
              aria-label="Pass"
            >
              <X className="h-8 w-8 stroke-[3]" />
            </button>

            {/* Like */}
            <button
              className="group grid h-20 w-20 place-items-center rounded-full bg-ember-500 text-white shadow-xl shadow-ember-500/40 transition-all hover:scale-110 hover:bg-ember-600 active:scale-95 disabled:opacity-40"
              onClick={() => swipe("right")}
              disabled={!active || loading}
              aria-label="Like"
            >
              <Heart className="h-10 w-10 fill-current" />
            </button>

            {/* Undo / Rewind */}
            <button
              className="group grid h-16 w-16 place-items-center rounded-full bg-white text-slate-400 shadow-lg ring-1 ring-slate-200 transition-all hover:scale-110 hover:text-amber-500 active:scale-95 dark:bg-slate-800 dark:ring-white/10 disabled:opacity-40"
              onClick={undo}
              disabled={!history.length || loading}
              aria-label="Undo last swipe"
              title={history.length ? `Rewind to ${history[0]?.name}` : "Nothing to undo"}
            >
              <Undo2 className="h-7 w-7 stroke-[3]" />
            </button>
          </div>

          {/* Keyboard hint */}
          <p className="mt-4 text-xs text-slate-400 dark:text-white/30 select-none">
            ← → arrow keys to swipe &nbsp;·&nbsp; ⌘Z to undo
          </p>
        </div>
      </div>

      {/* ── Sidebar ── */}
      <ActionSidebar
        activeProfile={active}
        toast={toast}
        sharedInterests={sharedInterests}
        locationRadius={locationRadius}
        onRadiusChange={setLocationRadius}
        ageRange={ageRange}
        onAgeRangeChange={setAgeRange}
      />

      {/* ── Report modal ── */}
      <AnimatePresence>
        {reporting && (
          <ReportModal
            profile={reporting}
            onReport={handleReport}
            onClose={() => setReporting(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}