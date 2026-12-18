import en from './locales/en';
import hu from './locales/hu';

export const DEFAULT_LANGUAGE = 'hu';
export const LANGUAGES = {
  hu: { label: 'Magyar', locale: 'hu-HU', dictionary: hu },
  en: { label: 'English', locale: 'en-GB', dictionary: en },
};

function lookup(dictionary, key) {
  return key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dictionary);
}

export function translate(language, key, params) {
  const dictionary = (LANGUAGES[language] || LANGUAGES[DEFAULT_LANGUAGE]).dictionary;
  let text = lookup(dictionary, key);
  if (typeof text !== 'string') text = lookup(hu, key);
  if (typeof text !== 'string') return key;
  if (!params) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (match, name) =>
    params[name] === undefined || params[name] === null ? match : String(params[name]),
  );
}

export function translateList(language, key) {
  const dictionary = (LANGUAGES[language] || LANGUAGES[DEFAULT_LANGUAGE]).dictionary;
  const list = lookup(dictionary, key);
  if (Array.isArray(list)) return list;
  const fallback = lookup(hu, key);
  return Array.isArray(fallback) ? fallback : [];
}

let currentLanguage = DEFAULT_LANGUAGE;

export function setCurrentLanguage(language) {
  if (LANGUAGES[language]) currentLanguage = language;
}

export function getCurrentLanguage() {
  return currentLanguage;
}

export function getCurrentLocale() {
  return LANGUAGES[currentLanguage].locale;
}

export function tr(key, params) {
  return translate(currentLanguage, key, params);
}
