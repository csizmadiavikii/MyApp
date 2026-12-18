import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCycleDate } from '../../shared/cycleInfo.js';
import { daysBetween } from '../../shared/dates.js';
import { LIMITS, MIN_PASSWORD_LENGTH } from '../../shared/rules.js';
import { hashPassword, requireUser, verifyPassword } from '../auth.js';
import { AVATAR_CONTENT_TYPES, AVATAR_DIR, AVATAR_TYPES, MAX_AVATAR_BODY_BYTES, MAX_AVATAR_BYTES } from '../config.js';
import { syncProfilePeriod } from '../cycle.js';
import { PRIVATE_DIR, PRIVATE_FILE, writeDb } from '../db.js';
import { SECURITY_HEADERS, readJson, sendJson } from '../http.js';
import { tr } from '../i18n.js';
import { buildRecommendation } from '../recommendation.js';
import { AI_CONSENT_VERSION, removeAvatarFiles, sanitizeUser } from '../users.js';
import { PROFILE_FIELDS, hasOwn, optionalNumber, text, validateCycleFields, validateProfileNumbers } from '../validation.js';

async function getMe({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  sendJson(res, 200, {
    user: sanitizeUser(auth.user, today),
    recommendation: buildRecommendation(auth.user, today, lang),
  });
  return;
}

async function putMeProfile({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req);
  const storedProfile = auth.user.profile || {};
  const sent = Object.fromEntries(
    Object.keys(PROFILE_FIELDS).filter(field => hasOwn(body, field)).map(field => [field, body[field]]),
  );

  if (hasOwn(sent, 'lastPeriodStart') && !hasOwn(sent, 'lastPeriodEnd')) {
    const newStart = parseCycleDate(sent.lastPeriodStart);
    const storedEnd = parseCycleDate(storedProfile.lastPeriodEnd);
    if (newStart && storedEnd && daysBetween(newStart, storedEnd) < 0) sent.lastPeriodEnd = '';
  }

  const merged = { ...storedProfile, ...sent };
  const fieldError = validateProfileNumbers(merged, lang, storedProfile)
    || validateCycleFields(merged, today, lang, storedProfile);

  if (fieldError) {
    sendJson(res, 400, { error: fieldError });
    return;
  }

  const nextName = text(body.name, LIMITS.userName);

  if (nextName) {
    auth.user.name = nextName;
  }

  const previousProfile = auth.user.profile || {};
  auth.user.profile = { ...previousProfile };
  for (const [field, value] of Object.entries(sent)) {
    const spec = PROFILE_FIELDS[field];
    auth.user.profile[field] = spec === 'number' ? optionalNumber(value) : text(value, spec);
  }
  auth.user.profile.updatedAt = new Date().toISOString();
  syncProfilePeriod(auth.user, previousProfile, auth.user.profile);
  auth.user.onboardingCompleted = true;

  await writeDb(auth.db);

  sendJson(res, 200, {
    user: sanitizeUser(auth.user, today),
    recommendation: buildRecommendation(auth.user, today, lang),
  });

  return;
}

async function putMeAiConsent({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req);
  if (typeof body.accepted !== 'boolean') {
    sendJson(res, 400, { error: tr(lang, 'Érvénytelen kérés.', 'Invalid request.') });
    return;
  }

  if (body.accepted) {
    auth.user.aiConsent = { version: AI_CONSENT_VERSION, acceptedAt: new Date().toISOString() };
  } else {
    delete auth.user.aiConsent;
  }
  await writeDb(auth.db);

  sendJson(res, 200, { user: sanitizeUser(auth.user, today) });
  return;
}

async function postMePassword({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req);
  const newPassword = String(body.newPassword || '');
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    sendJson(res, 400, { error: tr(lang, `Az új jelszó legalább ${MIN_PASSWORD_LENGTH} karakter legyen.`, `The new password must be at least ${MIN_PASSWORD_LENGTH} characters.`) });
    return;
  }

  if (!(await verifyPassword(String(body.currentPassword || ''), auth.user.passwordHash))) {
    sendJson(res, 403, { code: 'WRONG_PASSWORD', error: tr(lang, 'A jelenlegi jelszó hibás.', 'The current password is wrong.') });
    return;
  }

  auth.user.passwordHash = await hashPassword(newPassword);
  delete auth.user.passwordReset;
  auth.db.sessions = (auth.db.sessions || []).filter(
    session => session.userId !== auth.user.id || session === auth.session,
  );
  await writeDb(auth.db);

  sendJson(res, 200, { message: tr(lang, 'A jelszavad megváltozott.', 'Your password has been changed.') });
  return;
}

async function deleteMe({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req);
  if (!(await verifyPassword(String(body.password || ''), auth.user.passwordHash))) {
    sendJson(res, 403, { code: 'WRONG_PASSWORD', error: tr(lang, 'A jelszó hibás.', 'The password is wrong.') });
    return;
  }

  await removeAvatarFiles(auth.user.id);
  auth.db.users = auth.db.users.filter(user => user.id !== auth.user.id);
  auth.db.sessions = (auth.db.sessions || []).filter(session => session.userId !== auth.user.id);
  await writeDb(auth.db);
  res.writeHead(204, { 'Access-Control-Allow-Origin': '*', ...SECURITY_HEADERS });
  res.end();
  return;
}

async function putMeAvatar({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req, MAX_AVATAR_BODY_BYTES);
  const type = AVATAR_TYPES[body.mimeType];
  const image = Buffer.from(String(body.imageBase64 || ''), 'base64');

  if (!type) {
    sendJson(res, 400, { error: tr(lang, 'Csak JPEG vagy PNG kép tölthető fel.', 'Only JPEG or PNG images can be uploaded.') });
    return;
  }

  if (image.length > MAX_AVATAR_BYTES) {
    sendJson(res, 413, { error: tr(lang, 'A kép legfeljebb 2 MB lehet.', 'The image can be at most 2 MB.') });
    return;
  }

  if (!type.magic.every((byte, index) => image[index] === byte)) {
    sendJson(res, 400, { error: tr(lang, 'A fájl nem érvényes kép.', 'The file is not a valid image.') });
    return;
  }

  await mkdir(AVATAR_DIR, PRIVATE_DIR);
  await removeAvatarFiles(auth.user.id);
  const fileName = `${auth.user.id}.${type.ext}`;
  await writeFile(path.join(AVATAR_DIR, fileName), image, PRIVATE_FILE);

  auth.user.avatarFile = fileName;
  auth.user.avatarUpdatedAt = Date.now();
  await writeDb(auth.db);

  sendJson(res, 200, { user: sanitizeUser(auth.user, today) });

  return;
}

async function deleteMeAvatar({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  await removeAvatarFiles(auth.user.id);
  delete auth.user.avatarFile;
  delete auth.user.avatarUpdatedAt;
  await writeDb(auth.db);

  sendJson(res, 200, { user: sanitizeUser(auth.user, today) });

  return;
}

async function getAvatarsFile({ req, res, url, today, lang, params }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  try {
    const [, userId, ext] = params;
    if (userId !== auth.user.id) throw new Error('not the owner');
    const image = await readFile(path.join(AVATAR_DIR, `${userId}.${ext}`));
    res.writeHead(200, {
      'Content-Type': AVATAR_CONTENT_TYPES[ext],
      'Cache-Control': 'private, no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(image);
  } catch {
    sendJson(res, 404, { error: tr(lang, 'Nem található.', 'Not found.') });
  }

  return;
}

export const routes = [
  { methods: ['GET'], path: '/me', handle: getMe },
  { methods: ['PUT', 'PATCH'], path: '/me/profile', handle: putMeProfile },
  { methods: ['PUT'], path: '/me/ai-consent', handle: putMeAiConsent },
  { methods: ['POST'], path: '/me/password', handle: postMePassword },
  { methods: ['DELETE'], path: '/me', handle: deleteMe },
  { methods: ['PUT'], path: '/me/avatar', handle: putMeAvatar },
  { methods: ['DELETE'], path: '/me/avatar', handle: deleteMeAvatar },
  { methods: ['GET'], pattern: /^\/avatars\/([0-9a-f-]+)\.(jpg|png)$/, handle: getAvatarsFile },
];
