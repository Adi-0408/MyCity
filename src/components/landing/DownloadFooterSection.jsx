import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Smartphone,
  QrCode,
  Phone,
  Mail,
  Shield,
  X,
  Lock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useMyCityStore } from '../../data/store';
import { CONFIG } from '../../data/config';
import { BrandLogo } from './Navbar';
import sangliHeritage from '../../assets/sangli-heritage.jpg';

export function DownloadFooterSection() {
  const { t, tr } = useLanguage();
  const { db } = useMyCityStore();
  const [legalModal, setLegalModal] = useState(null);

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
      className="relative pt-16 sm:pt-20 pb-12 bg-[#efeaf0] overflow-hidden flex flex-col justify-between gap-16"
    >
      {/* Subtle heritage bridge watermark across footer base */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-0 inset-x-0 h-52 opacity-40 overflow-hidden"
      >
        <img
          src={sangliHeritage}
          alt=""
          className="w-full h-full object-cover object-bottom mix-blend-multiply"
          style={{
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 20%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 20%, transparent 100%)',
          }}
        />
      </div>

      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="plum-hero-card rounded-[28px] p-8 sm:p-12 lg:p-14 text-white grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative overflow-hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 420 260"
            className="pointer-events-none absolute right-0 top-0 h-full w-[62%] opacity-35"
            fill="none"
          >
            <circle cx="340" cy="240" r="120" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
            <circle cx="340" cy="240" r="180" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
            <circle cx="170" cy="80" r="3.5" fill="#f06343" />
          </svg>

          <div className="relative z-10 lg:col-span-7 space-y-5 text-center lg:text-left">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/15 border border-white/20 text-[10.5px] font-bold uppercase tracking-[0.14em]">
              <Sparkles className="w-3 h-3 text-[#f06343]" />
              {t.download.eyebrow}
            </span>
            <h2 className="font-editorial font-extrabold text-3xl sm:text-5xl leading-[1.08]">
              {t.download.title}
            </h2>
            <p className="text-sm sm:text-base text-white/80 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              {t.download.subtitle}
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <Link
                to="/app"
                className="btn-shimmer inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#ee6244] hover:bg-[#da5235] text-white font-bold text-sm shadow-[0_10px_24px_-8px_rgba(238,98,68,0.52)] transition-all group"
              >
                <Smartphone className="w-4 h-4" />
                <span>{t.nav.openAppFull}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                href={CONFIG.storeLinks.googlePlay}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/25 text-white font-bold text-sm transition-colors"
              >
                {t.download.playStoreTitle}
              </a>
              <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-white/12 border border-white/20">
                <div className="w-9 h-9 rounded-lg bg-white text-[#2e0a24] flex items-center justify-center">
                  <QrCode className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <p className="text-[11px] font-bold text-white">{t.download.qrTitle}</p>
                  <p className="text-[10px] text-white/70">{t.download.qrNote}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Arched Heritage Frame */}
          <div className="relative z-10 lg:col-span-5 hidden lg:flex justify-end">
            <div className="w-[300px] h-[230px] rounded-t-full overflow-hidden border-t border-x border-white/30 bg-[#ede3ef] shadow-2xl">
              <img
                src={sangliHeritage}
                alt="Sangli heritage"
                className="w-full h-full object-cover object-center"
                style={{ filter: 'sepia(0.18) hue-rotate(285deg) saturate(0.95) contrast(1.06)' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Bar */}
      <footer className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-12 border-t border-[#dfd5e1] pt-7 flex flex-col sm:flex-row flex-wrap items-center justify-between gap-4 text-xs text-[#5d4c5b]">
        <div className="flex items-center gap-3">
          <BrandLogo darkText />
          <span className="hidden sm:inline text-[#c9bccb]">|</span>
          <span className="hidden sm:inline font-medium">
            {t.footer?.tagline || 'Sangli Local Services & Jobs'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
          {db.settings?.supportPhone && (
            <a
              href={`tel:${db.settings.supportPhone}`}
              className="inline-flex items-center gap-1.5 hover:text-[#2e0a24] transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#ee6244]" />
              {db.settings.supportPhone}
            </a>
          )}
          <a
            href={`mailto:${db.settings?.supportEmail || 'support@mycitysangli.in'}`}
            className="inline-flex items-center gap-1.5 hover:text-[#2e0a24] transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-[#ee6244]" />
            Support
          </a>
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="inline-flex items-center gap-1 hover:text-[#2e0a24] transition-colors"
          >
            <Shield className="w-3.5 h-3.5" />
            Privacy
          </button>
          <button
            type="button"
            onClick={() => setLegalModal('terms')}
            className="hover:text-[#2e0a24] transition-colors"
          >
            Terms
          </button>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 text-[#3d0e31] font-bold hover:text-[#ee6244] transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            Admin
          </Link>
        </div>
      </footer>

      <AnimatePresence>
        {legalModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLegalModal(null)}
            className="fixed inset-0 z-[100] bg-[#2e0a24]/45 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-[24px] border border-[#e3dae4] bg-white text-[#2b1e28] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#eee7ef] pb-3">
                <h3 className="font-editorial font-bold text-xl text-[#2e0a24]">
                  {legalModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label="Close"
                  className="p-1.5 rounded-full bg-[#f8f4f9] hover:bg-[#efeaf0] text-[#2e0a24]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#574555] leading-relaxed whitespace-pre-line max-h-[60vh] overflow-y-auto">
                {legalModal === 'privacy'
                  ? tr(
                      db.settings?.privacyEn || 'ApnoCity protects your account data and contact details.',
                      db.settings?.privacyMr
                    )
                  : tr(
                      db.settings?.termsEn || 'Use ApnoCity responsibly for local services and verified job listings.',
                      db.settings?.termsMr
                    )}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
