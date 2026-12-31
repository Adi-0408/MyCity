import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase,
  MapPin,
  Clock,
  ArrowRight,
  Upload,
  FileText,
  Calendar,
  ShieldCheck,
  Phone,
  MessageCircle,
  Building2,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useMyCityStore } from '../../data/store';
import { CONFIG } from '../../data/config';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { WaveDivider } from './WaveDivider';

const STEP_ICONS = [Upload, FileText, MapPin, Calendar];
const STEP_TINTS = [
  'bg-[#f8e4e6] text-[#7a1f3d]',
  'bg-[#faeadd] text-[#8c471b]',
  'bg-[#ece6f5] text-[#4c2d73]',
  'bg-[#e3efe0] text-[#245320]',
];

export function JobsSection() {
  const { lang, t, tr } = useLanguage();
  const { db } = useMyCityStore();
  const reducedMotion = usePrefersReducedMotion();

  const [selectedDistrictIdx, setSelectedDistrictIdx] = useState(0);
  const [sliderIdx, setSliderIdx] = useState(0);

  const activeDistrict = CONFIG.jobDistricts[selectedDistrictIdx];
  const liveAds = db.jobAds.filter((ad) => ad.status === 'live');
  const matchingAds = liveAds.filter((ad) => ad.districtId === activeDistrict.id);
  const displayedAds = (matchingAds.length > 0 ? matchingAds : liveAds).slice(0, 3);

  const selectedDays = CONFIG.adPricing.daySteps[sliderIdx] || 1;
  const dailyRate = db.settings.adDailyRate || CONFIG.adPricing.dailyRate;
  const gstRate = db.settings.gstRate ?? CONFIG.adPricing.defaultGstPercent;
  const basePrice = selectedDays * dailyRate;
  const gstAmount = Math.round((basePrice * gstRate) / 100);
  const totalPrice = basePrice + gstAmount;

  return (
    <section id="jobs" className="relative pt-16 sm:pt-20 pb-0 bg-[#efeaf0] overflow-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 space-y-12">
        {/* Centered Editorial Heading */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-[#e3dae4] text-[#ee6244] text-[10.5px] font-bold uppercase tracking-[0.16em] shadow-sm">
            <Briefcase className="w-3 h-3" />
            {t.jobs.eyebrow}
          </span>
          <h2 className="font-editorial font-extrabold text-3xl sm:text-4xl lg:text-[46px] leading-[1.08] text-[#2e0a24]">
            {t.jobs.title}
          </h2>
          <p className="text-sm sm:text-base text-[#5d4c5b] leading-relaxed">{t.jobs.subtitle}</p>
        </motion.div>

        {/* Full-Width 4-Step Employer Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {t.jobs.adFlowSteps.map((label, idx) => {
            const Icon = STEP_ICONS[idx] || ShieldCheck;
            return (
              <motion.div
                key={label}
                initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="editorial-card rounded-[20px] p-5 flex items-start gap-3.5"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${STEP_TINTS[idx % STEP_TINTS.length]}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9b8a99] tabular-nums">
                    Step 0{idx + 1}
                  </p>
                  <p className="font-editorial font-bold text-base text-[#2e0a24] mt-0.5 leading-snug">
                    {label}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Full-Width Plum Pricing & CTA Ribbon */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="plum-hero-card rounded-[26px] p-6 sm:p-8 text-white relative overflow-hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 600 160"
            className="pointer-events-none absolute right-0 top-0 h-full w-[58%] opacity-30"
            fill="none"
          >
            <circle cx="520" cy="140" r="130" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            <circle cx="520" cy="140" r="190" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
            <circle cx="240" cy="48" r="3.5" fill="#f06343" />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left: Duration Selector */}
            <div className="lg:col-span-5 space-y-2.5">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#f5b8a8]">
                {t.jobs.employerBadge}
              </p>
              <div className="flex flex-wrap gap-2">
                {CONFIG.adPricing.daySteps.map((days, idx) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setSliderIdx(idx)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                      sliderIdx === idx
                        ? 'coral-accent-pill text-white'
                        : 'bg-white/12 border border-white/20 text-white hover:bg-white/22'
                    }`}
                  >
                    {days} {days === 1 ? 'Day' : 'Days'}
                  </button>
                ))}
              </div>
            </div>

            {/* Center: Live Price Breakdown */}
            <div className="lg:col-span-4 lg:border-l lg:border-white/15 lg:pl-7 space-y-0.5">
              <p className="font-sans font-extrabold text-3xl sm:text-4xl text-white tabular-nums leading-none">
                ₹{totalPrice}
              </p>
              <p className="text-xs text-white/75 pt-1">
                ₹{basePrice} base + ₹{gstAmount} GST ({gstRate}%) for {selectedDays}{' '}
                {selectedDays === 1 ? 'day' : 'days'}
              </p>
            </div>

            {/* Right: CTA Button */}
            <div className="lg:col-span-3 flex lg:justify-end">
              <a
                href="/jobs"
                className="btn-shimmer w-full lg:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#ee6244] hover:bg-[#da5235] text-white font-bold text-sm shadow-[0_10px_24px_-8px_rgba(238,98,68,0.55)] transition-all group whitespace-nowrap"
              >
                <span>Browse Jobs</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </motion.div>

        {/* Live Listings Row (balanced grid) */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-editorial font-bold text-xl sm:text-2xl text-[#2e0a24]">
              Live Local Opportunities
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {CONFIG.jobDistricts.map((dist, idx) => (
                <button
                  key={dist.id}
                  type="button"
                  onClick={() => setSelectedDistrictIdx(idx)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    idx === selectedDistrictIdx
                      ? 'bg-[#3d0e31] text-white shadow-sm'
                      : 'bg-white border border-[#e3dae4] text-[#4e3b4c] hover:border-[#3d0e31]/40'
                  }`}
                >
                  {lang === 'mr' ? dist.mr : lang === 'hi' ? dist.hi : dist.en}
                </button>
              ))}
            </div>
          </div>

          {displayedAds.length === 0 ? (
            <div className="bg-white border border-dashed border-[#d8cbd9] rounded-[22px] p-8 text-center space-y-2">
              <p className="font-editorial font-bold text-lg text-[#2e0a24]">{t.jobs.emptyTitle}</p>
              <p className="text-xs sm:text-sm text-[#614f5f] max-w-md mx-auto">{t.jobs.emptyDesc}</p>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-4 ${
                displayedAds.length === 1
                  ? 'max-w-xl'
                  : displayedAds.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {displayedAds.map((ad) => (
                <article
                  key={ad.id}
                  className="editorial-card rounded-[22px] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#3d0e31] text-white flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-[#f06343]" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-editorial font-bold text-base text-[#2e0a24] truncate">
                          {tr(ad.companyName, ad.companyNameMr)}
                        </h4>
                        <p className="text-xs text-[#614f5f] flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-[#ee6244] shrink-0" />
                          {tr(ad.place, ad.placeMr)}
                        </p>
                      </div>
                    </div>
                    {ad.payRange && (
                      <span className="px-2.5 py-1 rounded-full bg-[#e3efe0] border border-[#c4dfc0] text-[#245320] text-[11px] font-bold shrink-0">
                        {ad.payRange}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#eee7ef]">
                    <span className="text-xs text-[#614f5f] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#3d0e31]" />
                      {ad.jobType} • {t.jobs.expLabel} {ad.experience}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#3d0e31] text-white text-[11px] font-bold">
                        <Phone className="w-3 h-3 text-[#f06343]" />
                        {t.jobs.callBtn}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#10B981] text-white text-[11px] font-bold">
                        <MessageCircle className="w-3 h-3" />
                        {t.jobs.waBtn}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Multi-layered reverse wave divider cutting into Why ApnoCity (#f7f4f7) */}
      <WaveDivider to="cream" variant="reverse" className="mt-14 sm:mt-20" />
    </section>
  );
}
