import { motion, AnimatePresence } from "framer-motion";
import { Check, AlertCircle, Info, X } from "lucide-react";

export function Toast({ message, type = "info", onClose }) {
  if (!message) return null;

  const config = {
    success: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", icon: Check },
    error: { bg: "bg-rose-50", border: "border-rose-200", text: "text-rose-700", icon: AlertCircle },
    info: { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700", icon: Info }
  };

  const { bg, border, text, icon: Icon } = config[type] || config.info;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className={`fixed top-6 right-6 ${bg} border ${border} ${text} px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 max-w-sm`}
      >
        <Icon className="h-5 w-5 flex-shrink-0" />
        <span className="text-sm font-semibold flex-1">{message}</span>
        <button onClick={onClose} className="ml-2">
          <X className="h-4 w-4" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
