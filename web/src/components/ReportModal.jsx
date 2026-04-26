import { motion } from "framer-motion";

const REASONS = ["harassment", "spam", "impersonation", "explicit_content", "other"];

/**
 * @param {{ profile: object, onReport: (reason: string) => void, onClose: () => void }} props
 */
export function ReportModal({ profile, onReport, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="w-full max-w-sm rounded-[32px] bg-white p-6 shadow-2xl dark:bg-slate-900"
        role="dialog"
        aria-modal="true"
        aria-label={`Report ${profile.name}`}
      >
        <h3 className="text-2xl font-black tracking-tight">Report {profile.name}</h3>
        <p className="mt-1 text-sm text-slate-500">
          Select a reason for reporting this profile. Your report is anonymous.
        </p>
        <div className="mt-6 grid gap-2">
          {REASONS.map((reason) => (
            <button
              key={reason}
              className="flex w-full items-center justify-between rounded-2xl bg-slate-50 px-5 py-4 text-left font-bold transition hover:bg-slate-100 active:scale-[0.98] dark:bg-white/5 dark:hover:bg-white/10"
              onClick={() => onReport(reason)}
            >
              <span className="capitalize">{reason.replace("_", " ")}</span>
              <div className="h-2 w-2 rounded-full bg-slate-300" />
            </button>
          ))}
        </div>
        <button
          className="mt-4 w-full py-2 text-sm font-black text-slate-400 hover:text-slate-600 transition"
          onClick={onClose}
        >
          Cancel and return
        </button>
      </motion.div>
    </div>
  );
}
