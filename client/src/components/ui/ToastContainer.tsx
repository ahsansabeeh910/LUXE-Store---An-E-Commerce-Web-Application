import { AnimatePresence, motion } from 'framer-motion';
import { Check, AlertCircle, Info, X } from 'lucide-react';
import { useUiStore } from '../../store/useUiStore';

export function ToastContainer() {
  const { toasts, removeToast } = useUiStore();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-3 border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] shadow-2xl"
          >
            {toast.variant === 'success' && <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" />}
            {toast.variant === 'error' && <AlertCircle className="h-4 w-4 shrink-0 text-[var(--danger)]" />}
            {toast.variant === 'info' && <Info className="h-4 w-4 shrink-0 text-[var(--accent)]" />}
            <span className="flex-1 text-xs leading-relaxed">{toast.title}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => removeToast(toast.id)}
              className="text-[var(--muted)] hover:text-[var(--text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
