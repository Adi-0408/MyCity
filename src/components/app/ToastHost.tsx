import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

export function ToastHost() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto z-[90] flex flex-col gap-2 sm:w-[360px] pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-2xl border shadow-lg text-sm font-medium backdrop-blur-md',
            t.variant === 'success' &&
              'bg-[#e3efe0] dark:bg-[#064e3b]/95 border-[#c5dfc0] dark:border-emerald-500/40 text-[#255320] dark:text-emerald-100',
            t.variant === 'error' &&
              'bg-[#f9e6e8] dark:bg-[#4c0519]/95 border-[#eac7cc] dark:border-rose-500/40 text-[#a62639] dark:text-rose-100',
            t.variant === 'info' &&
              'bg-[#3d0e31] border-[#5d1d4a] text-white'
          )}
        >
          {t.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : t.variant === 'error' ? (
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#f06343]" />
          )}
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="opacity-70 hover:opacity-100"
            aria-label={copy.common.dismissNotification}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
