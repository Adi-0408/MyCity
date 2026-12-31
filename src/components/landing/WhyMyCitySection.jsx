import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShieldCheck,
  PhoneCall,
  MapPin,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Quote,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { CONFIG } from '../../data/config';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { WaveDivider } from './WaveDivider';

const FEATURE_ICONS = [ShieldCheck, PhoneCall, MapPin, Briefcase];
const FEATURE_TINTS = [
  'bg-[#e3efe0] text-[#245320]',
  'bg-[#f8e4e6] text-[#7a1f3d]',
  'bg-[#faeadd] text-[#8c471b]',
  'bg-[#ece6f5] text-[#4c2d73]',
];

function CountUpValue({ target, suffix, shouldAnimate, reducedMotion }) {
  const [val, setVal] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (reducedMotion) {
      setVal(target);
      return;
    }
    if (!shouldAnimate) return;

    let startTs = null;
    const duration = 800;
    let rafId;

    const step = (ts) => {
      if (!startTs) startTs = ts;
      const progress = Math.min(1, (ts - startTs) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, shouldAnimate, reducedMotion]);

  return (
    <span className="tabular-nums">
      {val.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

export function WhyMyCitySection() {
  const { lang, t } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const statLabels = {
    'stats.providers': t.why.stats.providers,
    'stats.towns': t.why.stats.towns,
    'stats.categories': t.why.stats.categories,
    'stats.jobs': t.why.stats.jobs,
  };

  const activeTestimonial = CONFIG.testimonials[quoteIdx];
  const quoteText =
    lang === 'mr'
      ? activeTestimonial.quoteMr || activeTestimonial.quoteEn
      : lang === 'hi'
      ? activeTestimonial.quoteHi || activeTestimonial.quoteEn
      : activeTestimonial.quoteEn;

  return (
    <section id="why-my-city" ref={sectionRef} className="relative pt-16 sm:pt-20 pb-0 bg-[#f7f4f7] overflow-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 space-y-12">
        {/* Heading */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="text-center max-w-2xl mx-auto space-y-3"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-[#f8e4e6] border border-[#e8cbd0] text-[#7a1f3d] text-[10.5px] font-bold uppercase tracking-[0.14em]">
            {t.why.eyebrow}
          </span>
          <h2 className="font-editorial font-extrabold text-3xl sm:text-4xl lg:text-[44px] leading-[1.1] text-[#2e0a24]">
            {t.why.title}
          </h2>
          <p className="text-sm sm:text-base text-[#5d4c5b] leading-relaxed">{t.why.subtitle}</p>
        </motion.div>

        {/* 4 Editorial Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.why.features.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx] || ShieldCheck;
            return (
              <motion.div
                key={feat.title}
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="editorial-card group rounded-[22px] p-6 space-y-4"
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${FEATURE_TINTS[idx]}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-editorial font-bold text-lg text-[#2e0a24]">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-[#614f5f] leading-relaxed">{feat.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Signature Plum Metrics Band */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          className="plum-hero-card rounded-[26px] p-7 sm:p-10 text-white grid grid-cols-2 lg:grid-cols-4 gap-6 relative overflow-hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 600 140"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
            fill="none"
          >
            <circle cx="520" cy="140" r="140" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
            <circle cx="520" cy="140" r="200" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
            <circle cx="80" cy="30" r="3.5" fill="#f06343" />
          </svg>
          {CONFIG.stats.map((st) => (
            <div key={st.id} className="relative z-10 text-center space-y-1">
              <p className="font-sans font-extrabold text-3xl sm:text-5xl text-white">
                <CountUpValue
                  target={st.value}
                  suffix={st.suffix}
                  shouldAnimate={inView}
                  reducedMotion={reducedMotion}
                />
              </p>
              <p className="text-xs sm:text-sm text-white/75 font-medium">
                {statLabels[st.labelKey]}
              </p>
            </div>
          ))}
        </motion.div>

        {/* Editorial Quote Card */}
        <div className="bg-white border border-[#e3dae4] rounded-[24px] p-6 sm:p-9 shadow-[0_6px_24px_-12px_rgba(46,10,36,0.08)] space-y-5 relative overflow-hidden">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-6 right-6 w-6 h-[2px] bg-[#ee6244] -rotate-45 rounded-full"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
            <div className="inline-flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#f8e4e6] text-[#7a1f3d] flex items-center justify-center">
                <Quote className="w-4 h-4" />
              </span>
              <h3 className="font-editorial font-bold text-lg text-[#2e0a24]">
                {t.why.testimonialsTitle}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous testimonial"
                onClick={() =>
                  setQuoteIdx((i) => (i - 1 + CONFIG.testimonials.length) % CONFIG.testimonials.length)
                }
                className="w-9 h-9 rounded-full bg-[#f8f4f9] hover:bg-[#3d0e31] border border-[#e3dae4] hover:border-[#3d0e31] text-[#2e0a24] hover:text-white flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next testimonial"
                onClick={() => setQuoteIdx((i) => (i + 1) % CONFIG.testimonials.length)}
                className="w-9 h-9 rounded-full bg-[#f8f4f9] hover:bg-[#3d0e31] border border-[#e3dae4] hover:border-[#3d0e31] text-[#2e0a24] hover:text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={quoteIdx}
              initial={reducedMotion ? false : { opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reducedMotion ? false : { opacity: 0, x: -14 }}
              transition={{ duration: 0.25 }}
              className="space-y-2"
            >
              <p className="font-editorial italic text-lg sm:text-xl text-[#2e0a24] leading-relaxed">
                &ldquo;{quoteText}&rdquo;
              </p>
              <p className="text-xs font-bold text-[#ee6244]">
                {activeTestimonial.name} • {activeTestimonial.town}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Multi-layered wave divider cutting into Download & Footer (#efeaf0) */}
      <WaveDivider to="blush" variant="forward" className="mt-14 sm:mt-20" />
    </section>
  );
}
