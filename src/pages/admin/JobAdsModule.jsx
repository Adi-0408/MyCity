import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  CalendarPlus,
  Ban,
  Phone,
  MessageCircle,
  Plus,
  Building2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useMyCityStore } from '../../data/store';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export function JobAdsModule() {
  const reducedMotion = usePrefersReducedMotion();
  const { db, updateJobAdStatus, createJobAd } = useMyCityStore();
  const [statusTab, setStatusTab] = useState('all');
  const [showCreate, setShowCreate] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [place, setPlace] = useState('');
  const [districtId, setDistrictId] = useState('loc_sangli');
  const [payRange, setPayRange] = useState('₹10,000 – ₹18,000');
  const [jobType, setJobType] = useState('Full time');
  const [experience, setExperience] = useState('1–2 years');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState('');
  const [days, setDays] = useState(5);
  const [positions, setPositions] = useState([{ role: 'Sales Executive', vacancies: 2 }]);

  const filtered = db.jobAds.filter((a) => statusTab === 'all' || a.status === statusTab);

  const gstRate = db.settings.gstRate ?? 14;
  const dailyRate = db.settings.adDailyRate ?? 100;
  const baseAmount = days * dailyRate;
  const gstAmount = Math.round((baseAmount * gstRate) / 100);
  const totalAmount = baseAmount + gstAmount;

  const handleExtend = (ad) => {
    const end = new Date(ad.endDate);
    end.setDate(end.getDate() + 2);
    updateJobAdStatus(ad.id, 'live', {
      endDate: end.toISOString().slice(0, 10),
      days: (ad.days || 1) + 2,
    });
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    setFormError('');
    const cleanPhone = phone.replace(/\D/g, '').slice(0, 10);
    if (!companyName.trim()) {
      setFormError('Please enter the company or shop name.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    const start = new Date();
    const end = new Date();
    end.setDate(start.getDate() + days);

    createJobAd({
      ownerName: 'Admin / Employer',
      companyName: companyName.trim(),
      place: place.trim() || 'Sangli',
      districtId,
      talukaId: null,
      villageId: null,
      payRange,
      jobType,
      experience,
      positions: positions.filter((p) => p.role.trim()),
      phone: cleanPhone,
      whatsapp: cleanPhone,
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      days,
      baseAmount,
      gstAmount,
      totalAmount,
      status: 'live',
      adminReviewed: false,
    });
    setCompanyName('');
    setPlace('');
    setPhone('');
    setFormError('');
    setShowCreate(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['all', 'live', 'scheduled', 'expired', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusTab(st)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                statusTab === st
                  ? 'coral-pill-glow text-white'
                  : 'bg-white/[0.06] border border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {st} ({st === 'all' ? db.jobAds.length : db.jobAds.filter((a) => a.status === st).length})
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full coral-pill-glow text-white text-xs font-bold hover:opacity-95"
        >
          <Plus className="w-4 h-4" />
          <span>{showCreate ? 'Close Form' : 'Simulate Business Ad'}</span>
        </button>
      </div>

      {/* Create Multi-Role Business Ad Drawer */}
      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="glass-card rounded-[22px] border border-[#B45309]/40 p-5 sm:p-6 space-y-4 text-xs"
        >
          <h2 className="font-heading font-bold text-base text-white">New Multi-Role Business Ad (Instant Live on Pay)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Company / Shop Name *"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
              required
            />
            <input
              type="text"
              placeholder="Area / Place (e.g. Kupwad)"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
            />
            <select
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
            >
              {db.locations
                .filter((l) => l.showInJobsPicker)
                .map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900">
                    {l.nameEn}
                  </option>
                ))}
            </select>
            <input
              type="text"
              placeholder="Salary Range"
              value={payRange}
              onChange={(e) => setPayRange(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
            />
            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl glass-input"
            >
              <option value="Full time" className="bg-slate-900">Full time</option>
              <option value="Part time" className="bg-slate-900">Part time</option>
            </select>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              pattern="[0-9]{10}"
              title="Enter 10-digit mobile number"
              placeholder="10-digit Phone & WhatsApp *"
              value={phone}
              onChange={(e) => {
                setFormError('');
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
              }}
              className="px-3.5 py-2.5 rounded-xl glass-input"
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200">Open Positions &amp; Vacancies</span>
              <button
                type="button"
                onClick={() => setPositions((p) => [...p, { role: '', vacancies: 1 }])}
                className="text-[#FBBF24] font-bold hover:underline"
              >
                + Add another position
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {positions.map((pos, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Position (e.g. Manager)"
                    value={pos.role}
                    onChange={(e) =>
                      setPositions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, role: e.target.value } : item))
                      )
                    }
                    className="flex-1 px-3 py-2 rounded-xl glass-input"
                  />
                  <input
                    type="number"
                    min={1}
                    value={pos.vacancies}
                    onChange={(e) =>
                      setPositions((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, vacancies: Number(e.target.value) } : item))
                      )
                    }
                    className="w-20 px-3 py-2 rounded-xl glass-input"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-300">Duration:</span>
              {[1, 2, 5].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`px-3 py-1 rounded-full font-bold ${
                    days === d ? 'coral-pill-glow text-white' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {d}D
                </button>
              ))}
              <span className="ml-2 font-bold text-emerald-400">
                ₹{baseAmount} + ₹{gstAmount} GST ({gstRate}%) = ₹{totalAmount}/-
              </span>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
            >
              Pay &amp; Go Live Now
            </button>
          </div>
          {formError && (
            <p role="alert" className="text-xs font-semibold text-rose-400">
              {formError}
            </p>
          )}
        </form>
      )}

      {/* Glass Job Ads Bento Grid */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-[22px] p-8 text-center text-xs sm:text-sm text-slate-400">
          No job ads match the selected status filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {filtered.map((ad) => (
          <motion.div
            key={ad.id}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="h-full glass-card rounded-[22px] p-5 hover:border-white/20 transition-colors flex flex-col justify-between gap-4"
          >
            <div className="flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#B45309]/25 to-[#F59E0B]/15 border border-[#B45309]/30 flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-[#FBBF24]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-heading font-bold text-base text-white truncate">{ad.companyName}</h3>
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {ad.place} • {ad.jobType} • <span className="text-emerald-300 font-semibold">{ad.payRange}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold capitalize border ${
                      ad.status === 'live'
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : ad.status === 'expired'
                        ? 'bg-white/10 border-white/15 text-slate-300'
                        : ad.status === 'rejected'
                        ? 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                        : 'bg-sky-500/15 border-sky-400/35 text-sky-300'
                    }`}
                  >
                    {ad.status === 'live' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                    {ad.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ad.positions.map((pos) => (
                    <span
                      key={pos.role}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-xs font-semibold text-slate-200"
                    >
                      {pos.role}: <span className="text-[#FBBF24]">{pos.vacancies}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pt-2.5 border-t border-white/10">
                  <span>
                    {ad.startDate} → {ad.endDate} ({ad.days}D)
                  </span>
                  <span className="font-bold text-white">
                    ₹{ad.baseAmount} + ₹{ad.gstAmount} GST = <span className="text-[#FBBF24]">₹{ad.totalAmount}</span>
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-sky-400" /> {ad.phone}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" /> {ad.whatsapp}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
              {ad.status !== 'live' && (
                <button
                  type="button"
                  onClick={() => updateJobAdStatus(ad.id, 'live')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-300 text-xs font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Restore Live
                </button>
              )}
              <button
                type="button"
                onClick={() => handleExtend(ad)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-200 text-xs font-bold"
              >
                <CalendarPlus className="w-3.5 h-3.5" /> Extend +2 Days
              </button>
              {ad.status !== 'rejected' && (
                <button
                  type="button"
                  onClick={() => updateJobAdStatus(ad.id, 'rejected')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-bold"
                >
                  {ad.status === 'live' ? <Ban className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                  {ad.status === 'live' ? 'Take Down' : 'Reject'}
                </button>
              )}
            </div>
          </motion.div>
        ))}
        </div>
      )}
    </div>
  );
}
