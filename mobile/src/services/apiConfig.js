import { Platform } from 'react-native';

const LOCAL_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
export const DEV_API_URL = `http://${LOCAL_HOST}:8000`;

export const PRODUCTION_API_URL = '';

export function selectApiUrl({ isDev, devUrl = DEV_API_URL, productionUrl = PRODUCTION_API_URL }) {
  if (isDev) return devUrl;
  const url = String(productionUrl || '').trim().replace(/\/+$/, '');
  return /^https:\/\/[^/\s]+/.test(url) ? url : null;
}

export const API_URL = selectApiUrl({ isDev: typeof __DEV__ !== 'undefined' && __DEV__ });

export const REQUEST_TIMEOUT_MS = 20000;

export const COACH_REQUEST_TIMEOUT_MS = 30000;

export function resolveApiUrl(path, base = API_URL) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return base ? `${base}${path}` : null;
}
