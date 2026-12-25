import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, CheckCircle2, Settings, ArrowRight } from 'lucide-react';
import { useMyCityStore } from '../../data/store';

export function PaymentsModule() {
  const { db, updateSettings, issueRefund } = useMyCityStore();
  const [gstRate, setGstRate] = useState(db.settings.gstRate);
  const [adDailyRate, setAdDailyRate] = useState(db.settings.adDailyRate);
  const [adDurationDays, setAdDurationDays] = useState(db.settings.adDurationDays ?? 1);
  const [adDurationOptionsText, setAdDurationOptionsText] = useState(
    (Array.isArray(db.settings.adDurationOptions) && db.settings.adDurationOptions.length > 0
      ? db.settings.adDurationOptions
      : [1, 2, 5, 7, 15, 30]
    ).join(', ')
  );
  const [supportWhatsapp, setSupportWhatsapp] = useState(db.settings.supportWhatsapp || db.settings.supportPhone || '');
  const [supportHours, setSupportHours] = useState(db.settings.supportHours || '9:00 AM – 8:00 PM • Mon – Sun');
  const [saved, setSaved] = useState(false);
  const [paymentTab, setPaymentTab] = useState('registration'); // 'registration' | 'ads'

  useEffect(() => {
    setGstRate(db.settings.gstRate);
    setAdDailyRate(db.settings.adDailyRate);
    setAdDurationDays(db.settings.adDurationDays ?? 1);
    setAdDurationOptionsText(
      (Array.isArray(db.settings.adDurationOptions) && db.settings.adDurationOptions.length > 0
        ? db.settings.adDurationOptions
        : [1, 2, 5, 7, 15, 30]
      ).join(', ')
    );
    setSupportWhatsapp(db.settings.supportWhatsapp || db.settings.supportPhone || '');
    setSupportHours(db.settings.supportHours || '9:00 AM – 8:00 PM • Mon – Sun');
  }, [
    db.settings.gstRate,
    db.settings.adDailyRate,
    db.settings.adDurationDays,
    db.settings.adDurationOptions,
    db.settings.supportWhatsapp,
    db.settings.supportPhone,
    db.settings.supportHours,
  ]);

  const handleSaveRules = (e) => {
    e.preventDefault();
    const parsedGst = Math.min(100, Math.max(0, Number(gstRate) || 0));
    const parsedDailyRate = Math.min(100000, Math.max(1, Number(adDailyRate) || 1));
    const parsedDurationDays = Math.min(365, Math.max(1, Math.round(Number(adDurationDays) || 1)));
    const parsedDurationOptions = Array.from(
      new Set(
        String(adDurationOptionsText || '')
          .split(/[\s,]+/)
          .map((v) => Math.round(Number(v)))
          .filter((n) => Number.isFinite(n) && n >= 1 && n <= 365)
      )
    ).sort((a, b) => a - b);
    const finalDurationOptions =
      parsedDurationOptions.length > 0 ? parsedDurationOptions : [1, 2, 5, 7, 15, 30];
    const cleanSupportPhone = String(supportWhatsapp || '').trim();
    const cleanSupportHours = String(supportHours || '').trim();
    setGstRate(parsedGst);
    setAdDailyRate(parsedDailyRate);
    setAdDurationDays(parsedDurationDays);
    setAdDurationOptionsText(finalDurationOptions.join(', '));
    updateSettings({
      gstRate: parsedGst,
      adDailyRate: parsedDailyRate,
      adDurationDays: parsedDurationDays,
      adDurationOptions: finalDurationOptions,
      supportPhone: cleanSupportPhone,
      supportWhatsapp: cleanSupportPhone,
      supportHours: cleanSupportHours,
      adModerationRequired: true,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Pricing & Platform Policy */}
      <form onSubmit={handleSaveRules} className="glass-card rounded-[22px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-heading font-bold text-base text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#FFB800]" />
              <span>Ad Pricing &amp; App Rules</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Set the daily price for job ads, GST tax, and how approvals and calls work in the app.
            </p>
          </div>
          {saved && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved! Changes are live.
            </span>
          )}
        </div>

        {(() => {
          const sampleDays = Math.max(1, Math.round(Number(adDurationDays) || 1));
          const sampleBase = Math.max(0, Number(adDailyRate) || 0);
          const perDayEffective = Math.round((sampleBase / sampleDays) * 100) / 100;
          const sampleGstPct = Math.max(0, Number(gstRate) || 0);
          const sampleGst = Math.round((sampleBase * sampleGstPct) / 100);
          const sampleTotal = sampleBase + sampleGst;
          return (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              {/* Group 1: Job Ad Pricing */}
              <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3.5">
                <p className="font-heading font-bold text-sm text-white">Job Ad Pricing</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="ad-daily-rate-input" className="block font-semibold text-slate-200 mb-1">
                      Base Price (₹)
                    </label>
                    <input
                      id="ad-daily-rate-input"
                      type="number"
                      min={1}
                      value={adDailyRate}
                      onChange={(e) => setAdDailyRate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-input text-sm font-medium"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Default 1-day ad rate.</p>
                  </div>

                  <div>
                    <label htmlFor="ad-duration-days-input" className="block font-semibold text-slate-200 mb-1">
                      Base Days
                    </label>
                    <input
                      id="ad-duration-days-input"
                      type="number"
                      min={1}
                      max={365}
                      step={1}
                      value={adDurationDays}
                      onChange={(e) => setAdDurationDays(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-input text-sm font-medium"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Per-day = ₹{perDayEffective}.</p>
                  </div>

                  <div>
                    <label htmlFor="gst-rate-input" className="block font-semibold text-slate-200 mb-1">
                      GST Tax (%)
                    </label>
                    <input
                      id="gst-rate-input"
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={gstRate}
                      onChange={(e) => setGstRate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-input text-sm font-medium"
                      required
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Added on top of base price.</p>
                  </div>
                </div>

                <div>
                  <label htmlFor="ad-duration-options-input" className="block font-semibold text-slate-200 mb-1">
                    Duration Options (Days)
                  </label>
                  <input
                    id="ad-duration-options-input"
                    type="text"
                    placeholder="e.g. 1, 2, 5, 7, 15, 30"
                    value={adDurationOptionsText}
                    onChange={(e) => setAdDurationOptionsText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input text-sm font-medium"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Comma-separated day presets shown in the Post Business Ad form (synced live from Firestore).
                  </p>
                </div>

                {/* Live Example Bill */}
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-emerald-200 font-medium">
                    Example {sampleDays}-day ad bill:
                  </span>
                  <span className="text-xs font-bold text-emerald-300">
                    ₹{sampleBase} + ₹{sampleGst} GST ({sampleGstPct}%) = <span className="text-white">₹{sampleTotal}</span>
                  </span>
                </div>
              </div>

              {/* Group 2: Help & Support + Ad Review */}
              <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3.5">
                <p className="font-heading font-bold text-sm text-white">Help &amp; Support (Synced to App)</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="support-whatsapp-input" className="block font-semibold text-slate-200 mb-1">
                      WhatsApp / Support Phone
                    </label>
                    <input
                      id="support-whatsapp-input"
                      type="text"
                      placeholder="e.g. 9198XXXXXXXX"
                      value={supportWhatsapp}
                      onChange={(e) => setSupportWhatsapp(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-input text-sm"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Used by Help &amp; Support button.</p>
                  </div>

                  <div>
                    <label htmlFor="support-hours-input" className="block font-semibold text-slate-200 mb-1">
                      Support Hours
                    </label>
                    <input
                      id="support-hours-input"
                      type="text"
                      placeholder="9:00 AM – 8:00 PM • Mon – Sun"
                      value={supportHours}
                      onChange={(e) => setSupportHours(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-input text-sm"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Shown under Help &amp; Support.</p>
                  </div>
                </div>

              </div>
            </div>
          );
        })()}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <p className="text-[11px] text-slate-400">
            Service provider subscription prices are managed per service in{' '}
            <Link to="/admin/categories" className="text-[#FFB800] font-semibold hover:underline">
              Services &amp; Forms
            </Link>
            .
          </p>
          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2.5 rounded-full coral-pill-glow text-white text-xs font-bold min-h-[40px]"
          >
            Save Changes
          </button>
        </div>
      </form>

      {/* Single Source of Truth Notice for Service Pricing */}
      <div className="glass-card rounded-[22px] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h2 className="font-heading font-bold text-sm sm:text-base text-white">
            Service Provider Subscription Pricing
          </h2>
          <p className="text-xs text-slate-400">
            Managed per service inside Services &amp; Forms so prices stay consistent everywhere.
          </p>
        </div>
        <Link
          to="/admin/categories"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full coral-pill-glow text-white text-xs font-bold shrink-0 hover:opacity-95"
        >
          <span>Open Services &amp; Forms</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      {/* Transactions & Refunds Ledger (Two Organized Tabs) */}
      {(() => {
        const regList = [
          ...(db.registrationPayments || []),
          ...(db.payments || []).filter((p) => p.purpose === 'registration' || p.purpose === 'subscription'),
        ];
        const adList = [
          ...(db.adPayments || []),
          ...(db.payments || []).filter((p) => p.purpose === 'job_ad' || p.purpose === 'ad' || p.type === 'ad'),
        ];
        const activePayments = paymentTab === 'registration' ? regList : adList;
        return (
          <div className="glass-card rounded-[22px] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading font-bold text-base text-white mr-2">
                  Transactions &amp; Refunds Ledger
                </h2>
                <button
                  type="button"
                  onClick={() => setPaymentTab('registration')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    paymentTab === 'registration'
                      ? 'coral-pill-glow text-white'
                      : 'bg-white/[0.06] border border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  Registration Payments ({regList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentTab('ads')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    paymentTab === 'ads'
                      ? 'coral-pill-glow text-white'
                      : 'bg-white/[0.06] border border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  Advertisement Payments ({adList.length})
                </button>
              </div>
              <span className="text-xs text-slate-400">{activePayments.length} records</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-white/[0.04] text-slate-300 border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4 font-semibold">User / Business</th>
                    <th className="py-3 px-4 font-semibold">Purpose</th>
                    <th className="py-3 px-4 font-semibold">Gateway ID</th>
                    <th className="py-3 px-4 font-semibold">Base + GST</th>
                    <th className="py-3 px-4 font-semibold">Total</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Refund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.08]">
                  {activePayments.map((pay) => (
                    <tr key={`${pay._collectionPath || 'legacy'}-${pay.id}`} className="hover:bg-white/[0.03]">
                      <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">{pay.userName}</td>
                      <td className="py-3 px-4 text-xs text-slate-300">{pay.categoryOrAd}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">{pay.gatewayId}</td>
                      <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                        ₹{pay.amount} + ₹{pay.gst}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#FFB800] whitespace-nowrap">₹{pay.total}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold capitalize whitespace-nowrap ${
                            pay.status === 'paid'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-400/25'
                          }`}
                        >
                          {pay.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {pay.status === 'paid' ? (
                          <button
                            type="button"
                            onClick={() => issueRefund(pay.id, 'Admin initiated refund', pay._collectionPath)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 text-xs font-bold whitespace-nowrap"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" /> Refund
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">Refunded</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {activePayments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No {paymentTab === 'registration' ? 'registration' : 'advertisement'} payments recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
