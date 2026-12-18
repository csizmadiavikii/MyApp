import crypto from 'node:crypto';
import { MIN_PASSWORD_LENGTH } from '../../shared/rules.js';
import { DUMMY_PASSWORD_HASH, RESET_MAX_FAILURES_PER_DAY, RESET_REQUEST_MAX_PER_WINDOW, clientIp, createSession, findSession, getBearerToken, hashPassword, hashResetCode, isLimited, normalizeEmail, recordAttempt, resetCodeMatches, resetInvalidMessage, resetRequestedMessage, sendResetMail, tooManyAttempts, verifyPassword, withdrawResetCode } from '../auth.js';
import { EMAIL_PATTERN, RESET_CODE_TTL_MS, RESET_MAX_ATTEMPTS, RESET_RESEND_COOLDOWN_MS } from '../config.js';
import { enqueue, readDb, writeDb } from '../db.js';
import { readJson, sendJson } from '../http.js';
import { tr } from '../i18n.js';
import { getMailStatus } from '../mailer.js';
import { sanitizeUser } from '../users.js';
import { text } from '../validation.js';

async function postAuthRegister({ req, res, url, today, lang }) {
  const body = await readJson(req);
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  const name = text(body.name, 80);

  if (!name || !EMAIL_PATTERN.test(email) || password.length < MIN_PASSWORD_LENGTH) {
    sendJson(res, 400, {
      error: tr(lang,
        `Név, érvényes e-mail-cím és legalább ${MIN_PASSWORD_LENGTH} karakteres jelszó szükséges.`,
        `A name, a valid e-mail address and a password of at least ${MIN_PASSWORD_LENGTH} characters are required.`),
    });
    return;
  }

  const db = await readDb();

  if (db.users.some(user => user.email === email)) {
    sendJson(res, 409, { error: tr(lang, 'Ezzel az email címmel már van fiók.', 'An account with this e-mail address already exists.') });
    return;
  }

  const now = new Date().toISOString();
  const user = {
    id: crypto.randomUUID(),
    name,
    email,
    passwordHash: await hashPassword(password),
    createdAt: now,
    onboardingCompleted: false,
    profile: null,
    workouts: [],
    checkIns: [],
    goals: [],
    badges: [],
    xp: 0,
    streak: 0,
  };

  db.users.push(user);
  const token = createSession(db, user.id);
  await writeDb(db);

  sendJson(res, 201, {
    user: sanitizeUser(user, today),
    token,
    isNewAccount: true,
  });

  return;
}

async function postAuthLogin({ req, res, url, today, lang }) {
  const body = await readJson(req);
  const email = normalizeEmail(body.email);
  const db = await readDb();
  const user = db.users.find(item => item.email === email);
  const passwordOk = await verifyPassword(body.password || '', user?.passwordHash || DUMMY_PASSWORD_HASH);

  if (!user || !passwordOk) {
    sendJson(res, 401, { error: tr(lang, 'Hibás e-mail-cím vagy jelszó.', 'Wrong e-mail or password.') });
    return;
  }

  const token = createSession(db, user.id);
  await writeDb(db);

  sendJson(res, 200, {
    user: sanitizeUser(user, today),
    token,
  });

  return;
}

async function postAuthForgotPassword({ req, res, url, today, lang }) {
  const mail = getMailStatus();

  if (!mail.configured) {
    console.error(`Password reset unavailable: mail settings missing (${mail.missing.join(', ')}).`);
    sendJson(res, 503, {
      code: 'MAIL_NOT_CONFIGURED',
      error: tr(lang,
        'A jelszó-visszaállítás jelenleg nem érhető el, mert a szerveren nincs beállítva az e-mail-küldés. Próbáld újra később.',
        'Password reset is not available right now because e-mail sending is not set up on the server. Try again later.'),
    });
    return;
  }

  const body = await readJson(req);
  const email = normalizeEmail(body.email);

  if (!EMAIL_PATTERN.test(email)) {
    sendJson(res, 400, { error: tr(lang, 'Adj meg egy érvényes e-mail-címet.', 'Enter a valid e-mail address.') });
    return;
  }

  const ipKey = `forgot:${clientIp(req)}`;
  if (isLimited(RESET_REQUEST_MAX_PER_WINDOW, ipKey)) {
    tooManyAttempts(res, lang);
    return;
  }
  recordAttempt(ipKey);

  const db = await readDb();
  const user = db.users.find(item => item.email === email);
  const now = Date.now();
  const recentlySent =
    user?.passwordReset && now - user.passwordReset.requestedAt < RESET_RESEND_COOLDOWN_MS;

  if (user && !recentlySent) {
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    const codeHash = hashResetCode(user.id, code);

    user.passwordReset = { codeHash, requestedAt: now, expiresAt: now + RESET_CODE_TTL_MS, attempts: 0 };
    sendResetMail(user, code, lang).catch(error => {
      console.error('Password reset mail failed:', error.code || error.name);
      enqueue(() => withdrawResetCode(user.id, codeHash));
    });
  }

  await writeDb(db);
  sendJson(res, 202, { message: resetRequestedMessage(lang) });
  return;
}

async function postAuthResetPassword({ req, res, url, today, lang }) {
  const body = await readJson(req);
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');

  if (password.length < MIN_PASSWORD_LENGTH) {
    sendJson(res, 400, { error: tr(lang, `Az új jelszó legalább ${MIN_PASSWORD_LENGTH} karakter legyen.`, `The new password must be at least ${MIN_PASSWORD_LENGTH} characters.`) });
    return;
  }

  const db = await readDb();
  const user = db.users.find(item => item.email === email);
  const reset = user?.passwordReset;
  const now = Date.now();
  const failures = user?.resetFailures && now - user.resetFailures.since < 24 * 60 * 60 * 1000
    ? user.resetFailures
    : { count: 0, since: now };

  if (!reset || reset.expiresAt < now || reset.attempts >= RESET_MAX_ATTEMPTS ||
      failures.count >= RESET_MAX_FAILURES_PER_DAY) {
    sendJson(res, 400, { error: resetInvalidMessage(lang) });
    return;
  }

  if (!resetCodeMatches(user, body.code)) {
    reset.attempts += 1;
    user.resetFailures = { count: failures.count + 1, since: failures.since };
    if (reset.attempts >= RESET_MAX_ATTEMPTS) delete user.passwordReset;
    await writeDb(db);
    sendJson(res, 400, { error: resetInvalidMessage(lang) });
    return;
  }

  user.passwordHash = await hashPassword(password);
  delete user.passwordReset;
  delete user.resetFailures;
  db.sessions = (db.sessions || []).filter(session => session.userId !== user.id);
  await writeDb(db);

  sendJson(res, 200, { message: tr(lang, 'A jelszavad megváltozott. Jelentkezz be az új jelszóval.', 'Your password has been changed. Log in with the new password.') });
  return;
}

async function postAuthLogout({ req, res, url, today, lang }) {
  const token = getBearerToken(req);
  const db = await readDb();
  const session = findSession(db, token);

  if (session) {
    db.sessions = db.sessions.filter(item => item !== session);
    await writeDb(db);
  }

  res.writeHead(204, { 'Access-Control-Allow-Origin': '*' });
  res.end();
  return;
}

export const routes = [
  { methods: ['POST'], path: '/auth/register', handle: postAuthRegister },
  { methods: ['POST'], path: '/auth/login', handle: postAuthLogin },
  { methods: ['POST'], path: '/auth/forgot-password', handle: postAuthForgotPassword },
  { methods: ['POST'], path: '/auth/reset-password', handle: postAuthResetPassword },
  { methods: ['POST'], path: '/auth/logout', handle: postAuthLogout },
];
