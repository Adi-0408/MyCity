import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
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
 * Portal-backed modal/drawer that mounts inside `.apnocity-app` so all theme CSS
 * variables and button styles apply in both light & dark modes, centers vertically
 * & horizontally in the viewport, and completely locks background scrolling on mobile.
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
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overscrollBehavior = 'none';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      html.style.overflow = prevHtmlOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.overscrollBehavior = prevBodyOverscroll;
      window.scrollTo(0, scrollY);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isDrawer = variant === 'drawer';

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'fixed inset-0 z-[100] bg-[#170614]/65 backdrop-blur-[3px] overscroll-contain touch-none',
        isDrawer
          ? 'flex items-stretch justify-end'
          : 'flex items-center justify-center p-4 sm:p-6'
      )}
    >
      <div
        ref={panelRef}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'flex flex-col bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)] shadow-2xl overflow-hidden touch-auto',
          isDrawer
            ? 'h-full w-full max-w-md rounded-l-[22px] border-r-0'
            : cn('w-full max-h-[85dvh] rounded-[22px]', maxWidthClass)
        )}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--app-border)] shrink-0">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="app-editorial font-bold text-lg text-[var(--app-heading)] leading-tight"
            >
              {title}
            </h2>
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
        <div className="p-5 overflow-y-auto overscroll-contain thin-scroll flex-1">
          {children}
        </div>
      </div>
    </div>
  );

  // Mount inside `.apnocity-app` so all --app-* CSS vars and button classes apply!
  const portalTarget =
    typeof document !== 'undefined'
      ? document.querySelector('.apnocity-app') || document.body
      : null;

  return portalTarget ? createPortal(overlay, portalTarget) : overlay;
}
