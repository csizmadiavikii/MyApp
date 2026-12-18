import { getCurrentLocale, tr } from '../i18n/translate';
import { daysBetween, startOfDay, toDayKey, workoutDayKey } from './dates';
import { MIN_CYCLE_LENGTH, getPhaseOnDate } from '../../../shared/cycleHistory';
import {
  computeCycleInfo as computeSharedCycleInfo,
  getCycleSettings,
  parseCycleDate,
} from '../../../shared/cycleInfo';

export { getCycleSettings };

function computeCycleInfo(profile, targetDate, now = new Date()) {
  const cycle = computeSharedCycleInfo(profile, targetDate, now);
  if (!cycle.periodPrompt) return cycle;
  const { kind, ...prompt } = cycle.periodPrompt;
  return {
    ...cycle,
    periodPrompt: { ...prompt, text: kind ? tr(`cycle.periodPrompt.${kind}`) : '' },
  };
}

export function getCycleInfo(profile, targetDate = new Date(), now = new Date()) {
  const cycle = computeCycleInfo(profile, targetDate, now);
  const texts = `cycle.phases.${!cycle.hasCycleData && cycle.isLate ? 'late' : cycle.phaseKey}`;
  return {
    ...cycle,
    phase: tr(`${texts}.name`),
    energy: tr(`${texts}.energy`),
    workout: tr(`${texts}.workout`),
    tip: tr(`${texts}.tip`),
    nutrition: tr(`${texts}.nutrition`),
  };
}

export function getPhasePlan(phaseKey) {
  const key = ['menstrual', 'follicular', 'ovulation', 'luteal'].includes(phaseKey)
    ? phaseKey
    : 'unknown';
  return {
    intensity: tr(`cycle.plans.${key}.intensity`),
    workouts: tr(`cycle.plans.${key}.workouts`).split('|'),
    avoid: tr(`cycle.plans.${key}.avoid`),
    message: tr(`cycle.plans.${key}.message`),
  };
}

export function getCyclePredictions(profile = {}) {
  const cycle = getCycleInfo(profile);

  if (!cycle.hasCycleData) {
    return [
      { label: tr('cycle.predictions.nextPeriod'), value: '-' },
      { label: tr('cycle.predictions.ovulation'), value: '-' },
      { label: tr('cycle.predictions.pmsWindow'), value: '-' },
      { label: tr('cycle.predictions.energyTrend'), value: tr('cycle.predictions.needsData') },
    ];
  }

  const pmsValue = cycle.nextPeriodIn <= 5
    ? tr('cycle.predictions.pmsNow')
    : tr('cycle.predictions.pmsWindowValue', { from: cycle.nextPeriodIn - 5, to: cycle.nextPeriodIn - 1 });

  return [
    { label: tr('cycle.predictions.nextPeriod'), value: formatDaysUntil(cycle.nextPeriodIn) },
    { label: tr('cycle.predictions.ovulation'), value: formatOvulationCountdown(cycle) },
    { label: tr('cycle.predictions.pmsWindow'), value: pmsValue },
    { label: tr('cycle.predictions.energyTrend'), value: cycle.energy },
  ];
}

export function getFullCycleCalendarDays(profile) {
  return Array.from({ length: getCycleSettings(profile).cycleLength }, (_, index) => {
    const date = addDays(new Date(), index);
    const cycle = getCycleInfo(profile, date);

    return {
      id: date.toISOString(),
      date,
      dayLabel: date.toLocaleDateString(getCurrentLocale(), { weekday: 'short' }),
      dateLabel: date.getDate(),
      cycleDay: cycle.day,
      phase: cycle.phase,
      phaseKey: cycle.phaseKey,
    };
  });
}

function isLowEnergy(checkIn) {
  const energy = Number(checkIn?.energy);
  return energy >= 1 && energy <= 2;
}

export function getCyclePhaseOnDate(profile, periodHistory = [], date, now = new Date()) {
  return getPhaseOnDate({
    history: periodHistory.map(period => ({ start: parseDate(period.start), end: parseDate(period.end) })),
    currentStart: parseDate(profile?.lastPeriodStart),
    date,
    periodLength: getCycleSettings(profile).periodLength,
    currentPhase: day => {
      const cycle = computeCycleInfo(profile, day, now);
      return { phaseKey: cycle.phaseKey, day: cycle.day };
    },
  });
}

function workoutDay(workout) {
  const key = workoutDayKey(workout);
  return key ? parseDate(key) : null;
}

function countOvulationWorkouts(profile, workouts, periodHistory) {
  return workouts.filter(workout => {
    const date = workoutDay(workout);
    return date && getCyclePhaseOnDate(profile, periodHistory, date).phaseKey === 'ovulation';
  }).length;
}

export function getLunaInsight(profile = {}, checkIns = [], workouts = [], periodHistory = []) {
  const cycle = getCycleInfo(profile);

  if (!cycle.hasCycleData) {
    return tr('cycle.insight.noData');
  }

  const lowEnergyCount = checkIns.filter(isLowEnergy).length;
  const ovulationWorkouts = countOvulationWorkouts(profile, workouts, periodHistory);

  if (lowEnergyCount >= 2) {
    return tr('cycle.insight.lowEnergy', { count: lowEnergyCount });
  }

  if (ovulationWorkouts > 0) {
    return tr('cycle.insight.ovulationWorkouts', { count: ovulationWorkouts });
  }

  if (cycle.phaseKey === 'luteal') {
    return tr('cycle.insight.luteal');
  }

  if (cycle.phaseKey === 'ovulation') {
    return tr('cycle.insight.ovulation');
  }

  return tr('cycle.insight.cycleDay', { day: cycle.day });
}

export function getCyclePerformanceInsights(workouts = [], profile = {}, checkIns = [], periodHistory = []) {
  const hasWorkouts = workouts.length > 0;
  const hasCheckIns = checkIns.length > 0;

  if (!getCycleInfo(profile).hasCycleData) {
    return [
      tr('cycle.performance.noCycle'),
      tr('cycle.performance.noCycleHint'),
    ];
  }

  const lowEnergyLuteal = checkIns.filter(
    item => isLowEnergy(item) && getCyclePhaseOnDate(profile, periodHistory, parseDate(item.date)).phaseKey === 'luteal',
  ).length;

  return [
    hasWorkouts
      ? tr('cycle.performance.ovulationWorkouts', { count: countOvulationWorkouts(profile, workouts, periodHistory) })
      : tr('cycle.performance.noWorkouts'),
    hasCheckIns
      ? tr('cycle.performance.lutealLowEnergy', { count: lowEnergyLuteal })
      : tr('cycle.performance.noCheckIns'),
  ];
}

export function parseDate(value) {
  return parseCycleDate(value);
}

export function getPeriodSaveKind(profile, start) {
  const latest = parseDate(profile?.lastPeriodStart);
  if (!latest) return 'new';
  const gap = daysBetween(latest, start);
  if (gap === 0) return 'update';
  if (gap >= MIN_CYCLE_LENGTH) return 'new';
  if (gap <= -MIN_CYCLE_LENGTH) return 'locked';
  return 'confirm';
}

export function addDays(date, days) {
  const result = startOfDay(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function toLocalDateKey(date = new Date()) {
  return toDayKey(date);
}

export function formatShortDate(date) {
  return date.toLocaleDateString(getCurrentLocale(), { month: 'short', day: 'numeric' });
}

export function formatDaysUntil(days, { compact = false } = {}) {
  if (days === null || days === undefined) return '-';
  if (days < 0) return tr('cycle.countdown.lateBy', { count: -days });
  if (days === 0) return tr('cycle.countdown.today');
  if (days === 1) return tr('cycle.countdown.tomorrow');
  return tr(compact ? 'cycle.countdown.days' : 'cycle.countdown.inDays', { count: days });
}

export function getOvulationOffset(cycle) {
  if (!cycle?.hasCycleData) return null;
  if (cycle.phaseKey === 'ovulation') return cycle.ovulationDay - cycle.day;
  return cycle.nextOvulationIn;
}

export function formatOvulationCountdown(cycle, options) {
  const offset = getOvulationOffset(cycle);
  if (offset !== null && offset < 0) return tr('cycle.countdown.yesterdayWas');
  return formatDaysUntil(offset, options);
}
