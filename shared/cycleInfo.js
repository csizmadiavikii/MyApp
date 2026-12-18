import { daysBetween, startOfDay } from './dates.js';
import {
  DEFAULT_CYCLE_LENGTH,
  DEFAULT_PERIOD_LENGTH,
  LUTEAL_PHASE_LENGTH,
  MAX_CYCLE_LENGTH,
  MAX_PERIOD_LENGTH,
  MIN_CYCLE_LENGTH,
  phaseFor,
} from './cycleHistory.js';

export const MAX_LATE_DAYS = 7;

function isInRange(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

export function parseCycleDate(value) {
  if (!value) return null;
  const text = String(value).trim();
  const parts = text.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);

  if (parts) {
    const year = Number(parts[1]);
    const month = Number(parts[2]);
    const day = Number(parts[3]);
    const date = new Date(year, month - 1, day);
    const exists = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
    return exists ? date : null;
  }

  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : startOfDay(date);
}

export function getCycleSettings(profile) {
  const safeProfile = profile || {};
  const rawCycleLength = Math.round(Number(safeProfile.cycleLength));
  const cycleLength = isInRange(rawCycleLength, MIN_CYCLE_LENGTH, MAX_CYCLE_LENGTH)
    ? rawCycleLength
    : DEFAULT_CYCLE_LENGTH;

  let periodLength = Math.round(Number(safeProfile.periodLength));

  if (!isInRange(periodLength, 1, MAX_PERIOD_LENGTH)) {
    const start = parseCycleDate(safeProfile.lastPeriodStart);
    const end = parseCycleDate(safeProfile.lastPeriodEnd);
    const derivedLength = start && end ? daysBetween(start, end) + 1 : NaN;
    periodLength = isInRange(derivedLength, 1, MAX_PERIOD_LENGTH) ? derivedLength : DEFAULT_PERIOD_LENGTH;
  }

  return { cycleLength, periodLength };
}

export function computeCycleInfo(profile, targetDate = new Date(), now = targetDate) {
  const safeProfile = profile || {};
  const { cycleLength, periodLength } = getCycleSettings(safeProfile);
  const start = parseCycleDate(safeProfile.lastPeriodStart);
  const ovulationDay = cycleLength - LUTEAL_PHASE_LENGTH;

  if (!start) {
    return {
      hasCycleData: false,
      day: null,
      phaseKey: 'unknown',
      nextPeriodIn: null,
      nextOvulationIn: null,
      isLate: false,
      lateDays: 0,
      cycleLength,
      periodLength,
      ovulationDay,
    };
  }

  const diffDays = Math.max(0, daysBetween(start, targetDate));
  const overdueNow = daysBetween(start, now) >= cycleLength;
  const lateDays = overdueNow ? diffDays - cycleLength : -1;
  const isLate = lateDays >= 0;
  const day = isLate || overdueNow ? diffDays + 1 : (diffDays % cycleLength) + 1;
  const expectedPeriodStartIn = cycleLength - diffDays;
  const tooLate = lateDays > MAX_LATE_DAYS;
  const phaseKey = tooLate ? 'unknown' : isLate ? 'luteal' : phaseFor(day, cycleLength, periodLength);
  const promptKind = expectedPeriodStartIn <= 2 ? (expectedPeriodStartIn < 0 ? 'overdue' : 'soon') : null;

  return {
    hasCycleData: !tooLate,
    day,
    phaseKey,
    isLate,
    lateDays: Math.max(lateDays, 0),

    nextPeriodIn: isLate ? (lateDays ? -lateDays : 0) : cycleLength - day + 1,
    nextOvulationIn: isLate ? null : day <= ovulationDay ? ovulationDay - day : cycleLength - day + ovulationDay,
    expectedPeriodStartIn,
    ovulationDay,
    cycleLength,
    periodLength,
    daysSinceLastPeriodStart: diffDays + 1,
    periodPrompt: {
      shouldAsk: promptKind !== null,
      overdueDays: promptKind ? Math.max(-expectedPeriodStartIn, 0) : 0,
      kind: promptKind,
    },
  };
}
