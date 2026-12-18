import { RESET_CODE_MINUTES, SESSION_TTL_MS } from './config.js';
import { readDb, writeDb } from './db.js';
import { sendJson } from './http.js';

import crypto from 'node:crypto';
import { getRequestLang, tr } from './i18n.js';
import { promisify } from 'node:util';
import { sendMail } from './mailer.js';

export const resetRequestedMessage = lang => tr(lang,
  `Ha létezik fiók ezzel az e-mail-címmel, elküldtük rá a 6 jegyű kódot. A kód ${RESET_CODE_MINUTES} percig érvényes. Ha az elmúlt percben már kértél kódot, nem küldünk újat: használd az előzőt.`,
  `If an account exists with this e-mail address, we sent a 6-digit code to it. The code is valid for ${RESET_CODE_MINUTES} minutes. If you requested a code in the last minute, no new one is sent: use the previous one.`);
export const resetInvalidMessage = lang => tr(lang,
  'Hibás vagy lejárt kód. Kérj új kódot.',
  'Wrong or expired code. Request a new one.');
export function normalizeEmail(email) {
  return String(email || '')
    .trim()
    .toLowerCase();
}

export const scrypt = promisify(crypto.scrypt);

export async function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = (await scrypt(String(password), salt, 64)).toString('hex');
  return `${salt}:${hash}`;
}

export async function verifyPassword(password, passwordHash) {
  const [salt, expectedHash] = String(passwordHash || '').split(':');
  if (!salt || !expectedHash) return false;
  const actual = Buffer.from((await hashPassword(password, salt)).split(':')[1], 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export const AUTH_WINDOW_MS = 15 * 60 * 1000;
export const RESET_REQUEST_MAX_PER_WINDOW = 10;

export const RESET_MAX_FAILURES_PER_DAY = 15;
export const authAttempts = new Map();

export function recentAttempts(key, now = Date.now()) {
  const recent = (authAttempts.get(key) || []).filter(time => now - time < AUTH_WINDOW_MS);
  if (recent.length) authAttempts.set(key, recent);
  else authAttempts.delete(key);
  return recent;
}

export const LIMITER_SWEEP_MS = 5 * 60 * 1000;
export function sweepLimiters(now = Date.now()) {
  for (const key of [...authAttempts.keys()]) recentAttempts(key, now);
}
setInterval(sweepLimiters, LIMITER_SWEEP_MS).unref();

export function recordAttempt(...keys) {
  const now = Date.now();
  keys.forEach(key => authAttempts.set(key, [...recentAttempts(key, now), now]));
}

export function isLimited(limit, ...keys) {
  return keys.some(key => recentAttempts(key).length >= limit);
}

export function tooManyAttempts(res, lang) {
  sendJson(res, 429, {
    error: tr(lang,
      'Túl sok próbálkozás. Várj 15 percet, és próbáld újra.',
      'Too many attempts. Wait 15 minutes and try again.'),
  });
}

export function clientIp(req) {
  return req.socket?.remoteAddress || 'unknown';
}

export const DUMMY_PASSWORD_HASH = await hashPassword(crypto.randomBytes(16).toString('hex'));

export function getBearerToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' ? token : null;
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();

  db.sessions = (db.sessions || []).filter(session => session.expiresAt > now);
  db.sessions.push({
    tokenHash: hashToken(token),
    userId,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });

  return token;
}

export const RESET_CODE_SECRET = process.env.RESET_CODE_SECRET || crypto.randomBytes(32).toString('hex');

export function hashResetCode(userId, code) {
  return crypto.createHmac('sha256', RESET_CODE_SECRET).update(`${userId}:${code}`).digest('hex');
}

export function resetCodeMatches(user, code) {
  const expected = Buffer.from(user.passwordReset.codeHash, 'hex');
  const actual = Buffer.from(hashResetCode(user.id, String(code || '')), 'hex');
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export function findSession(db, token) {
  if (!token) return null;
  const tokenHash = hashToken(token);
  return (db.sessions || []).find(
    session => session.tokenHash === tokenHash && session.expiresAt > Date.now(),
  ) || null;
}

export async function requireUser(req, res) {
  const token = getBearerToken(req);
  const lang = getRequestLang(req);

  if (!token) {
    sendJson(res, 401, { error: tr(lang, 'Bejelentkezés szükséges.', 'Please log in.') });
    return null;
  }

  const db = await readDb();
  const session = findSession(db, token);
  const user = session && db.users.find(item => item.id === session.userId);

  if (!user) {
    sendJson(res, 401, { error: tr(lang, 'Érvénytelen munkamenet.', 'Invalid session.') });
    return null;
  }

  return { db, user, session };
}

export async function sendResetMail(user, code, lang) {
  await sendMail({
    to: user.email,
    subject: tr(lang, 'Jelszó-visszaállító kód', 'Password reset code'),
    text: [
      user.name ? tr(lang, `Szia ${user.name}!`, `Hi ${user.name},`) : tr(lang, 'Szia!', 'Hi,'),
      '',
      tr(lang, `A jelszó-visszaállító kódod: ${code}`, `Your password reset code: ${code}`),
      '',
      tr(lang,
        `A kód ${RESET_CODE_MINUTES} percig érvényes, és csak egyszer használható.`,
        `The code is valid for ${RESET_CODE_MINUTES} minutes and can be used once.`),
      tr(lang,
        'Ha nem te kérted, hagyd figyelmen kívül ezt a levelet; a jelszavad nem változik.',
        "If you didn't request it, ignore this e-mail; your password won't change."),
    ].join('\n'),
  });
}

export async function withdrawResetCode(userId, codeHash) {
  const db = await readDb();
  const user = db.users.find(item => item.id === userId);
  if (user?.passwordReset?.codeHash !== codeHash) return;
  delete user.passwordReset;
  await writeDb(db);
}
