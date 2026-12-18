import { parseCycleDate } from '../../shared/cycleInfo.js';
import { daysBetween } from '../../shared/dates.js';
import { requireUser } from '../auth.js';
import { getCycleInfo, getCycleOnDate, savePeriod } from '../cycle.js';
import { writeDb } from '../db.js';
import { readJson, sendJson } from '../http.js';
import { localizeCycle, tr } from '../i18n.js';
import { toLocalDateKey } from '../progress.js';
import { buildRecommendation } from '../recommendation.js';
import { sanitizeUser } from '../users.js';
import { isBlank, isWholeNumberInRange, optionalNumber, sleepQualityToHours, text, textList } from '../validation.js';

async function postCycleCheckin({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req);
  const date = String(body.date || toLocalDateKey(today));
  const checkInDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date)) ? parseCycleDate(date) : null;
  const has = field => Object.prototype.hasOwnProperty.call(body, field);

  if (!checkInDate || daysBetween(today, checkInDate) > 0) {
    sendJson(res, 400, { error: tr(lang, 'Érvénytelen vagy jövőbeli check-in dátum.', 'Invalid or future check-in date.') });
    return;
  }

  for (const field of ['energy', 'mood', 'sleepQuality']) {
    if (has(field) && !isBlank(body[field]) && !isWholeNumberInRange(optionalNumber(body[field]), 1, 5)) {
      sendJson(res, 400, { error: tr(lang, 'Az értékelés 1 és 5 között lehet.', 'Ratings must be between 1 and 5.') });
      return;
    }
  }

  const cycle = getCycleOnDate(auth.user, checkInDate, today);
  const isToday = date === toLocalDateKey(today);
  const previous = (auth.user.cycleCheckIns || []).find(item => item.date === date) || {};

  const checkIn = {
    symptoms: [],
    pmsSymptoms: [],
    sleepQuality: null,
    mood: null,
    energy: null,
    feeling: '',
    hasSoreness: false,
    notes: '',
    ...previous,
    id: `${date}-${auth.user.id}`,
    date,
    phase: cycle.phase,
    phaseKey: cycle.phaseKey,
    cycleDay: cycle.day,
    ...(has('symptoms') && { symptoms: textList(body.symptoms) }),
    ...(has('pmsSymptoms') && { pmsSymptoms: textList(body.pmsSymptoms) }),
    ...(has('sleepQuality') && { sleepQuality: optionalNumber(body.sleepQuality) }),
    ...(has('mood') && { mood: optionalNumber(body.mood) }),
    ...(has('energy') && { energy: optionalNumber(body.energy) }),
    ...(has('feeling') && { feeling: text(body.feeling, 100) }),
    ...(has('hasSoreness') && { hasSoreness: Boolean(body.hasSoreness) }),
    ...(has('notes') && { notes: text(body.notes, 1000) }),
    source: ['home', 'cycle'].includes(body.source) ? body.source : previous.source || 'cycle',
    createdAt: previous.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  auth.user.cycleCheckIns = (auth.user.cycleCheckIns || []).filter(
    item => item.date !== date,
  );
  auth.user.cycleCheckIns.unshift(checkIn);

  auth.user.profile = !isToday ? auth.user.profile : {
    ...(auth.user.profile || {}),
    ...(has('energy') && checkIn.energy ? { energy: checkIn.energy } : {}),
    ...(has('sleepQuality') && checkIn.sleepQuality
      ? { sleepHours: sleepQualityToHours(checkIn.sleepQuality) }
      : {}),
    ...(has('feeling') ? { lastFeeling: checkIn.feeling } : {}),
    updatedAt: new Date().toISOString(),
  };

  await writeDb(auth.db);

  sendJson(res, 200, {
    user: sanitizeUser(auth.user, today),
    recommendation: buildRecommendation(auth.user, today, lang),
    checkIn,
  });

  return;
}

async function postCyclePeriodStart({ req, res, url, today, lang }) {
  const auth = await requireUser(req, res);
  if (!auth) return;

  const body = await readJson(req);
  const result = savePeriod(auth.user, body, today, lang);

  if (result.status !== 200) {
    sendJson(res, result.status, { error: result.error, ...result.extra });
    return;
  }

  if (result.changed) await writeDb(auth.db);

  sendJson(res, 200, {
    user: sanitizeUser(auth.user, today),
    recommendation: buildRecommendation(auth.user, today, lang),
    cycle: localizeCycle(getCycleInfo(auth.user.profile, today), lang),
  });

  return;
}

export const routes = [
  { methods: ['POST'], path: '/cycle/checkin', handle: postCycleCheckin },
  { methods: ['POST'], path: '/cycle/period-start', handle: postCyclePeriodStart },
];
