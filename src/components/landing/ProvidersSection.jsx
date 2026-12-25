import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FileText, CreditCard, IndianRupee, ShieldCheck, UserCheck, ArrowRight, Pause, Play } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';
import { useMyCityStore } from '../../data/store';
import { CONFIG } from '../../data/config';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { MagneticButton } from '../common/MagneticButton';

gsap.registerPlugin(ScrollTrigger);

const NODE_ICONS = [FileText, CreditCard, IndianRupee, ShieldCheck, UserCheck];

export function ProvidersSection({ onScrollTo }) {
  const { t, tr } = useLanguage();
  const { db } = useMyCityStore();
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const lineRef = useRef(null);
  const [marqueePaused, setMarqueePaused] = useState(false);

  // Merge static marquee chips with any new categories added via Admin Panel
  const adminChips = db.categories
    .filter((c) => c.status === 'published' && c.type !== 'job_ad')
    .map((c) => ({ key: c.id, en: c.nameEn, mr: c.nameMr, hi: c.nameHi }));

  const row1Base = [
    ...adminChips,
    ...CONFIG.professionMarqueeRow1.filter(
      (chip) => !adminChips.some((a) => a.en.toLowerCase() === chip.en.toLowerCase())
    ),
  ];
  const row2Base = CONFIG.professionMarqueeRow2;

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      if (lineRef.current) {
        gsap.fromTo(
          lineRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.4,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 85%',
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="providers"
      ref={sectionRef}
      className="relative min-h-screen py-20 sm:py-24 flex flex-col justify-center bg-[#FAF7FF] overflow-hidden bg-grain"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full space-y-12">
        {/* Header */}
        <div className="max-w-2xl space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#10B981]/15 text-[#059669] text-xs font-semibold uppercase tracking-wider">
            {t.providers.eyebrow}
          </span>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl text-[#1B0642] leading-tight">
            {t.providers.title}
          </h2>
          <p className="text-sm sm:text-base text-[#1B0642]/75 leading-relaxed">
            {t.providers.subtitle}
          </p>
        </div>

        {/* 5-Node Horizontal Timeline (responsive grid on mobile) */}
        <div className="relative pt-2">
          {/* Animated horizontal connector on desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-11 left-[8%] right-[8%] h-[3px] bg-[#1B0642]/10 rounded-full overflow-hidden"
          >
            <div ref={lineRef} className="w-full h-full bg-gradient-to-r from-[#1B0642] via-[#E11D84] to-[#10B981] origin-left" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
            {t.providers.nodes.map((node, idx) => {
              const Icon = NODE_ICONS[idx];
              const isFinal = idx === 4;
              return (
                <motion.div
                  key={node.title}
                  initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                  className={`provider-node-card group relative rounded-[20px] p-5 border transition-all duration-300 hover:-translate-y-1 hover:shadow-card ${
                    isFinal
                      ? 'bg-[#1B0642] text-[#FAF7FF] border-[#1B0642]'
                      : 'bg-white text-[#1B0642] border-[#1B0642]/10 hover:border-[#E11D84]/40 shadow-soft'
                  }`}
                >
                  {/* Animated Icon Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <motion.div
                      whileHover={reducedMotion ? undefined : { scale: 1.08, rotate: idx === 2 ? 18 : 0 }}
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center relative overflow-hidden ${
                        isFinal
                          ? 'bg-[#10B981] text-[#1B0642]'
                          : idx === 2
                          ? 'bg-[#E11D84]/20 text-[#BE185D]'
                          : idx === 3
                          ? 'bg-[#10B981]/15 text-[#059669]'
                          : 'bg-[#1B0642]/10 text-[#1B0642]'
                      }`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                      {/* Subtle ID scanner sweep for step 2 */}
                      {idx === 1 && !reducedMotion && (
                        <motion.span
                          aria-hidden="true"
                          animate={{ y: [-18, 18, -18] }}
                          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                          className="absolute inset-x-0 h-[2px] bg-[#E11D84]"
                        />
                      )}
                    </motion.div>

                    {isFinal ? (
                      <span className="px-2.5 py-1 rounded-full bg-[#10B981]/20 text-[#10B981] text-[11px] font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                        {t.providers.nodeActiveBadge}
                      </span>
                    ) : (
                      <span className="font-heading font-bold text-xs text-[#1B0642]/35">
                        0{idx + 1}
                      </span>
                    )}
                  </div>

                  <h3 className="font-heading font-semibold text-base">{node.title}</h3>
                  <p className={`text-xs mt-1.5 leading-relaxed ${isFinal ? 'text-[#FAF7FF]/80' : 'text-[#1B0642]/70'}`}>
                    {node.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Centered category showcase keeps every profession readable. */}
        <div className="profession-showcase" data-paused={marqueePaused} data-testid="profession-showcase">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 mb-6">
            <h3 className="font-heading font-bold text-lg sm:text-xl text-[#1B0642]">
              {t.providers.popularProfessions}
            </h3>
            <button
              type="button"
              onClick={() => setMarqueePaused((p) => !p)}
              aria-label={marqueePaused ? t.providers.playCategories : t.providers.pauseCategories}
              aria-pressed={marqueePaused}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#1B0642]/15 text-[11px] font-semibold text-[#1B0642]/75 hover:text-[#1B0642] hover:border-[#E11D84]/50 transition-colors shadow-sm"
            >
              {marqueePaused ? (
                <>
                  <Play className="w-3 h-3 text-[#10B981]" aria-hidden="true" />
                  <span>{t.providers.playShort}</span>
                </>
              ) : (
                <>
                  <Pause className="w-3 h-3 text-[#E11D84]" aria-hidden="true" />
                  <span>{t.providers.pauseShort}</span>
                </>
              )}
            </button>
          </div>

          <div className="relative z-10 space-y-3">
            <div
              className="profession-chip-row flex flex-wrap justify-center gap-2.5 sm:gap-3"
            >
              {row1Base.map((chip, i) => (
                <span
                  key={`r1-${chip.key}-${i}`}
                  style={{ animationDelay: `${i * -0.38}s` }}
                  className="profession-chip px-4 py-2 rounded-full bg-white border border-[#1B0642]/15 hover:border-[#E11D84] text-xs sm:text-sm font-semibold text-[#1B0642] shadow-sm transition-colors whitespace-nowrap"
                >
                  {tr(chip.en, chip.mr, chip.hi)}
                </span>
              ))}
            </div>

            <div
              className="profession-chip-row flex flex-wrap justify-center gap-2.5 sm:gap-3"
            >
              {row2Base.map((chip, i) => (
                <span
                  key={`r2-${chip.key}-${i}`}
                  style={{ animationDelay: `${(i + 2) * -0.38}s` }}
                  className="profession-chip px-4 py-2 rounded-full bg-[#1B0642] hover:bg-[#4C1D95] text-[#FAF7FF] text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap"
                >
                  {tr(chip.en, chip.mr, chip.hi)}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Category Note + Join Professional CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-6 rounded-[20px] bg-white border border-[#1B0642]/10 shadow-soft">
          <p className="text-sm sm:text-base font-medium text-[#1B0642]/85 text-center sm:text-left">
            {t.providers.marqueeNote}
          </p>
          <MagneticButton
            type="button"
            onClick={() => onScrollTo('download')}
            className="btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#E11D84] hover:bg-[#BE185D] text-[#1B0642] font-bold text-sm shadow-sm transition-colors whitespace-nowrap"
          >
            <span>{t.providers.cta}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
