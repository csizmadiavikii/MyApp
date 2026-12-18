import { API_URL, COACH_REQUEST_TIMEOUT_MS, REQUEST_TIMEOUT_MS, resolveApiUrl } from './apiConfig';
import { getCurrentLanguage, tr } from '../i18n/translate';
import { toLocalDateKey } from '../utils/cycleUtils';

export class UnauthorizedError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UnauthorizedError';
    this.status = 401;
  }
}

export class NetworkError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NetworkError';
  }
}

export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const SESSION_EXEMPT_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
];
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function transportError(error) {
  return error?.name === 'AbortError'
    ? new NetworkError(tr('common.timeoutError'))
    : new NetworkError(tr('common.networkError', { url: API_URL }));
}

async function request(path, { method = 'GET', token, body, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  if (!API_URL) throw new ApiError(tr('common.apiNotConfigured'), 0);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  let text;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',

        'Accept-Language': getCurrentLanguage(),

        'X-Local-Date': toLocalDateKey(new Date()),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    text = await response.text();
  } catch (error) {
    throw transportError(error);
  } finally {
    clearTimeout(timeout);
  }

  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {

  }
  const serverMessage = data && typeof data.error === 'string' ? data.error : '';

  if (response.status === 401 && !SESSION_EXEMPT_PATHS.includes(path)) {
    unauthorizedHandler?.(token);
    throw new UnauthorizedError(serverMessage || tr('common.sessionExpired'));
  }

  if (!response.ok) {
    const fallback = response.status >= 500 ? tr('common.serverError') : tr('common.requestFailed');
    throw new ApiError(serverMessage || fallback, response.status, data || {});
  }

  if (data === null) throw new ApiError(tr('common.requestFailed'), response.status);
  return data;
}

export function isNetworkError(error) {
  return error instanceof NetworkError;
}

export function register(payload) {
  return request('/auth/register', { method: 'POST', body: payload });
}

export function login(payload) {
  return request('/auth/login', { method: 'POST', body: payload });
}

export function requestPasswordReset(email) {
  return request('/auth/forgot-password', { method: 'POST', body: { email } });
}

export function resetPassword({ email, code, password }) {
  return request('/auth/reset-password', {
    method: 'POST',
    body: { email, code, password },
  });
}

export function getMe(token) {
  return request('/me', { token });
}

export function logout(token) {
  return request('/auth/logout', { method: 'POST', token });
}

export function uploadAvatar(token, { imageBase64, mimeType }) {
  return request('/me/avatar', {
    method: 'PUT',
    token,
    body: { imageBase64, mimeType },
  });
}

export function deleteAvatar(token) {
  return request('/me/avatar', { method: 'DELETE', token });
}

export function avatarImageSource(token, avatarUrl) {
  const uri = resolveApiUrl(avatarUrl);
  if (!uri) return null;
  return { uri, headers: token ? { Authorization: `Bearer ${token}` } : {} };
}

export function setAiConsent(token, accepted) {
  return request('/me/ai-consent', { method: 'PUT', token, body: { accepted } });
}

export function changePassword(token, { currentPassword, newPassword }) {
  return request('/me/password', { method: 'POST', token, body: { currentPassword, newPassword } });
}

export function deleteAccount(token, password) {
  return request('/me', { method: 'DELETE', token, body: { password } });
}

export function saveProfile(token, profile) {
  return request('/me/profile', { method: 'PUT', token, body: profile });
}

export function getRecommendation(token) {
  return request('/recommendation', { token });
}

export function getWorkouts(token) {
  return request('/workouts', { token });
}

export function saveCycleCheckIn(token, checkIn) {
  return request('/cycle/checkin', { method: 'POST', token, body: checkIn });
}

export function confirmPeriodStarted(token, date, { endDate, action } = {}) {
  return request('/cycle/period-start', {
    method: 'POST',
    token,
    body: {
      date,
      ...(endDate !== undefined && { endDate }),
      ...(action && { action }),
    },
  });
}

let workoutsVersion = 0;

export function getWorkoutsVersion() {
  return workoutsVersion;
}

function markWorkoutsChanged(result) {
  workoutsVersion += 1;
  return result;
}

export function saveWorkout(token, workout) {
  return request('/workout', { method: 'POST', token, body: workout }).then(markWorkoutsChanged);
}

export function deleteWorkout(token, workoutId) {
  return request(`/workouts/${encodeURIComponent(workoutId)}`, { method: 'DELETE', token }).then(markWorkoutsChanged);
}

export function askCoach(token, payload) {
  return request('/ai/coach', { method: 'POST', token, body: payload, timeoutMs: COACH_REQUEST_TIMEOUT_MS });
}
