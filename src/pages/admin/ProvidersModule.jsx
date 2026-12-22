import { useState } from 'react';
import { Search, Star, ShieldCheck, Ban, CheckCircle } from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import {
  getProviderAnswers,
  resolveProviderCategory,
  resolveProviderTown,
} from '../../components/admin/providerLookup';

export function ProvidersModule() {
  const { db, toggleProviderStatus, toggleProviderFeatured } = useMyCityStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [townFilter, setTownFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = db.providers.filter((p) => {
    const { category, categoryLabel } = resolveProviderCategory(db.categories, p);
    const { town, townLabel } = resolveProviderTown(db.locations, p);
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      categoryLabel.toLowerCase().includes(q) ||
      townLabel.toLowerCase().includes(q) ||
      (p.phone || '').includes(search.trim()) ||
      (p.address || '').toLowerCase().includes(q);
    const matchCat = catFilter === 'all' || p.categoryId === catFilter || category?.id === catFilter;
    const matchTown = townFilter === 'all' || p.townId === townFilter || town?.id === townFilter;
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchSearch && matchCat && matchTown && matchStatus;
  });

  const statusBadge = (status) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30';
      case 'changes_requested':
        return 'bg-amber-500/20 text-amber-200 border border-amber-400/30';
      case 'rejected':
      case 'suspended':
        return 'bg-rose-500/20 text-rose-300 border border-rose-400/30';
      default:
        return 'bg-white/10 text-slate-300';
    }
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="glass-card rounded-[20px] p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="relative min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search profession, name, mobile, place..."
            className="w-full min-w-0 pl-9 pr-3 py-2 rounded-xl glass-input text-sm"
          />
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          aria-label="Filter by category"
          className="w-full min-w-0 px-3 py-2 rounded-xl glass-input text-sm"
        >
          <option value="all" className="bg-slate-900">All Categories</option>
          {db.categories
            .filter((c) => c.type !== 'job_ad')
            .map((c) => (
              <option key={c.id} value={c.id} className="bg-slate-900">
                {c.nameEn}
              </option>
            ))}
        </select>

        <select
          value={townFilter}
          onChange={(e) => setTownFilter(e.target.value)}
          aria-label="Filter by town"
          className="w-full min-w-0 px-3 py-2 rounded-xl glass-input text-sm"
        >
          <option value="all" className="bg-slate-900">All Towns</option>
          {db.locations.map((l) => (
            <option key={l.id} value={l.id} className="bg-slate-900">
              {l.nameEn} ({l.level})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="w-full min-w-0 px-3 py-2 rounded-xl glass-input text-sm"
        >
          <option value="all" className="bg-slate-900">All Statuses</option>
          <option value="active" className="bg-slate-900">Live in App (Paid)</option>
          <option value="changes_requested" className="bg-slate-900">Edit Flagged</option>
          <option value="suspended" className="bg-slate-900">Suspended</option>
        </select>
      </div>

      {/* Mobile Card List (no horizontal scrolling) */}
      <div className="md:hidden space-y-3">
        {filtered.map((p) => {
          const { categoryLabel } = resolveProviderCategory(db.categories, p);
          const { townLabel } = resolveProviderTown(db.locations, p);
          const answers = getProviderAnswers(p);
          const detailsSummary =
            Object.entries(answers)
              .filter(([k]) => k !== 'aadhaar_card' && k !== 'paymentDocId')
              .slice(0, 2)
              .map(([k, v]) => `${k}: ${v}`)
              .join(' • ') || p.address;

          return (
            <div key={p.id} className="glass-card rounded-[18px] p-4 space-y-3">
              {/* Top Row: Category + Status */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-white flex items-center gap-1.5">
                    <span className="truncate">{categoryLabel}</span>
                    {p.aadhaarVerified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" title="Verified" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 break-words">
                    {p.name && p.name.trim().toLowerCase() !== 'service provider' ? `${p.name} • ` : ''}
                    {p.phone}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${statusBadge(
                    p.status
                  )}`}
                >
                  {p.status === 'active'
                    ? p.adminReviewed
                      ? 'Live • Inspected'
                      : 'Live (Instant)'
                    : p.status.replace('_', ' ')}
                </span>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-white/[0.08]">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Location</p>
                  <p className="font-semibold text-white truncate mt-0.5">{townLabel}</p>
                  <p className="text-[11px] text-slate-400 truncate">{detailsSummary}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Subscription</p>
                  <p className="font-semibold text-emerald-300 mt-0.5 whitespace-nowrap">
                    ₹{p.subscriptionAmount || 199} Paid ✓
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {p.subscriptionExpiresAt ? `Till ${p.subscriptionExpiresAt}` : p.subscriptionPlanName || 'Active'}
                  </p>
                </div>
              </div>

              {/* Bottom Row: Aadhaar + Actions */}
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.08]">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Aadhaar</p>
                  <p className="font-mono text-xs text-slate-200 whitespace-nowrap">{p.aadhaarMasked || '—'}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleProviderFeatured(p.id)}
                    title="Toggle featured"
                    aria-label="Toggle featured"
                    className={`p-2 rounded-lg border min-h-[38px] min-w-[38px] flex items-center justify-center ${
                      p.featured
                        ? 'bg-[#9333EA]/20 border-[#9333EA] text-[#FFB800]'
                        : 'border-white/15 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                  {p.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => toggleProviderStatus(p.id, 'suspended')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-semibold whitespace-nowrap min-h-[38px]"
                    >
                      <Ban className="w-3.5 h-3.5 shrink-0" /> Suspend
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleProviderStatus(p.id, 'active')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-semibold whitespace-nowrap min-h-[38px]"
                    >
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" /> Activate
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="glass-card rounded-[18px] py-8 px-4 text-center text-xs text-slate-400">
            No providers match the selected filters.
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block glass-card rounded-[22px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-white/[0.04] text-slate-300 border-b border-white/10">
              <tr>
                <th className="py-3 px-4 font-semibold">Provider</th>
                <th className="py-3 px-4 font-semibold">Location &amp; Added Details</th>
                <th className="py-3 px-4 font-semibold">Subscription Paid</th>
                <th className="py-3 px-4 font-semibold">Aadhaar</th>
                <th className="py-3 px-4 font-semibold">App Visibility</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {filtered.map((p) => {
                const { categoryLabel } = resolveProviderCategory(db.categories, p);
                const { townLabel } = resolveProviderTown(db.locations, p);
                const answers = getProviderAnswers(p);
                return (
                  <tr key={p.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white flex items-center gap-1.5">
                        <span>{categoryLabel}</span>
                        {p.aadhaarVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" title="Verified" />}
                      </div>
                      <div className="text-xs text-slate-400">
                        {p.name && p.name.trim().toLowerCase() !== 'service provider' ? `${p.name} • ` : ''}{p.phone} • {p.address}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-semibold text-white">
                        {townLabel}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[210px]">
                        {Object.entries(answers)
                          .filter(([k]) => k !== 'aadhaar_card' && k !== 'paymentDocId')
                          .slice(0, 2)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(' • ') || p.address}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <p className="font-semibold text-emerald-300 whitespace-nowrap">
                        {p.subscriptionPlanName || 'Monthly Plan'} • ₹{p.subscriptionAmount || 199} Paid ✓
                      </p>
                      <p className="text-[11px] text-slate-400 whitespace-nowrap">
                        {p.subscriptionExpiresAt ? `Valid till ${p.subscriptionExpiresAt}` : 'Active subscription'}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-300 whitespace-nowrap">{p.aadhaarMasked}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${statusBadge(
                          p.status
                        )}`}
                      >
                        {p.status === 'active'
                          ? p.adminReviewed
                            ? 'Live • Inspected'
                            : 'Live (Instant)'
                          : p.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => toggleProviderFeatured(p.id)}
                          title="Toggle featured"
                          className={`p-1.5 rounded-lg border shrink-0 ${
                            p.featured
                              ? 'bg-[#9333EA]/20 border-[#9333EA] text-[#FFB800]'
                              : 'border-white/15 text-slate-400 hover:text-white'
                          }`}
                        >
                          <Star className="w-4 h-4" />
                        </button>
                        {p.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => toggleProviderStatus(p.id, 'suspended')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            <Ban className="w-3.5 h-3.5 shrink-0" /> Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleProviderStatus(p.id, 'active')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            <CheckCircle className="w-3.5 h-3.5 shrink-0" /> Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No providers match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
