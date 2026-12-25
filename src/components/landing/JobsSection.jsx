import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Phone,
  MessageCircle,
  MapPin,
  Upload,
  CheckCircle2,
  Building2,
  Clock,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useMyCityStore } from '../../data/store';
import { CONFIG } from '../../data/config';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export function JobsSection({ onScrollTo }) {
  const { lang, t, tr } = useLanguage();
  const { db } = useMyCityStore();
  const reducedMotion = usePrefersReducedMotion();

  const [selectedDistrictIdx, setSelectedDistrictIdx] = useState(0);
  const [sliderIdx, setSliderIdx] = useState(2); // 0 -> 1 day, 1 -> 2 days, 2 -> 5 days (default 500 + GST)

  // Cycle district chip highlight gently unless user interacts
  const [userPickedDistrict, setUserPickedDistrict] = useState(false);
  useEffect(() => {
    if (userPickedDistrict || reducedMotion) return;
    const timer = setInterval(() => {
      setSelectedDistrictIdx((prev) => (prev + 1) % CONFIG.jobDistricts.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [userPickedDistrict, reducedMotion]);

  const activeDistrict = CONFIG.jobDistricts[selectedDistrictIdx];
  const liveAds = db.jobAds.filter((ad) => ad.status === 'live');
  const matchingAds = liveAds.filter((ad) => ad.districtId === activeDistrict.id);
  const displayedAds = (matchingAds.length > 0 ? matchingAds : liveAds).slice(0, 2);

  const selectedDays = CONFIG.adPricing.daySteps[sliderIdx] || 5;
  const dailyRate = db.settings.adDailyRate || CONFIG.adPricing.dailyRate;
  const gstRate = db.settings.gstRate ?? CONFIG.adPricing.defaultGstPercent;
  const basePrice = selectedDays * dailyRate;
  const gstAmount = Math.round((basePrice * gstRate) / 100);
  const totalPrice = basePrice + gstAmount;

  return (
    <section
      id="jobs"
      className="relative min-h-screen py-20 sm:py-24 flex items-center bg-[#F3ECFF]/70 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full space-y-10">
        {/* Heading + District Chips Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#1B0642]/10 text-[#1B0642] text-xs font-semibold uppercase tracking-wider">
              {t.jobs.eyebrow}
            </span>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl text-[#1B0642] leading-tight">
              {t.jobs.title}
            </h2>
            <p className="text-sm sm:text-base text-[#1B0642]/75">{t.jobs.subtitle}</p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#1B0642]/70">{t.jobs.districtLabel}</p>
            <div className="flex flex-wrap gap-2">
              {CONFIG.jobDistricts.map((dist, idx) => {
                const active = idx === selectedDistrictIdx;
                return (
                  <button
                    key={dist.id}
                    type="button"
                    onClick={() => {
                      setUserPickedDistrict(true);
                      setSelectedDistrictIdx(idx);
                    }}
                    className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
                      active
                        ? 'text-[#FAF7FF]'
                        : 'bg-white border border-[#1B0642]/15 text-[#1B0642] hover:border-[#E11D84]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="job-district-pill"
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 460, damping: 34 }
                        }
                        className="absolute inset-0 rounded-full bg-[#1B0642] shadow-sm -z-0"
                      />
                    )}
                    <span className="relative z-10">{lang === 'mr' ? dist.mr : lang === 'hi' ? dist.hi : dist.en}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Split Layout: Left Job Seeker Cards | Right Employer Ad Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Fanned Multi-Role Job Cards */}
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#059669]">
              <Briefcase className="w-4 h-4" aria-hidden="true" />
              <span>{t.jobs.seekerBadge}</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeDistrict.id}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="space-y-4"
              >
                {displayedAds.length === 0 ? (
                  <div className="job-stack-card rounded-[20px] bg-white border border-[#1B0642]/10 p-6 sm:p-8 shadow-soft text-center space-y-2">
                    <Briefcase className="w-8 h-8 text-[#E11D84] mx-auto" aria-hidden="true" />
                    <h3 className="font-heading font-bold text-base sm:text-lg text-[#1B0642]">
                      {t.jobs.emptyTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1B0642]/70 max-w-md mx-auto">
                      {t.jobs.emptyDesc}
                    </p>
                  </div>
                ) : (
                  displayedAds.map((ad, idx) => (
                  <article
                    key={ad.id}
                    className={`job-stack-card rounded-[20px] bg-white border border-[#1B0642]/10 hover:border-[#E11D84]/40 p-5 shadow-card transition-all duration-300 hover:-translate-y-1 ${
                      idx === 1 ? 'lg:ml-6' : ''
                    }`}
                  >
                  <div className="flex flex-col sm:flex-row gap-4">
                    {/* Shop Photo SVG Placeholder */}
                    <div className="w-full sm:w-24 h-24 rounded-2xl bg-gradient-to-br from-[#1B0642] to-[#4C1D95] flex flex-col items-center justify-center text-[#FAF7FF] shrink-0 p-2 text-center">
                      <Building2 className="w-7 h-7 text-[#E11D84] mb-1" aria-hidden="true" />
                      <span className="text-[10px] font-medium text-white/80">{t.jobs.shopPhoto}</span>
                    </div>

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-heading font-bold text-base sm:text-lg text-[#1B0642] truncate">
                            {tr(ad.companyName, ad.companyNameMr)}
                          </h3>
                          <p className="text-xs text-[#1B0642]/70 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-[#E11D84] shrink-0" aria-hidden="true" />
                            <span>{tr(ad.place, ad.placeMr)}</span>
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#10B981]/15 text-[#059669] text-[11px] font-bold whitespace-nowrap">
                          {ad.payRange}
                        </span>
                      </div>

                      {/* Multiple positions with counts matching ABC Honda sketch */}
                      {(() => {
                        const posList = Array.isArray(ad.positions)
                          ? ad.positions.map((pos, i) =>
                              typeof pos === 'string'
                                ? { key: `${pos}-${i}`, role: pos, roleMr: undefined, vacancies: null }
                                : {
                                    key: `${pos?.role || 'role'}-${i}`,
                                    role: pos?.role || 'Open Role',
                                    roleMr: pos?.roleMr,
                                    vacancies: pos?.vacancies ?? null,
                                  }
                            )
                          : typeof ad.positions === 'string' && ad.positions.trim()
                          ? ad.positions
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean)
                              .map((role, i) => ({
                                key: `${role}-${i}`,
                                role,
                                roleMr: undefined,
                                vacancies: null,
                              }))
                          : [];
                        if (posList.length === 0) return null;
                        return (
                          <div className="flex flex-wrap gap-1.5">
                            {posList.map((pos) => (
                              <span
                                key={pos.key}
                                className="px-2.5 py-1 rounded-lg bg-[#FAF7FF] border border-[#1B0642]/15 text-xs font-semibold text-[#1B0642]"
                              >
                                {tr(pos.role, pos.roleMr)}
                                {pos.vacancies !== null && pos.vacancies !== undefined && (
                                  <>
                                    : <span className="text-[#BE185D]">{pos.vacancies}</span>
                                  </>
                                )}
                              </span>
                            ))}
                          </div>
                        );
                      })()}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1B0642]/10">
                        <span className="text-xs text-[#1B0642]/70 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#1B0642]/50" aria-hidden="true" />
                          {ad.jobType} • {t.jobs.expLabel} {ad.experience}
                        </span>

                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1B0642] text-[#FAF7FF] text-xs font-semibold">
                            <Phone className="w-3 h-3 text-[#E11D84]" aria-hidden="true" />
                            {t.jobs.callBtn}
                          </span>
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#10B981] text-white text-xs font-semibold">
                            <MessageCircle className="w-3 h-3" aria-hidden="true" />
                            {t.jobs.waBtn}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  </article>
                ))
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* RIGHT: Interactive "Post an ad" mini-flow matching Business Panel sketch */}
          <div className="lg:col-span-6 rounded-[20px] bg-[#1B0642] text-[#FAF7FF] p-6 sm:p-7 shadow-card space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E11D84]">
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{t.jobs.employerBadge}</span>
              </span>
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/10 text-white/85">
                {t.jobs.areaSample}
              </span>
            </div>

            {/* 4-step checklist chips */}
            <div className="grid grid-cols-2 gap-2.5">
              {t.jobs.adFlowSteps.map((label, i) => (
                <div
                  key={label}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-white/10 border border-white/10 text-xs"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
                  <span className="leading-snug">
                    {i + 1}. {label}
                  </span>
                </div>
              ))}
            </div>

            {/* Interactive Ad Duration Slider (1D, 2D, 5D) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/15 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ad-days-slider" className="text-sm font-semibold">
                  {t.jobs.adDurationLabel}
                </label>
                <span className="px-3 py-1 rounded-full bg-[#E11D84] text-[#1B0642] text-xs font-bold">
                  {selectedDays} {selectedDays === 1 ? t.jobs.dayUnit : t.jobs.daysUnit}
                </span>
              </div>

              <input
                id="ad-days-slider"
                type="range"
                min={0}
                max={2}
                step={1}
                value={sliderIdx}
                onChange={(e) => setSliderIdx(Number(e.target.value))}
                className="w-full accent-[#E11D84] cursor-pointer"
                aria-label="Choose advertisement duration"
              />

              <div className="grid grid-cols-3 gap-2">
                {CONFIG.adPricing.daySteps.map((days, idx) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setSliderIdx(idx)}
                    className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors ${
                      sliderIdx === idx
                        ? 'bg-[#E11D84]/20 border-[#E11D84] text-[#E11D84]'
                        : 'bg-white/5 border-white/10 text-white/70 hover:text-white'
                    }`}
                  >
                    {days} {days === 1 ? t.jobs.dayUnit : t.jobs.daysUnit} • ₹{days * dailyRate}
                  </button>
                ))}
              </div>

              {/* Price & GST Breakdown matching sketch */}
              <div className="pt-3 border-t border-white/15 space-y-1.5 text-sm">
                <div className="flex justify-between text-white/80">
                  <span>
                    {t.jobs.baseCostLabel} ({selectedDays} {selectedDays === 1 ? t.jobs.dayUnit : t.jobs.daysUnit})
                  </span>
                  <span className="font-semibold">₹{basePrice}</span>
                </div>
                <div className="flex justify-between text-white/80">
                  <span>
                    {t.jobs.gstLabel} ({gstRate}%)
                  </span>
                  <span className="font-semibold">+ ₹{gstAmount}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-white/10 text-base font-bold text-[#E11D84]">
                  <span>{t.jobs.totalLabel}</span>
                  <motion.span
                    key={totalPrice}
                    initial={reducedMotion ? false : { scale: 0.9, opacity: 0.6 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className="text-xl font-heading"
                  >
                    ₹{totalPrice}/-
                  </motion.span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onScrollTo('download')}
              className="btn-shimmer w-full py-3.5 px-6 rounded-full bg-[#E11D84] hover:bg-[#BE185D] text-[#1B0642] font-bold text-sm sm:text-base transition-colors shadow-glow"
            >
              {t.jobs.payCta}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
