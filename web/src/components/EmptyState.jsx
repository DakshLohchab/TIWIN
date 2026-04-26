import { Heart, Undo2, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

export function EmptyState({ onReset, onRetry, isError }) {
  return (
    <div className="grid h-full place-items-center rounded-[34px] border-2 border-dashed border-slate-200 bg-slate-50/50 text-center dark:border-white/10 dark:bg-white/5">
      <div className="p-8">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-3xl bg-ember-50 text-ember-500 dark:bg-ember-500/10"
        >
          <Heart className="h-10 w-10 fill-current" />
        </motion.div>
        <h3 className="text-2xl font-black">
          {isError ? "Connection lost" : "Out of profiles"}
        </h3>
        <p className="mt-2 text-slate-500 dark:text-white/50">
          {isError
            ? "We couldn't load profiles. Check your connection and try again."
            : "Try expanding your filters or check back later."}
        </p>
        <div className="mt-8 flex flex-col gap-3 items-center">
          {isError && (
            <button className="primary-button" onClick={onRetry}>
              <RefreshCw className="h-4 w-4" />
              Retry Connection
            </button>
          )}
          <button className="primary-button" onClick={onReset}>
            <Undo2 className="h-4 w-4" />
            Reset Demo Deck
          </button>
        </div>
      </div>
    </div>
  );
}
