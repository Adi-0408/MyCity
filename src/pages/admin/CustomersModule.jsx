import { useState } from 'react';
import { Search, Ban, CheckCircle } from 'lucide-react';
import { useMyCityStore } from '../../data/store';

export function CustomersModule() {
  const { db, toggleUserStatus } = useMyCityStore();
  const [search, setSearch] = useState('');

  const filtered = db.users.filter((u) => {
    const matchSearch =
      !search.trim() ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.phone.includes(search) ||
      (u.email || '').toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-[20px] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer by name, phone, or email..."
            className="w-full min-w-0 pl-9 pr-3 py-2 rounded-xl glass-input text-sm"
          />
        </div>
      </div>

      {/* Mobile Card List (no horizontal scrolling) */}
      <div className="md:hidden space-y-3">
        {filtered.map((u) => (
          <div key={u.id} className="glass-card rounded-[18px] p-4 space-y-3">
            {/* Top Row: Name + Status */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-white truncate">{u.name}</p>
                <p className="text-xs text-slate-400 mt-0.5 break-all">
                  {u.phone}
                  {u.email ? ` • ${u.email}` : ''}
                </p>
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold capitalize whitespace-nowrap shrink-0 ${
                  u.status === 'active'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-400/25'
                }`}
              >
                {u.status}
              </span>
            </div>

            {/* Meta Row */}
            <div className="grid grid-cols-2 gap-2.5 text-xs pt-2 border-t border-white/[0.08]">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Address</p>
                <p className="text-slate-200 truncate mt-0.5">{u.address || '—'}</p>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Role</p>
                <p className="capitalize font-semibold text-slate-200 truncate mt-0.5">{u.role}</p>
              </div>
            </div>

            {/* Bottom Row: Source + Action */}
            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.08]">
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                  u.source === 'landing_early_access'
                    ? 'bg-[#9333EA]/20 text-[#F5D0FE] border border-[#9333EA]/35'
                    : 'bg-white/10 text-slate-200 border border-white/10'
                }`}
              >
                {u.source === 'landing_early_access' ? 'Web Lead' : 'Mobile App'}
              </span>
              <button
                type="button"
                onClick={() => toggleUserStatus(u.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border whitespace-nowrap min-h-[38px] ${
                  u.status === 'active'
                    ? 'bg-rose-500/15 border-rose-400/30 text-rose-300 hover:bg-rose-500/25'
                    : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25'
                }`}
              >
                {u.status === 'active' ? (
                  <Ban className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                {u.status === 'active' ? 'Block' : 'Unblock'}
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="glass-card rounded-[18px] py-8 px-4 text-center text-xs text-slate-400">
            No customers match the search.
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block glass-card rounded-[22px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-white/[0.04] text-slate-300 border-b border-white/10">
              <tr>
                <th className="py-3 px-4 font-semibold">Name &amp; Contact</th>
                <th className="py-3 px-4 font-semibold">Address</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Source</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-white">{u.name}</p>
                    <p className="text-xs text-slate-400">
                      {u.phone} {u.email ? `• ${u.email}` : ''}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300">{u.address}</td>
                  <td className="py-3 px-4 capitalize text-xs font-semibold text-slate-200 whitespace-nowrap">{u.role}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                        u.source === 'landing_early_access'
                          ? 'bg-[#9333EA]/20 text-[#F5D0FE] border border-[#9333EA]/35'
                          : 'bg-white/10 text-slate-200 border border-white/10'
                      }`}
                    >
                      {u.source === 'landing_early_access' ? 'Web Lead' : 'Mobile App'}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold capitalize whitespace-nowrap ${
                        u.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-400/25'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleUserStatus(u.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap ${
                        u.status === 'active'
                          ? 'bg-rose-500/15 border-rose-400/30 text-rose-300 hover:bg-rose-500/25'
                          : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25'
                      }`}
                    >
                      {u.status === 'active' ? (
                        <Ban className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      {u.status === 'active' ? 'Block' : 'Unblock'}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No customers match the search.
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
