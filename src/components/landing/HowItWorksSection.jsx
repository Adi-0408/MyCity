import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Wrench,
  Zap,
  Paintbrush,
  Car,
  ShieldCheck,
  Phone,
  PhoneOff,
  Clock,
  MapPin,
  Briefcase,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

gsap.registerPlugin(ScrollTrigger);

export function HowItWorksSection() {
  const { t } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const pinRef = useRef(null);
  const [activeStep, setActiveStep] = useState(0); // 0, 1, 2
  const [callSeconds, setCallSeconds] = useState(126); // 2:06 matching "2.1 min" sketch

  // Live timer ticks on step 3
  useEffect(() => {
    if (activeStep !== 2 || reducedMotion) return;
    const timer = setInterval(() => {
      setCallSeconds((s) => (s > 180 ? 126 : s + 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeStep, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Desktop: well-paced pinned 3-step scrub (~70vh per step)
      mm.add('(min-width: 768px)', () => {
        ScrollTrigger.create({
          trigger: pinRef.current,
          start: 'top top',
          end: '+=210%',
          pin: true,
          anticipatePin: 1,
          scrub: 0.5,
          onUpdate: (self) => {
            const p = self.progress;
            const nextStep = p < 0.33 ? 0 : p < 0.67 ? 1 : 2;
            setActiveStep((prev) => (prev === nextStep ? prev : nextStep));
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
  const secs = String(callSeconds % 60).padStart(2, '0');

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative min-h-screen bg-[#1B0642] text-[#FAF7FF] overflow-hidden"
    >
      <div
        ref={pinRef}
        className="min-h-screen flex items-center py-16 md:py-20 max-w-7xl mx-auto px-4 sm:px-6"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Heading + 3 Connected Steps */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#E11D84]/15 text-[#E11D84] text-xs font-semibold uppercase tracking-wider">
                {t.howItWorks.eyebrow}
              </span>
              <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-5xl leading-tight">
                {t.howItWorks.title}
              </h2>
              <p className="text-sm sm:text-base text-[#FAF7FF]/75 max-w-lg">
                {t.howItWorks.subtitle}
              </p>
            </div>

            {/* Progress timeline + clickable steps */}
            <div className="relative pl-6 space-y-4">
              {/* Background vertical line */}
              <div
                aria-hidden="true"
                className="absolute left-[11px] top-4 bottom-4 w-[2px] bg-white/15 rounded-full"
              />
              {/* Filled progress line */}
              <div
                aria-hidden="true"
                className="absolute left-[11px] top-4 w-[2px] bg-[#E11D84] rounded-full transition-all duration-300"
                style={{
                  height: activeStep === 0 ? '18%' : activeStep === 1 ? '55%' : '88%',
                }}
              />

              {t.howItWorks.steps.map((step, idx) => {
                const isActive = activeStep === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`how-step-card relative w-full text-left p-4 sm:p-5 rounded-[20px] border transition-colors duration-200 ${
                      isActive
                        ? 'border-[#E11D84]/60 shadow-glow'
                        : 'bg-white/5 border-white/10 hover:bg-white/10 opacity-75'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="how-step-active-bg"
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 450, damping: 34 }
                        }
                        className="absolute inset-0 rounded-[20px] bg-white/15 -z-0 pointer-events-none"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[22px] top-6 w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                        idx <= activeStep
                          ? 'bg-[#E11D84] border-[#1B0642] scale-110'
                          : 'bg-[#1B0642] border-white/40'
                      }`}
                    />
                    <div className="relative z-10 flex items-start gap-3">
                      <span className="font-heading font-bold text-sm text-[#E11D84] pt-0.5">
                        {step.num}
                      </span>
                      <div>
                        <h3 className="font-heading font-semibold text-base sm:text-lg text-[#FAF7FF]">
                          {step.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#FAF7FF]/75 mt-1 leading-relaxed">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Interactive / Scroll-Driven Phone Mockup */}
          <div className="lg:col-span-6 relative flex justify-center">
            <div
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-[#E11D84]/15 blur-3xl pointer-events-none"
            />
            <div className="relative w-[295px] sm:w-[325px] rounded-[40px] bg-[#11032B] p-3 border-[3px] border-white/15 shadow-2xl">
              <div className="w-24 h-4 bg-[#11032B] rounded-b-2xl mx-auto mb-1 flex items-center justify-center gap-1.5">
                <span className="w-8 h-1 rounded-full bg-white/15" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#E11D84]" />
              </div>

              <div className="relative bg-[#FAF7FF] text-[#1B0642] rounded-[28px] p-4 min-h-[430px] flex flex-col justify-between overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  {/* Step 1 View: Home grid highlighting Plumbing */}
                  {activeStep === 0 && (
                    <motion.div
                      key="step-0"
                      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-[#1B0642]/10 pb-2.5">
                        <span className="font-heading font-bold text-sm">{t.hero.phoneHeader}</span>
                        <span className="text-xs font-semibold text-[#BE185D] flex items-center gap-1">
                          <MapPin className="w-3 h-3" aria-hidden="true" />
                          {t.hero.phoneLocation}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="relative rounded-2xl border-2 border-[#E11D84] bg-[#E11D84]/15 p-4 flex flex-col items-center gap-2 shadow-sm">
                          {!reducedMotion && (
                            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#E11D84] animate-ping opacity-75" />
                          )}
                          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#E11D84]" />
                          <div className="w-11 h-11 rounded-2xl bg-[#1B0642] text-[#FAF7FF] flex items-center justify-center">
                            <Wrench className="w-5 h-5 text-[#E11D84]" />
                          </div>
                          <span className="text-xs font-bold">{t.hero.cats.plumber}</span>
                        </div>

                        <div className="rounded-2xl border border-[#1B0642]/10 bg-white p-4 flex flex-col items-center gap-2">
                          <div className="w-11 h-11 rounded-2xl bg-[#E11D84]/15 text-[#BE185D] flex items-center justify-center">
                            <Zap className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-semibold">{t.hero.cats.electrician}</span>
                        </div>

                        <div className="rounded-2xl border border-[#1B0642]/10 bg-white p-4 flex flex-col items-center gap-2">
                          <div className="w-11 h-11 rounded-2xl bg-[#10B981]/15 text-[#059669] flex items-center justify-center">
                            <Paintbrush className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-semibold">{t.hero.cats.painter}</span>
                        </div>

                        <div className="rounded-2xl border border-[#1B0642]/10 bg-white p-4 flex flex-col items-center gap-2">
                          <div className="w-11 h-11 rounded-2xl bg-[#2563EB]/15 text-[#2563EB] flex items-center justify-center">
                            <Car className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-semibold">{t.hero.cats.driver}</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#1B0642]/5 flex items-center justify-between text-xs font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-[#1B0642]" />
                          {t.hero.phoneJobsBtn}
                        </span>
                        <span className="text-[#BE185D] font-bold">{t.howItWorks.tap1}</span>
                      </div>
                    </motion.div>
                  )}

                  {/* Step 2 View: Town tabs sliding in */}
                  {activeStep === 1 && (
                    <motion.div
                      key="step-1"
                      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading font-bold text-base flex items-center gap-2">
                          <Wrench className="w-4 h-4 text-[#E11D84]" />
                          {t.hero.cats.plumber}
                        </span>
                        <span className="text-[11px] font-semibold text-[#10B981]">{t.howItWorks.tap2}</span>
                      </div>

                      {/* Town tabs bar matching Customer Sketch */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {t.howItWorks.phoneTabs.map((tab, idx) => (
                          <span
                            key={tab}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                              idx === 0
                                ? 'bg-[#1B0642] text-[#FAF7FF] shadow-sm'
                                : 'bg-white border border-[#1B0642]/15 text-[#1B0642]/75'
                            }`}
                          >
                            {tab}
                          </span>
                        ))}
                      </div>

                      {/* Preview cards under selected town */}
                      <div className="space-y-2.5">
                        {[t.howItWorks.proName, 'Suresh Kumbhar', 'Mahesh Pawar'].map((name, i) => (
                          <motion.div
                            key={name}
                            initial={reducedMotion ? false : { opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.04, duration: 0.2 }}
                            className={`p-3 rounded-2xl border bg-white flex items-center justify-between ${
                              i === 0 ? 'border-[#10B981]/50 shadow-sm' : 'border-[#1B0642]/10 opacity-75'
                            }`}
                          >
                            <div>
                              <p className="font-semibold text-xs text-[#1B0642]">{name}</p>
                              <p className="text-[10px] text-[#10B981] font-medium flex items-center gap-1 mt-0.5">
                                <ShieldCheck className="w-3 h-3" /> {t.howItWorks.proBadge}
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-[#10B981]/15 text-[#059669] text-[10px] font-bold">
                              {t.howItWorks.callNow}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {/* Step 3 View: Verified pro card + Call screen with running timer */}
                  {activeStep === 2 && (
                    <motion.div
                      key="step-2"
                      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-3"
                    >
                      {/* Verified Provider Card */}
                      <div className="p-3.5 rounded-2xl bg-white border border-[#10B981]/40 shadow-sm space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-heading font-bold text-sm text-[#1B0642]">
                              {t.howItWorks.proName}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669] bg-[#10B981]/15 px-2 py-0.5 rounded-full mt-0.5">
                              <ShieldCheck className="w-3 h-3" />
                              {t.howItWorks.proBadge}
                            </span>
                          </div>
                          <span className="relative inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#10B981] text-white text-xs font-bold shadow">
                            <Phone className="w-3 h-3" />
                            {t.howItWorks.callNow}
                          </span>
                        </div>

                        <div className="text-[11px] text-[#1B0642]/75 space-y-1 pt-1 border-t border-[#1B0642]/10">
                          <p className="flex items-center gap-1.5">
                            <Clock className="w-3 h-3 text-[#E11D84]" />
                            {t.howItWorks.proExp} • {t.howItWorks.proHours}
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-[#1B0642]/60" />
                            {t.howItWorks.proAddress}
                          </p>
                        </div>
                      </div>

                      {/* Active Call Overlay matching Sketch 5 timer screen */}
                      <div className="rounded-2xl bg-[#1B0642] text-[#FAF7FF] p-4 text-center space-y-2.5 shadow-lg">
                        <div className="flex items-center justify-center gap-2">
                          <p className="text-[11px] uppercase tracking-wider text-[#10B981] font-semibold">
                            {t.howItWorks.callingLabel}
                          </p>
                          {/* Subtle audio waveform */}
                          <div className="flex items-center gap-0.5 h-3" aria-hidden="true">
                            {[0, 0.15, 0.3, 0.1].map((delay, i) => (
                              <span
                                key={i}
                                className="w-0.5 h-full rounded-full bg-[#10B981] animate-wave-bar"
                                style={{ animationDelay: `${delay}s` }}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="font-heading font-bold text-base tracking-wide">+91 98220 11223</p>
                        <p className="font-mono text-2xl font-bold text-[#E11D84]" aria-live="off">
                          {mins}:{secs}
                        </p>
                        <div className="flex items-center justify-center gap-4 pt-1">
                          <span className="w-9 h-9 rounded-full bg-rose-500 flex items-center justify-center shadow">
                            <PhoneOff className="w-4 h-4 text-white" />
                          </span>
                          <span className="w-9 h-9 rounded-full bg-[#10B981] flex items-center justify-center shadow">
                            <Phone className="w-4 h-4 text-white" />
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Bottom pill indicator inside phone */}
                <div className="pt-3 flex items-center justify-center gap-1.5">
                  {[0, 1, 2].map((dot) => (
                    <button
                      key={dot}
                      type="button"
                      onClick={() => setActiveStep(dot)}
                      aria-label={`Preview step ${dot + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        activeStep === dot ? 'w-6 bg-[#1B0642]' : 'w-2 bg-[#1B0642]/20 hover:bg-[#1B0642]/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
