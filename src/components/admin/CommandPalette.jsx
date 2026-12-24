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
      className="fixed inset-0 z-50 bg-[#2e0a24]/35 backdrop-blur-[3px] flex items-start justify-center pt-[8vh] sm:pt-[12vh] p-3 sm:p-4 overscroll-contain touch-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white rounded-[22px] overflow-hidden border border-[#e3dae4] shadow-[0_24px_60px_-20px_rgba(46,10,36,0.28)] touch-auto"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#eae2ec]">
          <Search className="w-4 h-4 text-[#ee6244] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to module, provider, ad, or category..."
            className="flex-1 bg-transparent text-sm text-[#2e0a24] placeholder:text-[#867584] focus:outline-none border-0 min-h-0"
            style={{ backgroundColor: 'transparent', boxShadow: 'none' }}
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#6a5767] hover:text-[#2e0a24] hover:bg-[#f1ebf2]"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[68vh] sm:max-h-[55vh] overflow-y-auto overscroll-contain thin-scroll p-3 space-y-4">
          {matchedModules.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#786676]">Modules</p>
              {matchedModules.map((mod) => (
                <button
                  key={mod.key}
                  type="button"
                  onClick={() => go(mod.path)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-[#2e1e2b] hover:bg-[#f5eff6] transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Command className="w-3.5 h-3.5 text-[#3d0e31]" />
                    {mod.label}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8a7988]" />
                </button>
              ))}
            </div>
          )}

          {matchedProviders.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#786676]">Paid Providers</p>
              {matchedProviders.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go('/admin/approvals')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-[#2e1e2b] hover:bg-[#f5eff6]"
                >
                  <span className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-[#2f7d24]" />
                    <span className="font-semibold">{p.name}</span>
                    <span className="text-[#6f5e6d]">• ₹{p.subscriptionAmount || 199} Paid</span>
                  </span>
                  <span className="text-[11px] text-[#245320] font-bold">Inspect</span>
                </button>
              ))}
            </div>
          )}

          {matchedAds.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#786676]">Business Ads</p>
              {matchedAds.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => go('/admin/ads')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-[#2e1e2b] hover:bg-[#f5eff6]"
                >
                  <span className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-[#d95a3c]" />
                    <span className="font-semibold">{a.companyName}</span>
                    <span className="text-[#6f5e6d]">• {a.place}</span>
                  </span>
                  <span className="text-[11px] text-[#b4471a] font-bold capitalize">{a.status}</span>
                </button>
              ))}
            </div>
          )}

          {matchedCategories.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#786676]">Categories</p>
              {matchedCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => go('/admin/categories')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-[#2e1e2b] hover:bg-[#f5eff6]"
                >
                  <span className="flex items-center gap-2">
                    <Grid className="w-3.5 h-3.5 text-[#4c2d73]" />
                    <span className="font-semibold">{c.nameEn}</span>
                    <span className="text-[#6f5e6d]">({c.nameMr})</span>
                  </span>
                  <span className="text-[11px] text-[#6f5e6d]">{c.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
