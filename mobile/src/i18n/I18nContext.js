import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_LANGUAGE, LANGUAGES, setCurrentLanguage, translate, translateList } from './translate';

const STORAGE_KEY = 'languagePreference';

const I18nContext = createContext({
  language: DEFAULT_LANGUAGE,
  locale: LANGUAGES[DEFAULT_LANGUAGE].locale,
  setLanguage: () => {},
  t: (key, params) => translate(DEFAULT_LANGUAGE, key, params),
});

export function LanguageProvider({ children, initialLanguage }) {
  const [language, setLanguageState] = useState(() => {
    const start = initialLanguage || DEFAULT_LANGUAGE;
    setCurrentLanguage(start);
    return start;
  });

  useEffect(() => {
    if (initialLanguage) return;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(saved => {
        if (!LANGUAGES[saved]) return;
        setCurrentLanguage(saved);
        setLanguageState(saved);
      })
      .catch(() => {});
  }, [initialLanguage]);

  const setLanguage = useCallback(next => {
    if (!LANGUAGES[next]) return;
    setCurrentLanguage(next);
    setLanguageState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      language,
      locale: LANGUAGES[language].locale,
      setLanguage,
      t: (key, params) => translate(language, key, params),
      tList: key => translateList(language, key),
    }),
    [language, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
