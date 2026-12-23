import { useEffect, useState } from 'react';
import { RotateCcw, CheckCircle2, Settings, Plus, Pencil, Trash2, Check, X, Users, User } from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { useDialogFocus } from '../../components/admin/useDialogFocus';

export function PaymentsModule() {
  const { db, adminUser, updateSettings, issueRefund, saveSubscriptionPlan, deleteSubscriptionPlan } =
    useMyCityStore();
  const canDeletePlans = adminUser?.role === 'super_admin';
  const [gstRate, setGstRate] = useState(db.settings.gstRate);
  const [adDailyRate, setAdDailyRate] = useState(db.settings.adDailyRate);
  const [adDurationDays, setAdDurationDays] = useState(db.settings.adDurationDays ?? 1);
  const [supportWhatsapp, setSupportWhatsapp] = useState(db.settings.supportWhatsapp || db.settings.supportPhone || '');
  const [supportHours, setSupportHours] = useState(db.settings.supportHours || '9:00 AM – 8:00 PM • Mon – Sun');
  const [adModerationRequired, setAdModerationRequired] = useState(db.settings.adModerationRequired);
  const [saved, setSaved] = useState(false);
  const [paymentTab, setPaymentTab] = useState('registration'); // 'registration' | 'ads'

  useEffect(() => {
    setGstRate(db.settings.gstRate);
    setAdDailyRate(db.settings.adDailyRate);
    setAdDurationDays(db.settings.adDurationDays ?? 1);
    setSupportWhatsapp(db.settings.supportWhatsapp || db.settings.supportPhone || '');
    setSupportHours(db.settings.supportHours || '9:00 AM – 8:00 PM • Mon – Sun');
    setAdModerationRequired(db.settings.adModerationRequired);
  }, [
    db.settings.gstRate,
    db.settings.adDailyRate,
    db.settings.adDurationDays,
    db.settings.supportWhatsapp,
    db.settings.supportPhone,
    db.settings.supportHours,
    db.settings.adModerationRequired,
  ]);

  const [planDays, setPlanDays] = useState(90);
  const [planPrice, setPlanPrice] = useState(349);
  const [planTargetProviderId, setPlanTargetProviderId] = useState('');

  const [editingPlanId, setEditingPlanId] = useState(null);
  const [editDraft, setEditDraft] = useState({ badge: '', durationDays: 30, price: 199, targetProviderId: '' });
  const [planError, setPlanError] = useState('');
  const [confirmDeletePlan, setConfirmDeletePlan] = useState(null);
  const deleteDialogRef = useDialogFocus(!!confirmDeletePlan, () => setConfirmDeletePlan(null));

  const getProviderLabel = (p) => {
    const cleanName = p.name && p.name.trim().toLowerCase() !== 'service provider' ? p.name.trim() : p.phone || p.id;
    const cat = db.categories.find((c) => c.id === p.categoryId);
    return cat ? `${cleanName} (${cat.nameEn})` : p.phone ? `${cleanName} (${p.phone})` : cleanName;
  };

  const handleSaveRules = (e) => {
    e.preventDefault();
    const parsedGst = Math.min(100, Math.max(0, Number(gstRate) || 0));
    const parsedDailyRate = Math.min(100000, Math.max(1, Number(adDailyRate) || 1));
    const parsedDurationDays = Math.min(365, Math.max(1, Math.round(Number(adDurationDays) || 1)));
    const cleanSupportPhone = String(supportWhatsapp || '').trim();
    const cleanSupportHours = String(supportHours || '').trim();
    setGstRate(parsedGst);
    setAdDailyRate(parsedDailyRate);
    setAdDurationDays(parsedDurationDays);
    updateSettings({
      gstRate: parsedGst,
      adDailyRate: parsedDailyRate,
      adDurationDays: parsedDurationDays,
      supportPhone: cleanSupportPhone,
      supportWhatsapp: cleanSupportPhone,
      supportHours: cleanSupportHours,
      adModerationRequired,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleAddPlan = async (e) => {
    e.preventDefault();
    setPlanError('');
    const parsedDays = Math.round(Number(planDays));
    const parsedPrice = Number(planPrice);
    if (!Number.isFinite(parsedDays) || parsedDays < 1 || parsedDays > 3650) {
      setPlanError('Validity must be between 1 and 3650 days.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 1 || parsedPrice > 1000000) {
      setPlanError('Price must be between ₹1 and ₹10,00,000.');
      return;
    }
    const targetProv = planTargetProviderId
      ? db.providers.find((p) => p.id === planTargetProviderId) || null
      : null;
    await saveSubscriptionPlan({
      nameEn: `${parsedDays}-Day Plan`,
      durationDays: parsedDays,
      price: parsedPrice,
      badge: targetProv ? 'Assigned' : 'All Providers',
      targetProviderId: targetProv ? targetProv.id : null,
      targetProviderName: targetProv ? targetProv.name : '',
      active: true,
    });
    setPlanTargetProviderId('');
  };

  const startEditPlan = (plan) => {
    setPlanError('');
    setEditingPlanId(plan.id);
    setEditDraft({
      badge: plan.badge || '',
      durationDays: plan.durationDays ?? 30,
      price: plan.price ?? 199,
      targetProviderId: plan.targetProviderId || '',
    });
  };

  const cancelEditPlan = () => {
    setEditingPlanId(null);
    setPlanError('');
  };

  const handleSaveEditPlan = async (e, plan) => {
    e.preventDefault();
    setPlanError('');
    const parsedDays = Math.round(Number(editDraft.durationDays));
    const parsedPrice = Number(editDraft.price);
    if (!Number.isFinite(parsedDays) || parsedDays < 1 || parsedDays > 3650) {
      setPlanError('Validity must be between 1 and 3650 days.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 1 || parsedPrice > 1000000) {
      setPlanError('Price must be between ₹1 and ₹10,00,000.');
      return;
    }
    const targetProv = editDraft.targetProviderId
      ? db.providers.find((p) => p.id === editDraft.targetProviderId) || null
      : null;
    await saveSubscriptionPlan({
      ...plan,
      nameEn: `${parsedDays}-Day Plan`,
      nameMr: '',
      badge: editDraft.badge.trim().slice(0, 40) || (targetProv ? 'Assigned' : 'All Providers'),
      durationDays: parsedDays,
      price: parsedPrice,
      targetProviderId: targetProv ? targetProv.id : null,
      targetProviderName: targetProv ? targetProv.name : '',
    });
    setEditingPlanId(null);
  };

  const handleConfirmDeletePlan = async () => {
    if (!confirmDeletePlan) return;
    const targetId = confirmDeletePlan.id;
    setConfirmDeletePlan(null);
    if (editingPlanId === targetId) {
      setEditingPlanId(null);
    }
    await deleteSubscriptionPlan(targetId);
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

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-black/20 border border-white/10 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!adModerationRequired}
                    onChange={(e) => setAdModerationRequired(e.target.checked)}
                    className="accent-[#9333EA] w-4 h-4 mt-0.5 shrink-0"
                  />
                  <span className="space-y-0.5">
                    <span className="block font-semibold text-slate-100">
                      Review job ads before they go live
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      {adModerationRequired
                        ? 'Currently ON: New paid ads wait for your approval first.'
                        : 'Currently OFF: Paid ads go live right after payment.'}
                    </span>
                  </span>
                </label>
              </div>
            </div>
          );
        })()}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <p className="text-[11px] text-slate-400">
            Service providers go live immediately after paying a subscription plan below.
          </p>
          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2.5 rounded-full coral-pill-glow text-white text-xs font-bold min-h-[40px]"
          >
            Save Changes
          </button>
        </div>
      </form>

      {/* Provider Subscription Plans */}
      <div className="glass-card rounded-[22px] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-heading font-bold text-base text-white">Service Provider Subscription Plans</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Service providers pick a plan and pay in the mobile app to go live immediately — admin sees every subscriber
            and the exact service details they added.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(db.subscriptionPlans || []).map((plan) => {
            const isEditing = editingPlanId === plan.id;
            return (
              <div
                key={plan.id}
                className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                  isEditing
                    ? 'bg-white/[0.08] border-[#9333EA]/60'
                    : plan.active
                    ? 'bg-white/[0.05] border-white/15'
                    : 'bg-white/[0.02] border-white/5 opacity-60'
                }`}
              >
                {isEditing ? (
                  <form onSubmit={(e) => handleSaveEditPlan(e, plan)} className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">Validity (Days) *</label>
                        <input
                          type="number"
                          min={1}
                          max={3650}
                          step={1}
                          value={editDraft.durationDays}
                          onChange={(e) => setEditDraft((prev) => ({ ...prev, durationDays: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-xl glass-input"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-300 mb-1">Price (₹) *</label>
                        <input
                          type="number"
                          min={1}
                          max={1000000}
                          value={editDraft.price}
                          onChange={(e) => setEditDraft((prev) => ({ ...prev, price: e.target.value }))}
                          className="w-full px-2.5 py-1.5 rounded-xl glass-input"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">Assign To</label>
                      <select
                        value={editDraft.targetProviderId}
                        onChange={(e) => setEditDraft((prev) => ({ ...prev, targetProviderId: e.target.value }))}
                        className="w-full px-2.5 py-1.5 rounded-xl glass-input"
                      >
                        <option value="" className="bg-slate-900">All Providers</option>
                        {db.providers.map((p) => (
                          <option key={p.id} value={p.id} className="bg-slate-900">
                            {getProviderLabel(p)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="submit"
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-3 rounded-full coral-pill-glow text-white font-bold"
                      >
                        <Check className="w-3.5 h-3.5" /> Save
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditPlan}
                        className="inline-flex items-center justify-center gap-1 py-1.5 px-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-slate-200 font-bold"
                      >
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            plan.targetProviderId
                              ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                              : 'bg-[#9333EA]/20 border-[#9333EA]/35 text-[#F5D0FE]'
                          }`}
                        >
                          {plan.targetProviderId ? (
                            <>
                              <User className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[160px]">
                                {plan.targetProviderName ||
                                  db.providers.find((p) => p.id === plan.targetProviderId)?.name ||
                                  'Specific Provider'}
                              </span>
                            </>
                          ) : (
                            <>
                              <Users className="w-3 h-3 shrink-0" />
                              <span>All Providers</span>
                            </>
                          )}
                        </span>
                        <p className="text-xs font-semibold text-slate-300">{plan.durationDays} days validity</p>
                      </div>
                      <p className="font-heading font-extrabold text-xl text-white shrink-0 whitespace-nowrap">₹{plan.price}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveSubscriptionPlan({ ...plan, active: !plan.active })}
                        className={`flex-1 py-1.5 rounded-full text-xs font-bold transition-colors ${
                          plan.active
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/30'
                            : 'bg-white/10 text-slate-300 hover:bg-white/15'
                        }`}
                      >
                        {plan.active ? 'Active in App' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditPlan(plan)}
                        aria-label={`Edit ${plan.nameEn}`}
                        title="Edit plan"
                        className="p-2 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/10 text-slate-200 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {canDeletePlans && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePlan(plan)}
                          aria-label={`Delete ${plan.nameEn}`}
                          title="Delete plan"
                          className="p-2 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-300 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
          {(db.subscriptionPlans || []).length === 0 && (
            <div className="md:col-span-2 xl:col-span-3 p-6 rounded-2xl border border-dashed border-white/15 text-center text-xs text-slate-400">
              No subscription plans configured yet. Add one below.
            </div>
          )}
        </div>

        {planError && (
          <p role="alert" className="text-xs font-semibold text-rose-400">
            {planError}
          </p>
        )}

        <form
          onSubmit={handleAddPlan}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10 text-xs items-end"
        >
          <div>
            <label htmlFor="new-plan-days" className="block font-semibold text-slate-300 mb-1.5">
              Validity (Days)
            </label>
            <div className="relative">
              <input
                id="new-plan-days"
                type="number"
                min={1}
                max={3650}
                step={1}
                value={planDays}
                onChange={(e) => {
                  setPlanError('');
                  setPlanDays(e.target.value);
                }}
                placeholder="e.g. 30"
                className="w-full pl-3 pr-12 py-2 rounded-xl glass-input"
                required
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                days
              </span>
            </div>
          </div>

          <div>
            <label htmlFor="new-plan-price" className="block font-semibold text-slate-300 mb-1.5">
              Price (₹)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                ₹
              </span>
              <input
                id="new-plan-price"
                type="number"
                min={1}
                max={1000000}
                value={planPrice}
                onChange={(e) => {
                  setPlanError('');
                  setPlanPrice(e.target.value);
                }}
                placeholder="e.g. 349"
                className="w-full pl-7 pr-3 py-2 rounded-xl glass-input"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-plan-target" className="block font-semibold text-slate-300 mb-1.5">
              Assign To
            </label>
            <select
              id="new-plan-target"
              value={planTargetProviderId}
              onChange={(e) => {
                setPlanError('');
                setPlanTargetProviderId(e.target.value);
              }}
              className="w-full px-3 py-2 rounded-xl glass-input"
            >
              <option value="" className="bg-slate-900">All Providers</option>
              {db.providers.map((p) => (
                <option key={p.id} value={p.id} className="bg-slate-900">
                  {getProviderLabel(p)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full coral-pill-glow text-white font-bold min-h-[40px]"
          >
            <Plus className="w-3.5 h-3.5" /> Add Plan
          </button>
        </form>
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

      {/* Delete Subscription Plan Confirmation Dialog */}
      {confirmDeletePlan && (
        <div
          ref={deleteDialogRef}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-plan-title"
        >
          <div className="w-full max-w-md glass-panel rounded-[22px] p-6 space-y-4">
            <h3 id="delete-plan-title" className="font-heading font-bold text-lg text-white">
              Delete &ldquo;{confirmDeletePlan.nameEn}&rdquo;?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              This removes the <strong className="text-white">₹{confirmDeletePlan.price}</strong> plan (
              {confirmDeletePlan.durationDays} days validity) from new mobile app checkouts.{' '}
              {db.providers.filter((p) => p.subscriptionPlanId === confirmDeletePlan.id).length > 0 && (
                <span className="text-rose-300 font-semibold">
                  ({db.providers.filter((p) => p.subscriptionPlanId === confirmDeletePlan.id).length} existing provider
                  record(s) reference this plan.)
                </span>
              )}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeletePlan(null)}
                className="px-4 py-2 rounded-full border border-white/15 text-xs font-bold text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePlan}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
