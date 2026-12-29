import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

/**
 * Custom theme-matched dropdown replacement for native <select>,
 * eliminating the sharp-cornered OS blue popup menu on Windows/Chrome.
 *
 * Accepts either:
 *   options: Array<{ value: string, label: string }>
 *   value: string
 *   onChange: (nextValue: string) => void
 */
export function ThemedSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  className = '',
  disabled = false,
  ariaLabel,
  id,
  size = 'md', // 'sm' | 'md'
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const selected = options.find((opt) => String(opt.value) === String(value));

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const padCls = size === 'sm' ? 'px-3 py-1.5 min-h-[36px] text-xs' : 'px-3.5 py-2 min-h-[40px] text-xs sm:text-sm';

  return (
    <div ref={rootRef} className={`relative w-full min-w-0 ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`w-full ${padCls} rounded-xl border bg-[var(--select-bg,#f9f6fa)] text-left flex items-center justify-between gap-2 font-medium transition-all outline-none disabled:opacity-55 ${
          open
            ? 'border-[#ee6244] ring-2 ring-[#ee6244]/20 bg-[var(--select-bg-open,#ffffff)]'
            : 'border-[var(--select-border,#d9cfdb)] hover:border-[#b59bb8]'
        }`}
        style={{
          color: 'var(--select-text, #2e0a24)',
        }}
      >
        <span className={`truncate ${!selected ? 'opacity-65' : ''}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#5d1d4a] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#ee6244]' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="animate-dropdown-reveal absolute left-0 right-0 mt-1.5 z-[60] max-h-64 overflow-y-auto thin-scroll rounded-2xl border border-[#dfd5e1] p-1.5 shadow-[0_18px_42px_-14px_rgba(46,10,36,0.28)]"
          style={{
            backgroundColor: 'var(--select-menu-bg, #ffffff)',
          }}
        >
          {options.length === 0 ? (
            <li className="px-3 py-2 text-xs text-[#756473]">No options</li>
          ) : (
            options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <li key={String(opt.value)} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange?.(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'themed-select-active'
                        : 'text-[#2e0a24] hover:bg-[#f5eff6]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[#f06343]" />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
