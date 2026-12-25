import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { TRANSLATIONS } from '../data/translations';
import { hasDevanagari, lookupCachedMarathi, translateToMarathi } from '../lib/translate';
import { useAppStore } from '../store/useAppStore';

const LANG_KEY = 'app_language';
const LANG_ORDER = ['en', 'mr', 'hi'];
const LanguageContext = createContext(null);

function normalizeLang(value) {
  return value === 'mr' || value === 'hi' ? value : 'en';
}

export function LanguageProvider({ children }) {
  const storeLang = useAppStore((s) => s.lang);
  const setStoreLang = useAppStore((s) => s.setLang);

  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY) || localStorage.getItem('mycity_lang');
      return normalizeLang(saved);
    } catch {
      return 'en';
    }
  });

  const [dynamicMrMap, setDynamicMrMap] = useState({});
  const queuedTextsRef = useRef(new Set());
  const flushScheduledRef = useRef(false);

  // Sync from Zustand store if language changed inside the App
  useEffect(() => {
    if (storeLang && storeLang !== lang) {
      setLangState(normalizeLang(storeLang));
    }
  }, [storeLang, lang]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    const metaTitle = TRANSLATIONS[lang]?.metaTitle;
    if (metaTitle) document.title = metaTitle;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  const setLang = useCallback(
    (next) => {
      const safe = normalizeLang(next);
      setLangState(safe);
      setStoreLang(safe);
    },
    [setStoreLang]
  );

  const flushTranslationQueue = useCallback(() => {
    flushScheduledRef.current = false;
    const pending = Array.from(queuedTextsRef.current);
    queuedTextsRef.current.clear();
    if (!pending.length) return;

    pending.forEach((sourceText) => {
      translateToMarathi(sourceText).then((translated) => {
        if (translated && translated !== sourceText) {
          setDynamicMrMap((prev) =>
            prev[sourceText] === translated ? prev : { ...prev, [sourceText]: translated }
          );
        }
      });
    });
  }, []);

  /**
   * Resolves localized text for dynamic database records across EN / MR / HI.
   * Keeps Marathi/Hindi Devanagari text when present and falls back cleanly.
   */
  const tr = useCallback(
    (enText, existingMrText = '', existingHiText = '') => {
      const en = String(enText || '');
      if (lang === 'en') return en;

      if (lang === 'hi') {
        const hi = String(existingHiText || '').trim();
        if (hi && (hasDevanagari(hi) || hi.toLowerCase() !== en.trim().toLowerCase())) {
          return hi;
        }
      }

      const mr = String(existingMrText || '').trim();
      if (mr && (hasDevanagari(mr) || mr.toLowerCase() !== en.trim().toLowerCase())) {
        return mr;
      }

      const trimmed = en.trim();
      if (!trimmed) return '';

      if (dynamicMrMap[trimmed]) return dynamicMrMap[trimmed];

      const cached = lookupCachedMarathi(trimmed);
      if (cached !== null) return cached;

      if (!queuedTextsRef.current.has(trimmed)) {
        queuedTextsRef.current.add(trimmed);
        if (!flushScheduledRef.current) {
          flushScheduledRef.current = true;
          setTimeout(flushTranslationQueue, 0);
        }
      }

      return trimmed;
    },
    [lang, dynamicMrMap, flushTranslationQueue]
  );

  const toggleLang = useCallback(() => {
    const idx = LANG_ORDER.indexOf(lang);
    const next = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
    setLang(next);
  }, [lang, setLang]);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, tr }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
