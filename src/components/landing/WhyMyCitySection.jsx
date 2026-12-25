import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, PhoneCall, MapPin, Briefcase, ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { CONFIG } from '../../data/config';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

const FEATURE_ICONS = [ShieldCheck, PhoneCall, MapPin, Briefcase];

function CountUpValue({ target, suffix, shouldAnimate, reducedMotion }) {
  const [val, setVal] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (reducedMotion) {
      setVal(target);
      return;
    }
    if (!shouldAnimate) return;

    let startTs = null;
    const duration = 750;
    let rafId;

    const step = (ts) => {
      if (!startTs) startTs = ts;
      const progress = Math.min(1, (ts - startTs) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, shouldAnimate, reducedMotion]);

  return (
    <span>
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
  const [quoteDir, setQuoteDir] = useState(1);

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
      { threshold: 0.25 }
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

  return (
    <section
      id="why-my-city"
      ref={sectionRef}
      className="relative min-h-screen py-20 sm:py-24 flex items-center bg-[#FAF7FF] bg-grain"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full space-y-12">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#E11D84]/15 text-[#BE185D] text-xs font-semibold uppercase tracking-wider">
            {t.why.eyebrow}
          </span>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl text-[#1B0642]">
            {t.why.title}
          </h2>
          <p className="text-sm sm:text-base text-[#1B0642]/75">{t.why.subtitle}</p>
        </div>

        {/* 4 Feature Cards with hover tilt */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.why.features.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx];
            return (
              <motion.div
                key={feat.title}
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className="why-feature-card group rounded-[20px] bg-white border border-[#1B0642]/10 hover:border-[#E11D84]/45 p-6 shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${
                    idx % 2 === 0 ? 'bg-[#10B981]/15 text-[#059669]' : 'bg-[#E11D84]/20 text-[#BE185D]'
                  }`}
                >
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="font-heading font-semibold text-lg text-[#1B0642]">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-[#1B0642]/75 mt-2 leading-relaxed">{feat.desc}</p>
              </motion.div>
            );
          })}
        </div>

        {/* Animated Counters Band */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 p-6 sm:p-8 rounded-[20px] bg-[#1B0642] text-[#FAF7FF] shadow-card">
          {CONFIG.stats.map((st) => (
            <div key={st.id} className="text-center space-y-1">
              <p className="font-heading font-extrabold text-3xl sm:text-4xl text-[#E11D84]">
                <CountUpValue
                  target={st.value}
                  suffix={st.suffix}
                  shouldAnimate={inView}
                  reducedMotion={reducedMotion}
                />
              </p>
              <p className="text-xs sm:text-sm text-[#FAF7FF]/80 font-medium">{statLabels[st.labelKey]}</p>
            </div>
          ))}
        </div>

        {/* Placeholder Testimonials Carousel */}
        <div className="rounded-[20px] bg-white border border-[#1B0642]/10 p-6 sm:p-8 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <Quote className="w-5 h-5 text-[#E11D84]" aria-hidden="true" />
              <h3 className="font-heading font-semibold text-base sm:text-lg text-[#1B0642]">
                {t.why.testimonialsTitle}
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#1B0642]/5 text-[#1B0642]/65 text-[11px] font-semibold">
              {t.why.placeholderBadge}
            </span>
          </div>

          <div className="min-h-[110px] flex flex-col justify-between gap-4 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={quoteIdx}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: quoteDir * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: quoteDir * -24 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                <p className="text-sm sm:text-lg text-[#1B0642]/85 leading-relaxed italic">
                  “{lang === 'mr' ? activeTestimonial.quoteMr : lang === 'hi' ? activeTestimonial.quoteHi : activeTestimonial.quoteEn}”
                </p>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#1B0642]/10">
                  <div>
                    <p className="font-heading font-bold text-sm text-[#1B0642]">
                      {lang === 'mr' ? activeTestimonial.nameMr : lang === 'hi' ? activeTestimonial.nameHi : activeTestimonial.nameEn}
                    </p>
                    <p className="text-xs text-[#1B0642]/65">
                      {lang === 'mr' ? activeTestimonial.roleMr : lang === 'hi' ? activeTestimonial.roleHi : activeTestimonial.roleEn}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Pagination dots */}
                    <div className="hidden sm:flex items-center gap-1.5 mr-1">
                      {CONFIG.testimonials.map((item, idx) => (
                        <button
                          key={item.nameEn}
                          type="button"
                          onClick={() => {
                            setQuoteDir(idx >= quoteIdx ? 1 : -1);
                            setQuoteIdx(idx);
                          }}
                          aria-label={`View testimonial ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            idx === quoteIdx
                              ? 'w-5 bg-[#E11D84]'
                              : 'w-1.5 bg-[#1B0642]/20 hover:bg-[#1B0642]/40'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setQuoteDir(-1);
                          setQuoteIdx((i) => (i - 1 + CONFIG.testimonials.length) % CONFIG.testimonials.length);
                        }}
                        aria-label={t.why.prevTestimonial}
                        className="p-2 rounded-full border border-[#1B0642]/15 hover:bg-[#1B0642]/5 hover:border-[#E11D84]/50 transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuoteDir(1);
                          setQuoteIdx((i) => (i + 1) % CONFIG.testimonials.length);
                        }}
                        aria-label={t.why.nextTestimonial}
                        className="p-2 rounded-full border border-[#1B0642]/15 hover:bg-[#1B0642]/5 hover:border-[#E11D84]/50 transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
