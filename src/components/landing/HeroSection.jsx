import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  Wrench,
  Paintbrush,
  Zap,
  Car,
  Briefcase,
  Truck,
  Menu,
  User,
  MapPin,
  ArrowRight,
  Download,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useMyCityStore } from '../../data/store';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { CategoryIcon } from '../common/CategoryIcon';
import { MagneticButton } from '../common/MagneticButton';

gsap.registerPlugin(ScrollTrigger);

export function HeroSection({ onScrollTo }) {
  const { t, tr } = useLanguage();
  const { db } = useMyCityStore();
  const reducedMotion = usePrefersReducedMotion();

  const sectionRef = useRef(null);
  const textColRef = useRef(null);
  const phoneColRef = useRef(null);

  // Subtle 3D perspective tilt for desktop phone mockup
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { stiffness: 260, damping: 24, mass: 0.5 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [7, -7]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), springConfig);

  const handlePhonePointerMove = (e) => {
    if (reducedMotion || window.matchMedia('(pointer: coarse)').matches) return;
    const rect = phoneColRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePhonePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Sync grid categories with published Admin Panel categories (up to 6)
  const publishedCats = db.categories.filter((c) => c.status === 'published').slice(0, 6);

  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      // Snappy load choreography completes under 0.6s
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.from('.hero-stagger', {
        y: 18,
        opacity: 0,
        duration: 0.38,
        stagger: 0.04,
        clearProps: 'transform,opacity',
      });

      tl.from(
        '.hero-phone-card',
        {
          y: 20,
          scale: 0.96,
          opacity: 0,
          duration: 0.42,
          clearProps: 'transform,opacity',
        },
        0.06
      );

      // Category icons snap cleanly into grid
      tl.from(
        '.hero-cat-tile',
        {
          x: (i) => (i % 2 === 0 ? -18 : 18),
          y: (i) => (i < 3 ? -14 : 14),
          scale: 0.85,
          opacity: 0,
          duration: 0.34,
          stagger: 0.03,
          clearProps: 'transform,opacity',
        },
        0.12
      );

      // Gentle ambient drift for floating tool icons
      gsap.utils.toArray('.hero-float-icon').forEach((el, idx) => {
        gsap.to(el, {
          y: idx % 2 === 0 ? -12 : 12,
          x: idx % 3 === 0 ? 7 : -7,
          rotation: idx % 2 === 0 ? 5 : -5,
          duration: 3 + idx * 0.45,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      // Scroll-linked transition on tablet/desktop (disabled on small screens for crisp mobile scroll)
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        gsap.to(textColRef.current, {
          x: -40,
          opacity: 0.45,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5,
          },
        });
        gsap.to(phoneColRef.current, {
          x: 20,
          scale: 0.94,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="hero-section relative min-h-screen pt-24 pb-16 sm:pt-28 lg:pt-32 flex items-center overflow-hidden bg-grain"
    >
      {/* Subtle ambient background blobs */}
      <div
        aria-hidden="true"
        className="absolute -top-28 -right-28 w-[440px] h-[440px] rounded-full bg-[#E11D84]/15 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-0 -left-24 w-[380px] h-[380px] rounded-full bg-[#1B0642]/10 blur-3xl pointer-events-none"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
        {/* Left Copy */}
        <div ref={textColRef} className="hero-copy lg:col-span-6 space-y-6 text-center lg:text-left">
          <div className="hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#1B0642]/15 shadow-sm text-xs sm:text-sm font-medium text-[#1B0642]">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
            </span>
            <MapPin className="w-3.5 h-3.5 text-[#E11D84] shrink-0" aria-hidden="true" />
            <span>{t.hero.badge}</span>
          </div>

          <h1 className="hero-stagger font-heading font-extrabold text-4xl sm:text-5xl lg:text-[3.8rem] leading-[1.12] tracking-tight text-[#1B0642]">
            {t.hero.headline}
          </h1>

          <p className="hero-stagger text-base sm:text-lg text-[#1B0642]/75 max-w-xl mx-auto lg:mx-0 leading-relaxed">
            {t.hero.subline}
          </p>

          <div className="hero-stagger flex flex-col sm:flex-row flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
            <a
              href="/app"
              className="btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#3d0e31] to-[#5d1d4a] hover:from-[#4e133e] hover:to-[#6d2357] text-[#FAF7FF] font-semibold text-sm sm:text-base shadow-card transition-colors group"
            >
              <span>{t.nav.openAppFull}</span>
              <ArrowRight className="w-4 h-4 text-[#f06343] transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </a>

            <MagneticButton
              type="button"
              onClick={() => onScrollTo('download')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#1B0642] hover:bg-[#4C1D95] text-[#FAF7FF] font-semibold text-sm sm:text-base shadow-card transition-colors"
            >
              <Download className="w-4 h-4 text-[#E11D84]" aria-hidden="true" />
              <span>{t.hero.ctaPrimary}</span>
            </MagneticButton>

            <MagneticButton
              type="button"
              onClick={() => onScrollTo('providers')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#E11D84] hover:bg-[#BE185D] text-[#1B0642] font-semibold text-sm sm:text-base shadow-soft transition-colors group"
            >
              <span>{t.hero.ctaSecondary}</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </MagneticButton>
          </div>

          <div className="hero-stagger flex items-center justify-center lg:justify-start gap-2 text-xs sm:text-sm text-[#1B0642]/70 pt-1">
            <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
            <span>{t.hero.trustNote}</span>
          </div>
        </div>

        {/* Right / Center CSS Phone Mockup + Floating Tools */}
        <div
          ref={phoneColRef}
          onPointerMove={handlePhonePointerMove}
          onPointerLeave={handlePhonePointerLeave}
          className="hero-phone-stage lg:col-span-6 relative flex items-center justify-center py-6"
          style={{ perspective: 1100 }}
        >
          {/* Architectural dot grid + soft saffron halo behind phone */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-4 rounded-[48px] bg-dot-grid opacity-60 pointer-events-none [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_75%)]"
          />
          <div
            aria-hidden="true"
            className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-[#E11D84]/20 via-[#10B981]/10 to-transparent blur-2xl pointer-events-none"
          />

          {/* Drifting floating tool icons at layered depths */}
          <div
            aria-hidden="true"
            className="hero-float-icon hidden sm:flex absolute -top-1 left-6 lg:left-4 w-12 h-12 rounded-2xl bg-white/95 backdrop-blur-sm shadow-card border border-[#1B0642]/10 items-center justify-center text-[#1B0642] z-10"
          >
            <Wrench className="w-5 h-5 text-[#E11D84]" />
          </div>
          <div
            aria-hidden="true"
            className="hero-float-icon hidden sm:flex absolute top-14 right-4 lg:right-2 w-11 h-11 rounded-2xl bg-[#1B0642] shadow-card items-center justify-center text-[#FAF7FF] z-10"
          >
            <Paintbrush className="w-5 h-5 text-[#10B981]" />
          </div>
          <div
            aria-hidden="true"
            className="hero-float-icon hidden sm:flex absolute bottom-24 left-2 lg:-left-2 w-11 h-11 rounded-2xl bg-[#FAF7FF]/95 backdrop-blur-sm shadow-card border border-[#E11D84]/35 items-center justify-center text-[#E11D84] z-10"
          >
            <Zap className="w-5 h-5" />
          </div>
          <div
            aria-hidden="true"
            className="hero-float-icon hidden sm:flex absolute bottom-12 right-6 lg:right-4 w-12 h-12 rounded-2xl bg-white/95 backdrop-blur-sm shadow-card border border-[#1B0642]/10 items-center justify-center text-[#1B0642] z-10"
          >
            <Car className="w-5 h-5 text-[#2563EB]" />
          </div>
          <div
            aria-hidden="true"
            className="hero-float-icon hidden md:flex absolute -bottom-2 left-1/4 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-sm shadow-card border border-[#10B981]/30 items-center gap-1.5 text-[#059669] text-[11px] font-bold z-10"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E11D84]" />
            <span>{t.hero.commissionBadge}</span>
          </div>

          {/* CSS Phone Frame matching Customer Sketch 5 Home Screen */}
          <motion.div
            style={reducedMotion ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
            className="hero-phone-card relative w-[290px] sm:w-[315px] rounded-[40px] bg-[#1B0642] p-3 shadow-[0_32px_75px_-18px_rgba(27,6,66,0.4)] border-[3px] border-[#4C1D95]"
          >
            {/* Speaker notch */}
            <div className="w-24 h-4 bg-[#1B0642] rounded-b-2xl mx-auto mb-1 flex items-center justify-center gap-1.5">
              <span className="w-8 h-1 rounded-full bg-white/20" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            </div>

            <div className="bg-[#FAF7FF] rounded-[28px] p-4 space-y-4 overflow-hidden">
              {/* App Header: Menu ≡, apnocity + City chip, Profile icon */}
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-[#1B0642]/5 flex items-center justify-center text-[#1B0642]">
                  <Menu className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="text-center">
                  <p className="font-heading font-bold text-sm text-[#1B0642] leading-tight">
                    {t.hero.phoneHeader}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#BE185D]">
                    <MapPin className="w-2.5 h-2.5" aria-hidden="true" />
                    {t.hero.phoneLocation}
                  </span>
                </div>
                <div className="w-8 h-8 rounded-full bg-[#E11D84]/20 border border-[#E11D84]/40 flex items-center justify-center text-[#1B0642]">
                  <User className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>

              {/* 6-Icon Dynamic Category Grid */}
              <div className="grid grid-cols-3 gap-2.5">
                {publishedCats.map((cat) => (
                  <motion.div
                    key={cat.id}
                    whileHover={reducedMotion ? undefined : { y: -3, scale: 1.04 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className="hero-cat-tile rounded-2xl bg-white border border-[#1B0642]/10 hover:border-[#E11D84]/50 p-2.5 flex flex-col items-center justify-center gap-1.5 shadow-sm transition-colors cursor-default"
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm overflow-hidden"
                      style={{ backgroundColor: cat.iconUrl ? 'transparent' : cat.color || '#1B0642' }}
                    >
                      <CategoryIcon
                        name={cat.icon}
                        iconUrl={cat.iconUrl}
                        className={cat.iconUrl ? 'w-full h-full object-cover' : 'w-4 h-4'}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-[#1B0642] text-center leading-tight line-clamp-1">
                      {tr(cat.nameEn, cat.nameMr, cat.nameHi)}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* Three home action buttons exactly as sketched */}
              <div className="space-y-2 pt-1">
                <div className="w-full py-2.5 px-3 rounded-xl bg-[#1B0642] text-[#FAF7FF] text-xs font-semibold flex items-center justify-between shadow-sm">
                  <span className="inline-flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-[#E11D84]" aria-hidden="true" />
                    {t.hero.phoneJobsBtn}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#10B981]/25 text-[#34D399] font-bold">
                    Live
                  </span>
                </div>
                <div className="w-full py-2.5 px-3 rounded-xl bg-[#E11D84] text-[#1B0642] text-xs font-bold flex items-center justify-between shadow-sm">
                  <span className="inline-flex items-center gap-2">
                    <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                    {t.hero.phoneJoinBtn}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <div className="w-full py-2 px-3 rounded-xl border border-[#1B0642]/15 bg-white text-[#1B0642] text-xs font-semibold text-center">
                  {t.hero.phoneAdBtn}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
