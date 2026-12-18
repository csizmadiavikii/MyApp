import crypto from 'node:crypto';
import { sortWorkoutsNewestFirst } from '../../shared/dates.js';
import { requireUser } from '../auth.js';
import { writeDb } from '../db.js';
import { readJson, sendJson } from '../http.js';
import { tr } from '../i18n.js';
import { buildRecommendation } from '../recommendation.js';
import { sanitizeUser } from '../users.js';
import { normalizeWorkout, validateWorkout } from '../validation.js';

async function getRecommendation({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  sendJson(res, 200, { recommendation: buildRecommendation(auth.user, today, lang) });
  return;
}

async function getWorkouts({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const workouts = sortWorkoutsNewestFirst(auth.user.workouts || []);

  sendJson(res, 200, { workouts });
  return;
}

async function postWorkout({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req);
  const workoutError = validateWorkout(body, lang);

  if (workoutError) {
    sendJson(res, 400, { error: workoutError });
    return;
  }

  auth.user.workouts = auth.user.workouts || [];

  const duplicate = body.client_id &&
    auth.user.workouts.find(item => item.client_id === String(body.client_id));

  if (duplicate) {
    const { id, user_id: userId, savedAt, updatedAt, ...stored } = duplicate;
    const next = normalizeWorkout(body);

    if (JSON.stringify(next) !== JSON.stringify(stored)) {
      const updated = { ...next, id, user_id: userId, savedAt, updatedAt: new Date().toISOString() };
      auth.user.workouts = auth.user.workouts.map(item => (item === duplicate ? updated : item));
      await writeDb(auth.db);
    }

    sendJson(res, 200, {
      workout: auth.user.workouts.find(item => item.id === id),
      user: sanitizeUser(auth.user, today),
      recommendation: buildRecommendation(auth.user, today, lang),
    });
    return;
  }

  const workout = {
    ...normalizeWorkout(body),
    id: crypto.randomUUID(),
    user_id: auth.user.id,
    savedAt: new Date().toISOString(),
  };

  auth.user.workouts.push(workout);

  await writeDb(auth.db);

  sendJson(res, 201, {
    workout,
    user: sanitizeUser(auth.user, today),
    recommendation: buildRecommendation(auth.user, today, lang),
  });

  return;
}

async function deleteWorkoutsId({ req, res, url, today, lang, params }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  let workoutId;
  try {
    workoutId = decodeURIComponent(params[1]);
  } catch {
    workoutId = null;                                           
  }
  const workouts = auth.user.workouts || [];
  const remaining = workouts.filter(item => item.id !== workoutId);

  if (remaining.length === workouts.length) {
    sendJson(res, 404, { error: tr(lang, 'Az edzés nem található.', 'Workout not found.') });
    return;
  }

  auth.user.workouts = remaining;
  await writeDb(auth.db);

  sendJson(res, 200, {
    user: sanitizeUser(auth.user, today),
    recommendation: buildRecommendation(auth.user, today, lang),
  });

  return;
}

export const routes = [
  { methods: ['GET'], path: '/recommendation', handle: getRecommendation },
  { methods: ['GET'], path: '/workouts', handle: getWorkouts },
  { methods: ['POST'], path: '/workout', handle: postWorkout },
  { methods: ['DELETE'], pattern: /^\/workouts\/([^/]+)$/, handle: deleteWorkoutsId },
];
