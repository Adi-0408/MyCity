import { useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Download,
  MapPin,
  Sparkles,
  Search,
  ShieldCheck,
  Briefcase,
  Star,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { WaveDivider } from './WaveDivider';
import sangliHeritage from '../../assets/sangli-heritage.jpg';

const QUICK_CATEGORIES = [
  { label: 'Electrician', q: 'Electrician' },
  { label: 'Plumber', q: 'Plumber' },
  { label: 'Car Rental', q: 'Car Rental' },
  { label: 'Caregivers', q: 'Caregiver' },
  { label: 'Local Jobs', href: '/jobs' },
];

export function HeroSection({ onScrollTo }) {
  const { t } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const archY = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const floatCardTopY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const floatCardBottomY = useTransform(scrollYProgress, [0, 1], [0, -56]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="hero-section relative min-h-[100svh] pt-28 pb-28 sm:pt-32 sm:pb-32 lg:pt-36 lg:pb-36 flex items-center overflow-hidden bg-[#f7f4f7]"
    >
      {/* Soft ambient floating glow orbs */}
      <div
        aria-hidden="true"
        className="animate-float-slow pointer-events-none absolute -top-24 -left-24 w-80 h-80 sm:w-[440px] sm:h-[440px] rounded-full blur-3xl opacity-35"
        style={{ background: 'radial-gradient(circle, rgba(238,98,68,0.28) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="animate-float-reverse pointer-events-none absolute top-1/3 -right-24 w-72 h-72 sm:w-[420px] sm:h-[420px] rounded-full blur-3xl opacity-30"
        style={{ background: 'radial-gradient(circle, rgba(93,29,74,0.32) 0%, transparent 70%)' }}
      />

      {/* Subtle vertical architectural editorial margin rules */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden xl:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1240px] border-x border-[#e9e0ea]/70"
      />

      {/* Full-width faint Sangli heritage bridge engraving fading softly behind the hero floor */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-0 right-0 w-full lg:w-[68%] h-[220px] sm:h-[260px] opacity-30"
      >
        <img
          src={sangliHeritage}
          alt=""
          className="w-full h-full object-cover object-bottom mix-blend-multiply"
          style={{
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 20%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 20%, transparent 100%)',
          }}
        />
      </div>

      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
        {/* Left: Magazine Masthead Editorial Column */}
        <div className="lg:col-span-7 space-y-7">
          {/* Edition Eyebrow */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="flex flex-wrap items-center gap-3 text-[10.5px] font-bold uppercase tracking-[0.18em] text-[#6d5c6b]"
          >
            <span className="inline-flex items-center gap-1.5 text-[#ee6244]">
              <Sparkles className="w-3.5 h-3.5" />
              Apnocity • 2026
            </span>
            <span aria-hidden="true" className="h-px w-12 bg-[#d5c8d7]" />
            <span className="inline-flex items-center gap-1 text-[#2e0a24]">
              <MapPin className="w-3 h-3 text-[#2f7d24]" />
              {t.hero.badge}
            </span>
          </motion.div>

          {/* Monumental Editorial Serif Headline */}
          <motion.h1
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="font-editorial font-extrabold text-[44px] sm:text-[62px] lg:text-[72px] leading-[1.03] tracking-[-0.03em] text-[#2e0a24]"
          >
            {t.hero.headline}
          </motion.h1>

          {/* Coral-ruled Editorial Subtitle */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="flex items-stretch gap-4 max-w-xl"
          >
            <span aria-hidden="true" className="w-[3.5px] rounded-full bg-[#ee6244] shrink-0" />
            <p className="text-[15px] sm:text-lg text-[#564454] leading-relaxed">
              {t.hero.subline}
            </p>
          </motion.div>

          {/* Interactive Search Pill Bar */}
          <motion.form
            action="/app"
            method="get"
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="max-w-xl"
            role="search"
            aria-label="Search local services and jobs"
          >
            <div className="flex items-center gap-2 p-1.5 pl-4 sm:pl-5 rounded-full bg-white border border-[#dfd5e1] shadow-[0_12px_30px_-14px_rgba(46,10,36,0.2)] focus-within:border-[#3d0e31]/45 focus-within:ring-4 focus-within:ring-[#ee6244]/12 transition-all">
              <Search className="w-4 h-4 text-[#ee6244] shrink-0" aria-hidden="true" />
              <input
                type="search"
                name="q"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find electricians, drivers, jobs..."
                className="flex-1 min-w-0 bg-transparent text-sm text-[#2e0a24] placeholder:text-[#8d7b8b] focus:outline-none py-2"
              />
              <button
                type="submit"
                className="btn-shimmer shrink-0 px-5 sm:px-6 py-2.5 rounded-full bg-[#ee6244] hover:bg-[#da5235] text-white font-bold text-xs sm:text-sm shadow-[0_6px_16px_-4px_rgba(238,98,68,0.5)] transition-all"
              >
                Search
              </button>
            </div>

            {/* Quick Category Pills */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {QUICK_CATEGORIES.map((cat) => (
                <a
                  key={cat.label}
                  href={cat.href || `/app?q=${encodeURIComponent(cat.q)}`}
                  className="px-3 py-1 rounded-full bg-white/85 hover:bg-[#3d0e31] border border-[#e3dae4] hover:border-[#3d0e31] text-[11.5px] font-semibold text-[#4d3a4b] hover:text-white transition-all shadow-sm hover:-translate-y-0.5"
                >
                  {cat.label}
                </a>
              ))}
            </div>
          </motion.form>

          {/* Elevated Dual CTAs */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18 }}
            className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-1"
          >
            <a
              href="/app"
              className="btn-shimmer inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-[#ee6244] hover:bg-[#da5235] text-white font-bold text-sm shadow-[0_12px_28px_-8px_rgba(238,98,68,0.55)] hover:-translate-y-0.5 transition-all group"
            >
              <span>{t.nav.openAppFull}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </a>

            <button
              type="button"
              onClick={() => onScrollTo('download')}
              className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-white hover:bg-[#3d0e31] border border-[#3d0e31]/25 hover:border-[#3d0e31] text-[#2e0a24] hover:text-white font-bold text-sm shadow-[0_6px_18px_-10px_rgba(46,10,36,0.2)] transition-all"
            >
              <Download className="w-4 h-4 text-[#ee6244]" />
              <span>{t.hero.ctaPrimary}</span>
            </button>
          </motion.div>

          {/* Editorial Highlight Strip with hairline vertical dividers */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="grid grid-cols-3 gap-4 max-w-lg pt-5 border-t border-[#e1d7e3]"
          >
            <div>
              <p className="font-editorial font-extrabold text-xl sm:text-2xl text-[#2e0a24]">Direct</p>
              <p className="text-[11px] font-semibold text-[#6e5d6c] mt-0.5">Call &amp; WhatsApp</p>
            </div>
            <div className="border-l border-[#e1d7e3] pl-4">
              <p className="font-editorial font-extrabold text-xl sm:text-2xl text-[#ee6244]">0%</p>
              <p className="text-[11px] font-semibold text-[#6e5d6c] mt-0.5">Middleman Fee</p>
            </div>
            <div className="border-l border-[#e1d7e3] pl-4">
              <p className="font-editorial font-extrabold text-xl sm:text-2xl text-[#245320]">Live</p>
              <p className="text-[11px] font-semibold text-[#6e5d6c] mt-0.5">Verified Local Ads</p>
            </div>
          </motion.div>
        </div>

        {/* Right: Unique Double-Arch Architectural Showcase */}
        <div className="lg:col-span-5 relative flex items-center justify-center pt-4 lg:pt-0">
          {/* Offset decorative plum hairline arch behind */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -top-3 right-4 lg:right-0 w-[340px] sm:w-[375px] h-[445px] rounded-t-full border border-[#3d0e31]/20 pointer-events-none"
          />

          <motion.div
            style={reducedMotion ? undefined : { y: archY }}
            initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-[360px] sm:max-w-[385px] h-[430px] sm:h-[465px] rounded-t-full rounded-b-[28px] plum-hero-card p-3.5 overflow-hidden shadow-[0_26px_60px_-20px_rgba(46,10,36,0.48)]"
          >
            {/* Inner arch container */}
            <div className="relative w-full h-full rounded-t-full rounded-b-[20px] overflow-hidden border border-white/25 bg-[#f4edf6]">
              <img
                src={sangliHeritage}
                alt="Sangli heritage bridge"
                className="w-full h-full object-cover object-center scale-105"
                style={{ filter: 'sepia(0.16) hue-rotate(285deg) saturate(0.98) contrast(1.05)' }}
              />
              {/* Plum gradient veil at bottom for crisp typography */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#2e0a24]/90 via-[#3b0e2e]/20 to-transparent"
              />

              {/* Concentric subtle arcs inside top of frame */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 220"
                className="pointer-events-none absolute top-0 inset-x-0 w-full opacity-40"
                fill="none"
              >
                <circle cx="180" cy="0" r="105" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
                <circle cx="180" cy="0" r="145" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                <circle cx="105" cy="82" r="3.5" fill="#f06343" />
              </svg>

              {/* Editorial caption anchored at bottom inside arch */}
              <div className="absolute bottom-5 inset-x-5 text-white space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#f5b8a8]">
                  Heart of Sangli
                </p>
                <p className="font-editorial font-bold text-2xl leading-tight">
                  Local services &amp; jobs, crafted for your city.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Floating Notification Card — Top Left (Verified Pro) */}
          <motion.div
            style={reducedMotion ? undefined : { y: floatCardTopY }}
            initial={reducedMotion ? false : { opacity: 0, x: -20, y: 10 }}
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 1, x: 0, y: [0, -6, 0] }
            }
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    opacity: { duration: 0.5, delay: 0.32 },
                    x: { duration: 0.5, delay: 0.32 },
                    y: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
            className="hidden sm:flex items-center gap-2.5 absolute top-14 -left-2 lg:-left-6 z-20 px-3.5 py-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[#e3dae4] shadow-[0_14px_30px_-10px_rgba(46,10,36,0.22)]"
          >
            <span className="w-8 h-8 rounded-xl bg-[#e3efe0] border border-[#c4dfc0] text-[#245320] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="text-left leading-tight">
              <p className="text-[11.5px] font-bold text-[#2e0a24] whitespace-nowrap">
                Verified Electrician
              </p>
              <p className="text-[10.5px] font-semibold text-[#245320] inline-flex items-center gap-1 whitespace-nowrap">
                <Star className="w-3 h-3 fill-[#f59e0b] text-[#f59e0b]" />
                4.9 • Nearby
              </p>
            </div>
          </motion.div>

          {/* Floating Notification Card — Bottom Right (Live Jobs) */}
          <motion.div
            style={reducedMotion ? undefined : { y: floatCardBottomY }}
            initial={reducedMotion ? false : { opacity: 0, x: 20, y: 12 }}
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 1, x: 0, y: [0, 6, 0] }
            }
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    opacity: { duration: 0.5, delay: 0.44 },
                    x: { duration: 0.5, delay: 0.44 },
                    y: { duration: 5.8, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
            className="hidden sm:flex items-center gap-2.5 absolute bottom-10 -right-2 lg:-right-4 z-20 px-3.5 py-2.5 rounded-2xl bg-[#3d0e31]/95 backdrop-blur-md border border-white/20 shadow-[0_16px_34px_-12px_rgba(46,10,36,0.45)]"
          >
            <span className="w-8 h-8 rounded-xl bg-[#ee6244] text-white flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4" />
            </span>
            <div className="text-left leading-tight">
              <p className="text-[11.5px] font-bold text-white whitespace-nowrap">
                Live Local Jobs
              </p>
              <p className="text-[10.5px] font-semibold text-[#f5b8a8] inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Updated daily
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Multi-layered wave divider cutting into How It Works (#efeaf0) */}
      <WaveDivider to="blush" variant="forward" className="!absolute bottom-0 inset-x-0" />
    </section>
  );
}
