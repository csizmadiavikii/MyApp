import {
  ApiError,
  NetworkError,
  UnauthorizedError,
  avatarImageSource,
  changePassword,
  deleteAccount,
  deleteAvatar,
  getMe,
  login,
  setAiConsent,
  setUnauthorizedHandler,
  uploadAvatar,
} from '../src/services/authService';
import { DEV_API_URL, REQUEST_TIMEOUT_MS, selectApiUrl } from '../src/services/apiConfig';
import { setCurrentLanguage } from '../src/i18n/translate';
import { mockFetch } from '../testUtils/providers';

const lastCall = () => globalThis.fetch.mock.calls.at(-1);

beforeEach(() => {
  setCurrentLanguage('hu');
  setUnauthorizedHandler(null);
});

describe('requests', () => {
  test('avatar upload and delete send the token and the right method and body', async () => {
    mockFetch({ '/me/avatar': { status: 200, body: { user: { id: 'u1' } } } });
    await uploadAvatar('tok', { imageBase64: 'AAA', mimeType: 'image/png' });
    let [url, options] = lastCall();
    expect(url).toBe(`${DEV_API_URL}/me/avatar`);
    expect(options.method).toBe('PUT');
    expect(options.headers.Authorization).toBe('Bearer tok');
    expect(JSON.parse(options.body)).toEqual({ imageBase64: 'AAA', mimeType: 'image/png' });

    await deleteAvatar('tok');
    [, options] = lastCall();
    expect(options.method).toBe('DELETE');
  });

  test('every request carries the language and the phone-local date', async () => {
    setCurrentLanguage('en');
    mockFetch({ '/me': { status: 200, body: { user: {} } } });
    await getMe('tok');
    const [, options] = lastCall();
    expect(options.headers['Accept-Language']).toBe('en');
    expect(options.headers['X-Local-Date']).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('consent, password change and account deletion use the new routes', async () => {
    mockFetch({
      '/me/ai-consent': { status: 200, body: { user: { aiConsent: true } } },
      '/me/password': { status: 200, body: { message: 'ok' } },
      '/me': { status: 204 },
    });
    await setAiConsent('tok', true);
    expect(lastCall()[1].method).toBe('PUT');
    expect(JSON.parse(lastCall()[1].body)).toEqual({ accepted: true });

    await changePassword('tok', { currentPassword: 'a', newPassword: 'bbbbbb' });
    expect(JSON.parse(lastCall()[1].body)).toEqual({ currentPassword: 'a', newPassword: 'bbbbbb' });

    await expect(deleteAccount('tok', 'pw')).resolves.toEqual({});
    expect(lastCall()[1].method).toBe('DELETE');
    expect(JSON.parse(lastCall()[1].body)).toEqual({ password: 'pw' });
  });

  test('the avatar image is requested with the session token (S6)', () => {
    expect(avatarImageSource('tok', '/avatars/u1.png?v=1')).toEqual({
      uri: `${DEV_API_URL}/avatars/u1.png?v=1`,
      headers: { Authorization: 'Bearer tok' },
    });
    expect(avatarImageSource('tok', null)).toBeNull();
  });
});

describe('errors (B6, B7)', () => {
  test('a 401 during use reports the rejected token and throws UnauthorizedError', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    mockFetch({ '/me': { status: 401, body: { error: 'Érvénytelen munkamenet.' } } });
    const error = await getMe('old-token').catch(e => e);
    expect(error).toBeInstanceOf(UnauthorizedError);
    expect(error.message).toBe('Érvénytelen munkamenet.');
    expect(handler).toHaveBeenCalledWith('old-token');
  });

  test('a 401 without JSON is still a session error', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    mockFetch({ '/me': { status: 401, raw: 'Unauthorized' } });
    const error = await getMe('tok').catch(e => e);
    expect(error).toBeInstanceOf(UnauthorizedError);
    expect(error.message).toBe('Lejárt a munkamenet.');
    expect(handler).toHaveBeenCalled();
  });

  test('a wrong password at login is a normal error, not a session expiry', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    mockFetch({ '/auth/login': { status: 401, body: { error: 'Hibás e-mail-cím vagy jelszó.' } } });
    const error = await login({ email: 'a@b.hu', password: 'x' }).catch(e => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(401);
    expect(error.message).toBe('Hibás e-mail-cím vagy jelszó.');
    expect(handler).not.toHaveBeenCalled();
  });

  test('server errors keep status and data; an HTML error page gets a readable message', async () => {
    mockFetch({ '/me': { status: 409, body: { error: 'Ütközés', code: 'confirm_required' } } });
    const conflict = await getMe('tok').catch(e => e);
    expect(conflict).toBeInstanceOf(ApiError);
    expect([conflict.status, conflict.data.code]).toEqual([409, 'confirm_required']);

    mockFetch({ '/me': { status: 502, raw: '<html>Bad gateway</html>' } });
    const proxy = await getMe('tok').catch(e => e);
    expect(proxy).toBeInstanceOf(ApiError);
    expect(proxy.status).toBe(502);
    expect(proxy.message).toBe('Szerverhiba történt. Próbáld újra később.');
  });

  test('a success status with a non-JSON body is an error, not undefined data', async () => {
    mockFetch({ '/me': { status: 200, raw: 'OK' } });
    const error = await getMe('tok').catch(e => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('A kérés nem sikerült. Próbáld újra.');
  });

  test('any transport failure becomes a translated NetworkError, never raw platform text', async () => {
    for (const failure of [new TypeError('Network request failed'), new TypeError('Failed to fetch'), new Error('ECONNRESET socket hang up')]) {
      mockFetch({ '/me': failure });
      const error = await getMe('tok').catch(e => e);
      expect(error).toBeInstanceOf(NetworkError);
      expect(error.message).toContain('Nem sikerült elérni a backend szervert');
      expect(error.message).not.toMatch(/ECONNRESET|Failed to fetch/);
    }
  });

  test('a request that takes longer than the limit is aborted as a timeout', async () => {
    jest.useFakeTimers();
    globalThis.fetch = jest.fn((url, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })));
    }));
    const pending = getMe('tok').catch(e => e);
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 1);
    const error = await pending;
    jest.useRealTimers();
    expect(error).toBeInstanceOf(NetworkError);
    expect(error.message).toBe('A backend válasz túl sokáig tartott. Próbáld újra.');
  });
});

describe('API address (S1)', () => {
  test('development uses the local server', () => {
    expect(selectApiUrl({ isDev: true })).toBe(DEV_API_URL);
  });

  test('a release build accepts only an https:// address', () => {
    expect(selectApiUrl({ isDev: false, productionUrl: 'https://api.example.com/' })).toBe('https://api.example.com');
    expect(selectApiUrl({ isDev: false, productionUrl: 'http://api.example.com' })).toBeNull();
    expect(selectApiUrl({ isDev: false, productionUrl: '' })).toBeNull();
    expect(selectApiUrl({ isDev: false, productionUrl: 'https://' })).toBeNull();
  });
});
