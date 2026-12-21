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
      <div className="glass-card rounded-[20px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer by name, phone, or email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl glass-input text-sm"
          />
        </div>
      </div>

      <div className="glass-card rounded-[22px] overflow-hidden">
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
                  <td className="py-3 px-4 capitalize text-xs font-semibold text-slate-200">{u.role}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.source === 'landing_early_access'
                          ? 'bg-[#B45309]/20 text-[#FDE68A] border border-[#B45309]/35'
                          : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {u.source === 'landing_early_access' ? 'Web Lead' : 'Mobile App'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${
                        u.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-400/25'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleUserStatus(u.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border ${
                        u.status === 'active'
                          ? 'bg-rose-500/15 border-rose-400/30 text-rose-300 hover:bg-rose-500/25'
                          : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25'
                      }`}
                    >
                      {u.status === 'active' ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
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
