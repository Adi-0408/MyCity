import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import {
  Search,
  ShieldCheck,
  PhoneCall,
  CheckCircle2,
  MapPin,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { WaveDivider } from './WaveDivider';

const STEP_ICONS = [Search, ShieldCheck, PhoneCall];
const STEP_TINTS = [
  'bg-[#f8e4e6] text-[#7a1f3d]',
  'bg-[#faeadd] text-[#8c471b]',
  'bg-[#ece6f5] text-[#4c2d73]',
];

export function HowItWorksSection() {
  const { t } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const [activeStep, setActiveStep] = useState(0);
  const [callSeconds, setCallSeconds] = useState(124);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.85', 'center 0.45'],
  });
  const pathLength = useTransform(scrollYProgress, [0, 1], [0.15, 1]);

  useEffect(() => {
    if (reducedMotion) return;
    const id = setInterval(() => setActiveStep((prev) => (prev + 1) % 3), 5000);
    return () => clearInterval(id);
  }, [reducedMotion]);

  useEffect(() => {
    if (activeStep !== 2 || reducedMotion) return;
    const id = setInterval(() => setCallSeconds((s) => (s > 180 ? 124 : s + 1)), 1000);
    return () => clearInterval(id);
  }, [activeStep, reducedMotion]);

  const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
  const secs = String(callSeconds % 60).padStart(2, '0');
  const currentStep = t.howItWorks.steps[activeStep] || t.howItWorks.steps[0];
  const ActiveIcon = STEP_ICONS[activeStep] || Search;

  return (
    <section id="how-it-works" ref={sectionRef} className="relative pt-16 sm:pt-20 pb-0 bg-[#efeaf0] overflow-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 space-y-12">
        {/* Editorial Section Header */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#dfd5e1] pb-8"
        >
          <div className="max-w-2xl space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#ee6244]">
                {t.howItWorks.eyebrow}
              </span>
              <span aria-hidden="true" className="h-px w-16 bg-[#d6cad9]" />
            </div>
            <h2 className="font-editorial font-extrabold text-3xl sm:text-4xl lg:text-[44px] leading-[1.1] text-[#2e0a24]">
              {t.howItWorks.title}
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#5d4c5b] max-w-md leading-relaxed">
            {t.howItWorks.subtitle}
          </p>
        </motion.div>

        {/* Scroll-Drawn Horizontal Timeline Strip (Desktop/Tablet) */}
        <div className="hidden md:block relative py-2 px-6 lg:px-14">
          <svg
            aria-hidden="true"
            viewBox="0 0 900 56"
            className="w-full h-14 overflow-visible pointer-events-none"
            fill="none"
            preserveAspectRatio="none"
          >
            {/* Track path */}
            <path
              d="M 40 28 C 200 4, 300 52, 450 28 C 600 4, 700 52, 860 28"
              stroke="#dfd5e1"
              strokeWidth="2.5"
              strokeDasharray="6 8"
              strokeLinecap="round"
            />
            {/* Animated scroll-drawn coral dotted connector */}
            <motion.path
              d="M 40 28 C 200 4, 300 52, 450 28 C 600 4, 700 52, 860 28"
              stroke="#ee6244"
              strokeWidth="3"
              strokeDasharray="7 8"
              strokeLinecap="round"
              style={reducedMotion ? undefined : { pathLength }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-between px-4 lg:px-12">
            {t.howItWorks.steps.map((step, idx) => {
              const isActive = activeStep === idx;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[#3d0e31] border-[#3d0e31] text-white shadow-[0_8px_20px_-6px_rgba(61,14,49,0.5)] scale-105'
                      : 'bg-white border-[#dfd5e1] text-[#5d4c5b] hover:border-[#ee6244]/50 hover:text-[#2e0a24]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center tabular-nums ${
                      isActive ? 'bg-[#ee6244] text-white' : 'bg-[#f8f4f9] text-[#3d0e31]'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span className="whitespace-nowrap">{step.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 3-Step Bento */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Stacked selectable editorial steps */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            {t.howItWorks.steps.map((step, idx) => {
              const Icon = STEP_ICONS[idx] || Search;
              const isActive = activeStep === idx;
              return (
                <motion.button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  whileHover={reducedMotion ? undefined : { x: 4 }}
                  className={`relative text-left p-5 rounded-[20px] border transition-all duration-200 overflow-hidden ${
                    isActive
                      ? 'plum-hero-card border-transparent text-white'
                      : 'bg-white border-[#e3dae4] text-[#2e0a24] hover:border-[#cdb9cf]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 inset-y-0 w-[4px] bg-[#ee6244]"
                    />
                  )}
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-white/15 text-white' : STEP_TINTS[idx]
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`font-editorial font-bold text-lg ${
                            isActive ? 'text-white' : 'text-[#2e0a24]'
                          }`}
                        >
                          {step.title}
                        </h3>
                        <span
                          className={`text-xs font-extrabold tabular-nums ${
                            isActive ? 'text-[#f06343]' : 'text-[#9d8c9b]'
                          }`}
                        >
                          {step.num}
                        </span>
                      </div>
                      <p
                        className={`text-xs sm:text-sm mt-1 leading-relaxed ${
                          isActive ? 'text-white/80' : 'text-[#614f5f]'
                        }`}
                      >
                        {step.desc}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Right: Live Editorial Preview Card */}
          <div className="lg:col-span-7 bg-white border border-[#e3dae4] rounded-[24px] p-6 sm:p-8 shadow-[0_14px_38px_-18px_rgba(46,10,36,0.12)] flex flex-col justify-between relative overflow-hidden">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-6 right-6 w-6 h-[2px] bg-[#ee6244] -rotate-45 rounded-full"
            />
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? false : { opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                className="space-y-6 my-auto"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#3d0e31] text-white flex items-center justify-center">
                    <ActiveIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ee6244]">
                      Step {currentStep.num}
                    </p>
                    <h3 className="font-editorial font-bold text-2xl text-[#2e0a24]">
                      {currentStep.title}
                    </h3>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#5a4858] leading-relaxed">
                  {currentStep.desc}
                </p>

                {activeStep === 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    {['Electrician', 'Plumber', 'Car Rental', 'Painter'].map((name) => (
                      <motion.div
                        key={name}
                        whileHover={reducedMotion ? undefined : { y: -3 }}
                        className="p-4 rounded-2xl bg-[#f9f6fa] border border-[#e3dae4] flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-sm text-[#2e0a24]">{name}</span>
                        <span className="w-7 h-7 rounded-full bg-white border border-[#e3dae4] text-[#3d0e31] flex items-center justify-center">
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}

                {activeStep === 1 && (
                  <div className="p-5 rounded-2xl bg-[#f9f6fa] border border-[#e3dae4] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-bold text-sm text-[#2e0a24]">
                        <CheckCircle2 className="w-4 h-4 text-[#2f7d24]" />
                        Verified Local Profile
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#e3efe0] border border-[#c4dfc0] text-[#245320] text-[10.5px] font-bold">
                        ● Live • Inspected
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#ebe3ed] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: '92%' }}
                        transition={{ duration: 0.65, ease: 'easeOut' }}
                        className="h-full rounded-full bg-[#ee6244]"
                      />
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="p-5 rounded-2xl bg-[#3d0e31] text-white flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-full bg-[#ee6244] text-white flex items-center justify-center">
                        <PhoneCall className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-editorial font-bold text-lg">Direct Connected Call</p>
                        <p className="text-xs text-white/75 tabular-nums">Live • {mins}:{secs}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 h-7">
                      {[0, 0.14, 0.28, 0.1, 0.22].map((delay, i) => (
                        <span
                          key={i}
                          className="w-1.5 h-6 rounded-full bg-[#f06343] animate-wave-bar"
                          style={{ animationDelay: `${delay}s` }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[#eee7ef]">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f8f4f9] border border-[#e3dae4] text-xs font-medium text-[#4c3a49]">
                    <MapPin className="w-3.5 h-3.5 text-[#ee6244]" />
                    {t.hero.badge}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f8f4f9] border border-[#e3dae4] text-xs font-medium text-[#4c3a49]">
                    <Clock className="w-3.5 h-3.5 text-[#3d0e31]" />
                    Instant direct connect
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Multi-layered reverse wave divider cutting into Providers (#f7f4f7) */}
      <WaveDivider to="cream" variant="reverse" className="mt-14 sm:mt-20" />
    </section>
  );
}
