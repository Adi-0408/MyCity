import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
  variant?: 'modal' | 'drawer';
}

/**
 * Native <dialog>-backed modal/drawer following modern platform best practices:
 * - Native top-layer, inert background, Esc/back gesture handling, focus return
 * - Scroll containment via CSS overscroll-behavior on dialog:modal & ::backdrop
 * - Progressive-enhanced light-dismiss on outside pointer press + release
 */
export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
  variant = 'modal',
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open && typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else if (!dialog.open) {
        // Fallback for environments (e.g. jsdom) without showModal
        dialog.setAttribute('open', '');
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    const handleCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
    };
  }, [onClose]);

  const isPointOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const el = dialogRef.current;
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isPointOutside(e)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className={cn(
        'apnocity-dialog p-0 bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] shadow-2xl',
        variant === 'drawer'
          ? 'm-0 ml-auto h-full max-h-none w-full max-w-md rounded-l-[22px] border-r-0'
          : cn('m-auto w-[calc(100%-1.5rem)] max-h-[90dvh] rounded-[20px]', maxWidthClass)
      )}
    >
      <div className="flex flex-col max-h-[90dvh] h-full">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--app-border)] shrink-0">
          <div className="min-w-0">
            <h1
              id={titleId}
              className="app-editorial font-bold text-lg text-[var(--app-heading)] leading-tight"
            >
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-[var(--app-muted)] mt-0.5 leading-snug">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.common.closeDialog}
            className="w-8 h-8 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)] flex items-center justify-center text-[var(--app-muted)] hover:text-[var(--app-heading)] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto thin-scroll flex-1">{children}</div>
      </div>
    </dialog>
  );
}
