import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  normalizeLanguage,
  readStoredLanguage,
  storeLanguage,
  translate,
} from '../lib/i18n.js';

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(() => readStoredLanguage());
  const languageRef = useRef(language);
  languageRef.current = language;

  const setLanguage = useCallback((next) => {
    const normalized = normalizeLanguage(next);
    setLanguageState(normalized);
    storeLanguage(normalized);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
    document.title = language === 'en' ? 'Yejian · PDF Studio' : '页间 · PDF Studio';
  }, [language]);

  // Keep t referentially stable: long-lived callbacks can call it without
  // capturing an old language, while changing `language` still re-renders
  // every consumer of this context.
  const t = useCallback((key, vars) => translate(languageRef.current, key, vars), []);
  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside <I18nProvider>.');
  return context;
}
