import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Smartphone,
  QrCode,
  Phone,
  Mail,
  Shield,
  Wrench,
  Zap,
  Paintbrush,
  Car,
  Briefcase,
  Truck,
  X,
  Lock,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useMyCityStore } from '../../data/store';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { CONFIG } from '../../data/config';
import { BrandLogo } from './Navbar';
import { MagneticButton } from '../common/MagneticButton';

const ORBIT_ICONS = [Wrench, Zap, Paintbrush, Car, Briefcase, Truck];

export function DownloadFooterSection({ onScrollTo }) {
  const { lang, t, tr } = useLanguage();
  const { db } = useMyCityStore();
  const reducedMotion = usePrefersReducedMotion();

  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms' | null

  useEffect(() => {
    if (!legalModal) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLegalModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [legalModal]);

  return (
    <section
      id="download"
      className="relative min-h-[82vh] bg-[#1B0642] text-[#FAF7FF] flex flex-col justify-between pt-24 pb-10 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Headline, Store buttons, QR placeholder */}
          <div className="lg:col-span-7 space-y-7 text-center lg:text-left">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#E11D84]/15 text-[#E11D84] text-xs font-semibold uppercase tracking-wider">
              {t.download.eyebrow}
            </span>

            <h2 className="font-heading font-extrabold text-3xl sm:text-5xl leading-tight">
              {t.download.title}
            </h2>

            <p className="text-sm sm:text-base text-[#FAF7FF]/75 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              {t.download.subtitle}
            </p>

            {/* Store Buttons + Open Web App + QR Box */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <Link
                to="/app"
                className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#f06343] to-[#e05234] text-white shadow-card hover:opacity-95 transition-opacity"
              >
                <Smartphone className="w-6 h-6 text-white" aria-hidden="true" />
                <span className="text-left">
                  <span className="block text-[10px] uppercase tracking-wider text-white/85 font-semibold">
                    {t.download.instantAccess}
                  </span>
                  <span className="block font-heading font-bold text-sm leading-tight">
                    {t.nav.openAppFull}
                  </span>
                </span>
              </Link>

              <MagneticButton
                as="a"
                href={CONFIG.storeLinks.googlePlay}
                className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#FAF7FF] text-[#1B0642] shadow-card hover:bg-white transition-colors"
              >
                <Smartphone className="w-6 h-6 text-[#10B981]" aria-hidden="true" />
                <span className="text-left">
                  <span className="block text-[10px] uppercase tracking-wider text-[#1B0642]/70 font-semibold">
                    {t.download.playStoreSub}
                  </span>
                  <span className="block font-heading font-bold text-sm leading-tight">
                    {t.download.playStoreTitle}
                  </span>
                </span>
              </MagneticButton>

              <MagneticButton
                as="a"
                href={CONFIG.storeLinks.appStore}
                className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/10 border border-white/20 text-[#FAF7FF] hover:bg-white/15 transition-colors"
              >
                <Smartphone className="w-6 h-6 text-[#E11D84]" aria-hidden="true" />
                <span className="text-left">
                  <span className="block text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                    {t.download.appStoreSub}
                  </span>
                  <span className="block font-heading font-bold text-sm leading-tight">
                    {t.download.appStoreTitle}
                  </span>
                </span>
              </MagneticButton>

              {/* QR placeholder */}
              <div className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/15">
                <div className="w-10 h-10 rounded-lg bg-[#FAF7FF] text-[#1B0642] flex items-center justify-center">
                  <QrCode className="w-7 h-7" aria-hidden="true" />
                </div>
                <div className="text-left">
                  <p className="text-[11px] font-semibold">{t.download.qrTitle}</p>
                  <p className="text-[10px] text-white/60">{t.download.qrNote}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Rotating category icon ring showcase */}
          <div className="lg:col-span-5 hidden sm:flex items-center justify-center">
            <div className="relative w-64 h-64 flex items-center justify-center">
              {/* Soft radial glow & inner concentric ring */}
              <div
                aria-hidden="true"
                className="absolute inset-6 rounded-full bg-[#E11D84]/15 blur-2xl pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-8 rounded-full border border-white/10 pointer-events-none"
              />
              <div className="absolute inset-0 rounded-full border border-dashed border-[#E11D84]/35 animate-spin-slow">
                {ORBIT_ICONS.map((Icon, i) => {
                  const angle = (i / ORBIT_ICONS.length) * 360;
                  return (
                    <div
                      key={i}
                      className="absolute top-1/2 left-1/2 -ml-5 -mt-5"
                      style={{
                        transform: `rotate(${angle}deg) translate(128px) rotate(-${angle}deg)`,
                      }}
                    >
                      <div className="w-10 h-10 rounded-full bg-[#4C1D95] border border-[#E11D84]/40 flex items-center justify-center text-[#E11D84] animate-spin-slow-reverse shadow">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                    </div>
                  );
                })}
              </div>
              <motion.div
                whileHover={reducedMotion ? undefined : { scale: 1.06 }}
                transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                className="w-20 h-20 rounded-2xl bg-[#E11D84] text-[#1B0642] flex items-center justify-center shadow-glow font-heading font-bold text-sm text-center p-2 cursor-default"
              >
                apnocity
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer with explicit Admin Portal access */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 w-full mt-16 pt-8 border-t border-white/15">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8">
          <div className="space-y-3">
            <BrandLogo darkText={false} />
            <p className="text-xs text-[#FAF7FF]/70 max-w-xs leading-relaxed">
              {t.brandTagline}
            </p>
            <p className="text-xs font-semibold text-[#E11D84]">
              {lang === 'mr' ? CONFIG.brand.madeInMr : lang === 'hi' ? CONFIG.brand.madeInHi : CONFIG.brand.madeIn}
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-heading font-semibold text-sm text-[#FAF7FF]">{t.footer.quickLinks}</h4>
            <ul className="space-y-1.5 text-xs text-[#FAF7FF]/75">
              <li>
                <Link to="/app" className="text-[#f06343] font-semibold hover:underline">
                  {t.download.openWebApp}
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="hover:text-[#E11D84]">
                  {t.download.liveJobsAds}
                </Link>
              </li>
              <li>
                <Link to="/emergency" className="hover:text-[#E11D84]">
                  {t.download.emergencySos}
                </Link>
              </li>
              <li>
                <button type="button" onClick={() => onScrollTo('hero')} className="hover:text-[#E11D84]">
                  {t.nav.home}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onScrollTo('how-it-works')} className="hover:text-[#E11D84]">
                  {t.nav.howItWorks}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onScrollTo('providers')} className="hover:text-[#E11D84]">
                  {t.nav.providers}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onScrollTo('jobs')} className="hover:text-[#E11D84]">
                  {t.nav.jobs}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-heading font-semibold text-sm text-[#FAF7FF]">{t.footer.legal}</h4>
            <ul className="space-y-1.5 text-xs text-[#FAF7FF]/75">
              <li>
                <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-[#E11D84]">
                  {t.footer.privacy}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-[#E11D84]">
                  {t.footer.terms}
                </button>
              </li>
              <li className="flex items-center gap-1.5 pt-1">
                <Phone className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
                <a href={CONFIG.contact.phoneHref} className="hover:text-[#E11D84]">
                  {db.settings.supportPhone || CONFIG.contact.phone}
                </a>
              </li>
              <li className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#E11D84]" aria-hidden="true" />
                <a href={`mailto:${db.settings.supportEmail || CONFIG.contact.email}`} className="hover:text-[#E11D84]">
                  {db.settings.supportEmail || CONFIG.contact.email}
                </a>
              </li>
            </ul>
          </div>

          {/* Admin Access Card inside Footer as requested */}
          <div className="space-y-3">
            <h4 className="font-heading font-semibold text-sm text-[#FAF7FF] flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#E11D84]" aria-hidden="true" />
              <span>{t.footer.adminAccess}</span>
            </h4>
            <p className="text-xs text-[#FAF7FF]/70 leading-relaxed">
              {t.footer.adminDesc}
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-[#E11D84] hover:text-[#1B0642] border border-white/20 text-xs font-bold text-[#FAF7FF] transition-colors"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.footer.adminAccess}</span>
              <span className="opacity-75">({t.footer.adminHint})</span>
            </Link>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#FAF7FF]/55">
          <p>© {new Date().getFullYear()} apnocity. {t.footer.rights}</p>
          <p>{lang === 'mr' ? CONFIG.brand.regionMr : lang === 'hi' ? CONFIG.brand.regionHi : CONFIG.brand.region}</p>
        </div>
      </footer>

      {/* Privacy Policy / Terms Modal synced live with Admin CMS */}
      <AnimatePresence>
        {legalModal && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setLegalModal(null);
            }}
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
          >
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-lg rounded-[20px] bg-[#FAF7FF] text-[#1B0642] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#1B0642]/10 pb-3">
                <h3 id="legal-modal-title" className="font-heading font-bold text-lg">
                  {legalModal === 'privacy' ? t.footer.privacy : t.footer.terms}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label={t.footer.close}
                  className="p-1.5 rounded-lg hover:bg-[#1B0642]/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#1B0642]/80 leading-relaxed whitespace-pre-line">
                {legalModal === 'privacy'
                  ? tr(db.settings.privacyEn, db.settings.privacyMr)
                  : tr(db.settings.termsEn, db.settings.termsMr)}
              </p>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  className="px-5 py-2 rounded-full bg-[#1B0642] hover:bg-[#4C1D95] text-[#FAF7FF] text-xs font-semibold transition-colors"
                >
                  {t.footer.close}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
