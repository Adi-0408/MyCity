import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Command, UserCheck, Briefcase, Grid, X } from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { ADMIN_MODULES } from './adminPermissions';

export function CommandPalette({ open, onClose }) {
  const { db, adminUser } = useMyCityStore();
  const [query, setQuery] = useState('');
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onTab = (event) => {
      if (event.key !== 'Tab') return;
      const items = [...(dialogRef.current?.querySelectorAll('input, button:not([disabled])') || [])];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onTab);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onTab);
      triggerRef.current?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const allowedModules = ADMIN_MODULES.filter((m) => m.roles.includes(adminUser?.role));

  const matchedModules = allowedModules.filter((m) => !q || m.label.toLowerCase().includes(q));
  const matchedProviders = (adminUser?.role === 'super_admin' ? db.providers : [])
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.phone.includes(q))
    .slice(0, 4);
  const matchedAds = (adminUser?.role === 'super_admin' ? db.jobAds : [])
    .filter((a) => !q || a.companyName.toLowerCase().includes(q) || a.place.toLowerCase().includes(q))
    .slice(0, 3);
  const matchedCategories = (adminUser?.role === 'super_admin' ? db.categories : [])
    .filter((c) => !q || (c.nameEn || '').toLowerCase().includes(q) || (c.nameMr || '').includes(q))
    .slice(0, 3);

  const go = (path) => {
    navigate(path);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-start justify-center pt-[8vh] sm:pt-[12vh] p-3 sm:p-4 overscroll-contain touch-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl glass-panel rounded-[20px] sm:rounded-[22px] overflow-hidden border border-white/15 shadow-2xl touch-auto"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
          <Search className="w-4 h-4 text-[#FBBF24] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, provider, ad, or category..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[68vh] sm:max-h-[55vh] overflow-y-auto overscroll-contain thin-scroll p-3 space-y-4">
          {matchedModules.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Modules</p>
              {matchedModules.map((mod) => (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => go(mod.path)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm text-slate-200 hover:bg-white/10 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Command className="w-3.5 h-3.5 text-[#F59E0B]" />
                    {mod.label}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {matchedProviders.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Paid Providers</p>
              {matchedProviders.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go('/admin/approvals')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-slate-200 hover:bg-white/10"
                >
                  <span className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{p.name}</span>
                    <span className="text-slate-400">• ₹{p.subscriptionAmount || 199} Paid</span>
                  </span>
                  <span className="text-[11px] text-emerald-400 font-semibold">Inspect</span>
                </button>
              ))}
            </div>
          )}

          {matchedAds.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Business Ads</p>
              {matchedAds.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => go('/admin/ads')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-slate-200 hover:bg-white/10"
                >
                  <span className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-[#FBBF24]" />
                    <span>{a.companyName}</span>
                    <span className="text-slate-400">• {a.place}</span>
                  </span>
                  <span className="text-[11px] text-amber-300 font-semibold capitalize">{a.status}</span>
                </button>
              ))}
            </div>
          )}

          {matchedCategories.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Categories</p>
              {matchedCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => go('/admin/categories')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-slate-200 hover:bg-white/10"
                >
                  <span className="flex items-center gap-2">
                    <Grid className="w-3.5 h-3.5 text-sky-400" />
                    <span>{c.nameEn}</span>
                    <span className="text-slate-400">({c.nameMr})</span>
                  </span>
                  <span className="text-[11px] text-slate-400">{c.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
