import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#12B76A]" />
          ) : t.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#F04438]" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#7F56D9]" />
          );
        return (
          <div
            key={t.id}
            className="flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1D2939] px-4 py-3 text-sm text-[#101828] dark:text-slate-100 shadow-lg"
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
