import { validateCycleFields } from './validation.js';
import { MIN_CYCLE_LENGTH, getPhaseOnDate } from '../shared/cycleHistory.js';
import { computeCycleInfo, getCycleSettings, parseCycleDate } from '../shared/cycleInfo.js';
import { daysBetween } from '../shared/dates.js';
import { toLocalDateKey } from './progress.js';
import { tr } from './i18n.js';

export const PHASE_TEXTS = {
  unknown: {
    phase: 'Nincs megadva',
    workout: 'Add meg az utolsó menstruáció kezdetét a pontos ciklus-alapú ajánláshoz.',
    nutrition: 'A táplálkozási tippek a ciklusfázis alapján jelennek meg.',
  },
  late: {
    phase: 'Késik a menstruáció',
    workout: 'Erősítsd meg a menstruáció kezdetét; addig közepes vagy könnyű intenzitás.',
    nutrition: 'rendszeres étkezés, elég folyadék',
  },
  menstrual: {
    phase: 'Menstruációs fázis',
    workout: 'séta, jóga, mobilitás vagy könnyű súlyzós edzés',
    nutrition: 'vasban gazdag ételek, folyadékbevitel',
  },
  ovulation: {
    phase: 'Ovuláció',
    workout: 'erőfejlesztés, intenzívebb edzés vagy alsótest',
    nutrition: 'fehérje, minőségi szénhidrát, folyadék',
  },
  follicular: {
    phase: 'Follikuláris fázis',
    workout: 'erősítő edzés, HIIT vagy új PR kísérlet',
    nutrition: 'magasabb szénhidrát-tolerancia, edzés körüli energia',
  },
  luteal: {
    phase: 'Luteális fázis',
    workout: 'közepes intenzitás, több regeneráció',
    nutrition: 'több fehérje, magnézium, rost',
  },
};

export const PERIOD_PROMPT_TEXTS = {
  overdue: 'A becsült menstruáció időpontja elmúlt. Megérkezett a menstruációd?',
  soon: 'Hamarosan várható a menstruációd. Megérkezett már?',
};

export function getCycleInfo(profile, targetDate = new Date(), now = targetDate) {
  const cycle = computeCycleInfo(profile, targetDate, now);
  const texts = PHASE_TEXTS[!cycle.hasCycleData && cycle.isLate ? 'late' : cycle.phaseKey];
  if (!cycle.periodPrompt) return { ...cycle, ...texts };
  const { kind, ...prompt } = cycle.periodPrompt;
  return { ...cycle, ...texts, periodPrompt: { ...prompt, text: kind ? PERIOD_PROMPT_TEXTS[kind] : '' } };
}

export function getPeriodHistory(user) {
  const profile = user.profile || {};
  const recorded = [
    { start: profile.lastPeriodStart, end: profile.lastPeriodEnd },
    ...(user.cycleStarts || []).flatMap(item => [
      { start: item.date, end: item.endDate },
      { start: item.previousStart, end: '' },
    ]),
  ];
  const byDay = new Map();
  for (const item of recorded) {
    const start = parseCycleDate(item.start);
    if (!start) continue;
    const end = parseCycleDate(item.end);
    const key = toLocalDateKey(start);
    if (!byDay.get(key)?.end) byDay.set(key, { start, end });
  }
  return [...byDay.values()].sort((a, b) => a.start - b.start);
}

export function getCycleOnDate(user, date, today) {
  const profile = user.profile || {};
  let current = null;
  const result = getPhaseOnDate({
    history: getPeriodHistory(user),
    currentStart: parseCycleDate(profile.lastPeriodStart),
    date,
    periodLength: getCycleSettings(profile).periodLength,
    currentPhase: day => {
      current = getCycleInfo(profile, day, today);
      return { phaseKey: current.phaseKey, day: current.day };
    },
  });
  return current || { ...result, phase: PHASE_TEXTS[result.phaseKey].phase };
}

export function sameCycleDay(a, b) {
  const left = parseCycleDate(a);
  const right = parseCycleDate(b);
  return Boolean(left && right && daysBetween(left, right) === 0);
}

export function savePeriod(user, body, today, lang) {
  const date = String(body.date || toLocalDateKey(today));
  const endDate = body.endDate ? String(body.endDate) : '';
  const dateError = validateCycleFields({ lastPeriodStart: date, lastPeriodEnd: endDate }, today, lang);
  if (dateError) return { status: 400, error: dateError };

  const profile = user.profile || {};
  const start = parseCycleDate(date);
  const latest = parseCycleDate(profile.lastPeriodStart);
  const latestEnd = parseCycleDate(profile.lastPeriodEnd);
  const gap = latest ? daysBetween(latest, start) : Infinity;
  const canAddNew = gap > 0 && (!latestEnd || daysBetween(latestEnd, start) > 0);
  let mode;

  if (gap >= MIN_CYCLE_LENGTH) {
    mode = 'new';
  } else if (gap === 0) {
    mode = 'update';
  } else if (gap <= -MIN_CYCLE_LENGTH) {
    return {
      status: 400,
      error: tr(lang,
        'Korábbi menstruációt innen nem lehet módosítani, csak a legutóbbit.',
        'Earlier periods can’t be changed here, only the latest one.'),
    };
  } else if (body.action === 'replace') {
    mode = 'update';
  } else if (body.action === 'new') {
    if (!canAddNew) {
      return {
        status: 400,
        error: tr(lang,
          'Új menstruációként csak a legutóbbi vége utáni dátum menthető.',
          'Only a date after the latest period ended can be saved as a new period.'),
      };
    }
    mode = 'new';
  } else {
    return {
      status: 409,
      error: tr(lang,
        'Ez a dátum közel van a legutóbbi menstruációhoz. Válaszd ki, mit szeretnél.',
        'This date is close to your latest period. Choose what you want to do.'),
      extra: {
        code: 'confirm_required',
        latest: { start: profile.lastPeriodStart, end: profile.lastPeriodEnd || '' },
        canAddNew,
      },
    };
  }

  const entries = user.cycleStarts || [];
  const now = new Date().toISOString();
  const latestIndex = latest ? entries.findIndex(item => sameCycleDay(item.date, profile.lastPeriodStart)) : -1;

  if (mode === 'update') {
    const current = entries[latestIndex];
    const unchanged =
      current &&
      current.date === date &&
      (current.endDate || '') === endDate &&
      (profile.lastPeriodEnd || '') === endDate;
    if (unchanged) return { status: 200, changed: false };

    user.cycleStarts = latestIndex >= 0
      ? entries.map((item, index) => (index === latestIndex ? { ...item, date, endDate, updatedAt: now } : item))
      : [{ date, endDate, previousStart: '', confirmedAt: now }, ...entries];
  } else {
    user.cycleStarts = [{ date, endDate, previousStart: profile.lastPeriodStart || '', confirmedAt: now }, ...entries];
  }

  user.profile = { ...profile, lastPeriodStart: date, lastPeriodEnd: endDate, updatedAt: now };
  return { status: 200, changed: true };
}

export function syncProfilePeriod(user, previous, next) {
  const oldStart = parseCycleDate(previous.lastPeriodStart);
  const newStart = parseCycleDate(next.lastPeriodStart);
  if (!oldStart || !newStart) return;

  const date = next.lastPeriodStart;
  const endDate = next.lastPeriodEnd || '';
  const entries = user.cycleStarts || [];
  const now = new Date().toISOString();

  if (daysBetween(oldStart, newStart) >= MIN_CYCLE_LENGTH) {
    user.cycleStarts = [{ date, endDate, previousStart: previous.lastPeriodStart, confirmedAt: now }, ...entries];
    return;
  }

  const latestIndex = entries.findIndex(item => sameCycleDay(item.date, previous.lastPeriodStart));
  const latest = entries[latestIndex];
  if (!latest || (latest.date === date && (latest.endDate || '') === endDate)) return;
  user.cycleStarts = entries.map((item, index) => (index === latestIndex ? { ...item, date, endDate, updatedAt: now } : item));
}
