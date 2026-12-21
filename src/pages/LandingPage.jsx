import { useCallback, useEffect, useLayoutEffect, useMemo } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from '../components/landing/Navbar';
import { ScrollIndicators } from '../components/landing/ScrollIndicators';
import { CursorGlow } from '../components/landing/CursorGlow';
import { HeroSection } from '../components/landing/HeroSection';
import { HowItWorksSection } from '../components/landing/HowItWorksSection';
import { ProvidersSection } from '../components/landing/ProvidersSection';
import { JobsSection } from '../components/landing/JobsSection';
import { WhyMyCitySection } from '../components/landing/WhyMyCitySection';
import { DownloadFooterSection } from '../components/landing/DownloadFooterSection';
import { useLenis } from '../hooks/useLenis';
import { useActiveSection } from '../hooks/useActiveSection';
import { useLanguage } from '../hooks/useLanguage';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

gsap.registerPlugin(ScrollTrigger);

export function LandingPage() {
  const { t } = useLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const lenisRef = useLenis(!reducedMotion);

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    const resetToTop = () => {
      lenisRef.current?.scrollTo(0, { immediate: true });
      window.scrollTo(0, 0);
    };

    resetToTop();
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      resetToTop();
    });
    const onPageShow = (event) => {
      if (event.persisted) resetToTop();
    };
    window.addEventListener('pageshow', onPageShow);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pageshow', onPageShow);
      window.history.scrollRestoration = previousRestoration;
    };
  }, [lenisRef]);

  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [t]);

  const sections = useMemo(
    () => [
      { id: 'hero', label: t.nav.home },
      { id: 'how-it-works', label: t.nav.howItWorks },
      { id: 'providers', label: t.nav.providers },
      { id: 'jobs', label: t.nav.jobs },
      { id: 'why-my-city', label: t.why.eyebrow },
      { id: 'download', label: t.nav.download },
    ],
    [t]
  );

  const sectionIds = useMemo(() => sections.map((s) => s.id), [sections]);
  const { activeIndex, scrollProgress } = useActiveSection(sectionIds);

  const scrollToSection = useCallback(
    (id) => {
      const target = document.getElementById(id);
      if (!target) return;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: -82 });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [lenisRef, reducedMotion]
  );

  return (
    <div className="landing-app relative min-h-screen bg-[#FFFBF5] text-[#1E1B4B]">
      <CursorGlow />
      <ScrollIndicators
        sections={sections}
        activeIndex={activeIndex}
        scrollProgress={scrollProgress}
        onSelect={scrollToSection}
      />
      <Navbar onScrollTo={scrollToSection} activeSectionId={sections[activeIndex]?.id} />

      <main>
        <HeroSection onScrollTo={scrollToSection} />
        <HowItWorksSection />
        <ProvidersSection onScrollTo={scrollToSection} />
        <JobsSection onScrollTo={scrollToSection} />
        <WhyMyCitySection />
        <DownloadFooterSection onScrollTo={scrollToSection} />
      </main>
    </div>
  );
}
