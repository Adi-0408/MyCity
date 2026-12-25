import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { LanguageProvider } from '../src/hooks/useLanguage';
import { LandingPage } from '../src/pages/LandingPage';

vi.mock('gsap', () => ({ default: { registerPlugin: vi.fn() } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { refresh: vi.fn() } }));
vi.mock('../src/hooks/useLenis', () => ({ useLenis: () => ({ current: null }) }));
vi.mock('../src/hooks/useActiveSection', () => ({ useActiveSection: () => ({ activeIndex: 0, scrollProgress: 0 }) }));
vi.mock('../src/hooks/usePrefersReducedMotion', () => ({ usePrefersReducedMotion: () => true }));
vi.mock('../src/components/landing/Navbar', () => ({ Navbar: () => null }));
vi.mock('../src/components/landing/ScrollIndicators', () => ({ ScrollIndicators: () => null }));
vi.mock('../src/components/landing/CursorGlow', () => ({ CursorGlow: () => null }));
vi.mock('../src/components/landing/HeroSection', () => ({ HeroSection: () => <section id="hero" /> }));
vi.mock('../src/components/landing/HowItWorksSection', () => ({ HowItWorksSection: () => <section id="how-it-works" /> }));
vi.mock('../src/components/landing/ProvidersSection', () => ({ ProvidersSection: () => <section id="providers" /> }));
vi.mock('../src/components/landing/JobsSection', () => ({ JobsSection: () => <section id="jobs" /> }));
vi.mock('../src/components/landing/WhyMyCitySection', () => ({ WhyMyCitySection: () => <section id="why-my-city" /> }));
vi.mock('../src/components/landing/DownloadFooterSection', () => ({ DownloadFooterSection: () => <section id="download" /> }));

afterEach(cleanup);

it('opens the landing page at the top and restores browser scroll policy on exit', () => {
  const scrollTo = vi.fn();
  Object.defineProperty(window, 'scrollTo', { configurable: true, value: scrollTo });
  Object.defineProperty(window.history, 'scrollRestoration', { configurable: true, writable: true, value: 'auto' });

  const view = render(<LanguageProvider><LandingPage /></LanguageProvider>);
  expect(scrollTo).toHaveBeenCalledWith(0, 0);
  expect(window.history.scrollRestoration).toBe('manual');

  view.unmount();
  expect(window.history.scrollRestoration).toBe('auto');
});
