import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { TRANSLATIONS } from '../data/translations';
import { hasDevanagari, lookupCachedMarathi, translateToMarathi } from '../lib/translate';

const LANG_KEY = 'mycity_lang';
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'mr' ? 'mr' : 'en';
    } catch {
      return 'en';
    }
  });

  const [dynamicMrMap, setDynamicMrMap] = useState({});
  const queuedTextsRef = useRef(new Set());
  const flushScheduledRef = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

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
   * Resolves localized text for dynamic database records.
   * When `lang === 'mr'`, uses existing Marathi if valid, otherwise auto-translates from English.
   */
  const tr = useCallback(
    (enText, existingMrText = '') => {
      const en = String(enText || '');
      if (lang !== 'mr') return en;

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
    setLangState((prev) => (prev === 'en' ? 'mr' : 'en'));
  }, []);

  const t = TRANSLATIONS[lang];

  return (
    <LanguageContext.Provider value={{ lang, setLang: setLangState, toggleLang, t, tr }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
