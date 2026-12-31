import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  CreditCard,
  IndianRupee,
  ShieldCheck,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useMyCityStore } from '../../data/store';
import { CONFIG } from '../../data/config';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { WaveDivider } from './WaveDivider';

const NODE_ICONS = [FileText, CreditCard, IndianRupee, ShieldCheck, UserCheck];
const NODE_TINTS = [
  'bg-[#f8e4e6] text-[#7a1f3d]',
  'bg-[#faeadd] text-[#8c471b]',
  'bg-[#ece6f5] text-[#4c2d73]',
  'bg-[#e3efe0] text-[#245320]',
  'bg-white/15 text-white',
];

export function ProvidersSection({ onScrollTo }) {
  const { t, tr } = useLanguage();
  const { db } = useMyCityStore();
  const reducedMotion = usePrefersReducedMotion();

  const allChips = useMemo(() => {
    const adminChips = db.categories
      .filter((c) => c.status === 'published' && c.type !== 'job_ad')
      .map((c) => ({ key: c.id, en: c.nameEn, mr: c.nameMr, hi: c.nameHi }));
    return [
      ...adminChips,
      ...CONFIG.professionMarqueeRow1.filter(
        (chip) => !adminChips.some((a) => a.en.toLowerCase() === chip.en.toLowerCase())
      ),
      ...CONFIG.professionMarqueeRow2.filter(
        (chip) => !adminChips.some((a) => a.en.toLowerCase() === chip.en.toLowerCase())
      ),
    ];
  }, [db.categories]);

  return (
    <section id="providers" className="relative pt-16 sm:pt-20 pb-0 bg-[#f7f4f7] overflow-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 space-y-12">
        {/* Header */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6"
        >
          <div className="max-w-2xl space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#245320] px-2.5 py-0.5 rounded-full bg-[#e3efe0] border border-[#c4dfc0]">
                {t.providers.eyebrow}
              </span>
              <span aria-hidden="true" className="h-px w-16 bg-[#d6cad9]" />
            </div>
            <h2 className="font-editorial font-extrabold text-3xl sm:text-4xl lg:text-[44px] leading-[1.1] text-[#2e0a24]">
              {t.providers.title}
            </h2>
            <p className="text-sm sm:text-base text-[#5d4c5b] leading-relaxed">
              {t.providers.subtitle}
            </p>
          </div>

          <a
            href="/join-service"
            className="btn-shimmer self-start lg:self-auto inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#3d0e31] hover:bg-[#521642] text-white font-bold text-sm shadow-[0_8px_20px_-6px_rgba(61,14,49,0.5)] hover:-translate-y-0.5 transition-all group shrink-0"
          >
            <span>{t.providers.cta}</span>
            <ArrowRight className="w-4 h-4 text-[#f06343] transition-transform group-hover:translate-x-1" />
          </a>
        </motion.div>

        {/* 5-Step Editorial Onboarding Flow (clean cards with subtle directional connectors) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 xl:gap-5 items-stretch">
          {t.providers.nodes.map((node, idx) => {
            const Icon = NODE_ICONS[idx] || FileText;
            const isFinal = idx === 4;
            return (
              <motion.div
                key={node.title}
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="relative flex flex-col"
              >
                <div
                  className={`group flex-1 rounded-[24px] p-5 xl:p-6 flex flex-col justify-between gap-6 transition-all duration-300 ${
                    isFinal
                      ? 'plum-hero-card text-white border border-white/15 shadow-[0_18px_38px_-14px_rgba(46,10,36,0.48)] hover:-translate-y-1.5'
                      : 'bg-white border border-[#e3dae4] text-[#2e0a24] shadow-[0_8px_28px_-14px_rgba(46,10,36,0.12)] hover:border-[#ee6244]/45 hover:shadow-[0_16px_34px_-14px_rgba(46,10,36,0.18)] hover:-translate-y-1.5'
                  }`}
                >
                  {/* Top Row: Icon + Step Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${NODE_TINTS[idx]}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    {isFinal ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/35 text-emerald-200 text-[10.5px] font-bold tracking-wide">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                        {t.providers.nodeActiveBadge}
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-[#f8f4f9] border border-[#e3dae4] text-[11px] font-extrabold tracking-wider text-[#5d4c5b] tabular-nums">
                        STEP 0{idx + 1}
                      </span>
                    )}
                  </div>

                  {/* Bottom Copy */}
                  <div className="space-y-1.5">
                    <h3
                      className={`font-editorial font-extrabold text-lg leading-snug ${
                        isFinal ? 'text-white' : 'text-[#2e0a24]'
                      }`}
                    >
                      {node.title}
                    </h3>
                    <p
                      className={`text-xs sm:text-[13px] leading-relaxed ${
                        isFinal ? 'text-white/80' : 'text-[#614f5f]'
                      }`}
                    >
                      {node.desc}
                    </p>
                  </div>

                  {/* Subtle bottom accent strip */}
                  <div
                    aria-hidden="true"
                    className={`h-1 w-10 rounded-full transition-all duration-300 group-hover:w-16 ${
                      isFinal ? 'bg-[#ee6244]' : 'bg-[#efeaf0] group-hover:bg-[#ee6244]'
                    }`}
                  />
                </div>

                {/* Clean directional arrow sitting between cards on desktop */}
                {!isFinal && (
                  <span
                    aria-hidden="true"
                    className="hidden lg:flex absolute -right-[14px] xl:-right-[16px] top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-white border border-[#e3dae4] shadow-sm items-center justify-center text-[#ee6244]"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Clean Directory Chip Card */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="bg-white border border-[#e3dae4] rounded-[24px] p-6 sm:p-8 shadow-[0_6px_24px_-12px_rgba(46,10,36,0.08)] space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee7ef] pb-4">
            <h3 className="font-editorial font-bold text-xl text-[#2e0a24]">
              {t.providers.marqueeTitle}
            </h3>
            <button
              type="button"
              onClick={() => onScrollTo?.('download')}
              className="text-xs font-bold text-[#ee6244] hover:text-[#c94227] inline-flex items-center gap-1 transition-colors"
            >
              <span>Explore All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {allChips.map((chip, idx) => (
              <motion.span
                key={`${chip.key || chip.en}-${idx}`}
                whileHover={reducedMotion ? undefined : { y: -3, scale: 1.03 }}
                className="cursor-default px-4 py-2 rounded-full bg-[#f8f4f9] hover:bg-[#3d0e31] border border-[#e3dae4] hover:border-[#3d0e31] text-[#2e0a24] hover:text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                {tr(chip.en, chip.mr, chip.hi)}
              </motion.span>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Multi-layered wave divider cutting into Jobs (#efeaf0) */}
      <WaveDivider to="blush" variant="forward" className="mt-14 sm:mt-20" />
    </section>
  );
}
