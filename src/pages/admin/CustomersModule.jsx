import { useState } from 'react';
import {
  Search,
  Ban,
  CheckCircle,
  Eye,
  X,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CreditCard,
  ImageOff,
  ExternalLink,
  Store,
  Clock,
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { useDialogFocus } from '../../components/admin/useDialogFocus';

function isDisplayableImage(val) {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return /^https?:\/\/.+/i.test(trimmed) || /^data:image\/[a-zA-Z0-9.+-]+;base64,.+/.test(trimmed);
}

function formatDate(val) {
  if (!val) return '—';
  const raw = typeof val === 'string' ? val : val?.toDate ? val.toDate().toISOString() : '';
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function extractCustomerPhotos(user) {
  if (!user) return [];
  const entries = [
    { key: 'profile', label: 'Profile Photo', src: user.profilePhotoUrl || user.profilePhotoPath || user.photoUrl || user.avatarUrl || '' },
    { key: 'shop', label: 'Shop / Work Photo', src: user.shopPhotoUrl || user.shopPhotoPath || '' },
    { key: 'aadhaar', label: 'Aadhaar / ID Proof', src: user.aadhaarPhotoUrl || user.aadhaarUrl || '' },
  ];
  return entries.filter((item) => typeof item.src === 'string' && item.src.trim().length > 0);
}

export function CustomersModule() {
  const { db, toggleUserStatus } = useMyCityStore();
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [failedPhotoKeys, setFailedPhotoKeys] = useState({});
  const detailDialogRef = useDialogFocus(!!selectedUser, () => setSelectedUser(null));

  const filtered = db.users.filter((u) => {
    const matchSearch =
      !search.trim() ||
      (u.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (u.phone || '').includes(search) ||
      (u.email || '').toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  const openCustomerModal = (u) => {
    setFailedPhotoKeys({});
    setSelectedUser(u);
  };

  const formatContact = (u) => [u.phone, u.email].filter((s) => s && String(s).trim()).join(' • ') || '—';

  const selectedCategoryName = selectedUser?.serviceCategoryId
    ? db.categories.find((c) => c.id === selectedUser.serviceCategoryId)?.nameEn || selectedUser.serviceCategoryId
    : '';

  const selectedPhotos = extractCustomerPhotos(selectedUser);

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
                <p className="text-xs text-slate-400 mt-0.5 break-all">{formatContact(u)}</p>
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

            {/* Bottom Row: Actions */}
            <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => openCustomerModal(u)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.07] hover:bg-white/15 border border-white/15 text-slate-100 text-xs font-bold whitespace-nowrap min-h-[38px]"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                View
              </button>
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
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-white">{u.name}</p>
                    <p className="text-xs text-slate-400">{formatContact(u)}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300">{u.address}</td>
                  <td className="py-3 px-4 capitalize text-xs font-semibold text-slate-200 whitespace-nowrap">{u.role}</td>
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
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openCustomerModal(u)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.07] hover:bg-white/15 border border-white/15 text-slate-100 text-xs font-bold whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        View
                      </button>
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
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No customers match the search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Details & Photos Modal */}
      {selectedUser && (
        <div
          ref={detailDialogRef}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedUser(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto thin-scroll glass-panel rounded-[22px] sm:rounded-[24px] p-5 sm:p-6 space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 id="customer-detail-title" className="font-heading font-bold text-lg text-white">
                    {selectedUser.name}
                  </h3>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                      selectedUser.status === 'active'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-400/25'
                    }`}
                  >
                    {selectedUser.status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize bg-[#9333EA]/20 border border-[#9333EA]/35 text-[#F5D0FE]">
                    {selectedUser.role}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mt-1 break-all">ID: {selectedUser.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
                aria-label="Close customer details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Photos Section */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Photos</h4>
              {selectedPhotos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedPhotos.map((photo) => {
                    const canRender = isDisplayableImage(photo.src) && !failedPhotoKeys[photo.key];
                    return (
                      <div
                        key={photo.key}
                        className="rounded-2xl bg-white/[0.04] border border-white/10 overflow-hidden flex flex-col"
                      >
                        <div className="aspect-[4/3] bg-black/30 flex items-center justify-center overflow-hidden">
                          {canRender ? (
                            <img
                              src={photo.src}
                              alt={photo.label}
                              className="w-full h-full object-cover"
                              onError={() =>
                                setFailedPhotoKeys((prev) => ({ ...prev, [photo.key]: true }))
                              }
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1.5 text-slate-400 p-4 text-center">
                              <ImageOff className="w-6 h-6" />
                              <span className="text-[11px]">
                                {isDisplayableImage(photo.src)
                                  ? 'Could not load image'
                                  : 'Stored as local/storage path (not a web URL)'}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-200 truncate">{photo.label}</span>
                          {canRender && /^https?:\/\//i.test(photo.src) && (
                            <a
                              href={photo.src}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FFB800] hover:underline shrink-0"
                            >
                              Open <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-dashed border-white/15 text-xs text-slate-400 text-center">
                  No photos uploaded by this customer yet.
                </div>
              )}
            </div>

            {/* Details Grid */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Account Details</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                    <Phone className="w-3 h-3" /> Phone
                  </p>
                  <p className="text-slate-100 font-semibold">{selectedUser.phone || '—'}</p>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5 min-w-0">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                    <Mail className="w-3 h-3" /> Email
                  </p>
                  <p className="text-slate-100 font-semibold break-all">{selectedUser.email || '—'}</p>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5 sm:col-span-2">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Address / City
                  </p>
                  <p className="text-slate-100 font-semibold">{selectedUser.address || selectedUser.city || '—'}</p>
                </div>

                {(selectedUser.shopName || selectedCategoryName) && (
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                      <Store className="w-3 h-3" /> Shop / Service
                    </p>
                    <p className="text-slate-100 font-semibold">
                      {[selectedUser.shopName, selectedCategoryName].filter(Boolean).join(' • ') || '—'}
                    </p>
                  </div>
                )}

                {selectedUser.workTime && (
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Work Time
                    </p>
                    <p className="text-slate-100 font-semibold">{selectedUser.workTime}</p>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                    <CreditCard className="w-3 h-3" /> Payment Status
                  </p>
                  <p className="text-slate-100 font-semibold capitalize">
                    {selectedUser.isPaid || selectedUser.paymentStatus === 'paid'
                      ? `Paid${selectedUser.registrationFeePaid ? ` (₹${selectedUser.registrationFeePaid})` : ''}`
                      : selectedUser.paymentStatus || 'Unpaid'}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-0.5">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Joined / Updated
                  </p>
                  <p className="text-slate-100 font-semibold">{formatDate(selectedUser.createdAt || selectedUser.updatedAt)}</p>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  toggleUserStatus(selectedUser.id);
                  setSelectedUser((prev) =>
                    prev ? { ...prev, status: prev.status === 'active' ? 'blocked' : 'active' } : null
                  );
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold border ${
                  selectedUser.status === 'active'
                    ? 'bg-rose-500/15 border-rose-400/30 text-rose-300 hover:bg-rose-500/25'
                    : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25'
                }`}
              >
                {selectedUser.status === 'active' ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                {selectedUser.status === 'active' ? 'Block Customer' : 'Unblock Customer'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="px-5 py-2.5 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
