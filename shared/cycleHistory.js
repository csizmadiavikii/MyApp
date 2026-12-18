import { daysBetween, startOfDay } from './dates.js';

export const DEFAULT_CYCLE_LENGTH = 28;
export const DEFAULT_PERIOD_LENGTH = 5;
export const MIN_CYCLE_LENGTH = 21;
export const MAX_CYCLE_LENGTH = 45;
export const MAX_PERIOD_LENGTH = 10;

export const LUTEAL_PHASE_LENGTH = 14;

const UNKNOWN = { phaseKey: 'unknown', day: null };

export function phaseFor(day, cycleLength, periodLength) {
  const ovulationDay = cycleLength - LUTEAL_PHASE_LENGTH;
  if (day <= periodLength) return 'menstrual';
  if (Math.abs(day - ovulationDay) <= 1) return 'ovulation';
  if (day < ovulationDay) return 'follicular';
  return 'luteal';
}

export function getPhaseOnDate({ history = [], currentStart, date, periodLength, currentPhase }) {
  if (!currentStart || !date) return UNKNOWN;
  if (daysBetween(currentStart, date) >= 0) return currentPhase(date);

  const byDay = new Map();
  for (const period of history) {
    if (!period?.start || daysBetween(period.start, currentStart) <= 0) continue;
    const key = startOfDay(period.start).getTime();

    if (!byDay.get(key)?.end) byDay.set(key, period);
  }
  const earlier = [...byDay.values()].sort((a, b) => a.start - b.start);

  let index = -1;
  earlier.forEach((period, i) => {
    if (daysBetween(period.start, date) >= 0) index = i;
  });
  if (index < 0) return UNKNOWN;

  const { start, end } = earlier[index];
  const nextStart = earlier[index + 1]?.start || currentStart;
  const cycleLength = daysBetween(start, nextStart);
  if (cycleLength < MIN_CYCLE_LENGTH || cycleLength > MAX_CYCLE_LENGTH) return UNKNOWN;

  const day = daysBetween(start, date) + 1;
  const recordedLength = end ? daysBetween(start, end) + 1 : NaN;
  const length = recordedLength >= 1 && recordedLength <= MAX_PERIOD_LENGTH ? recordedLength : periodLength;
  return { phaseKey: phaseFor(day, cycleLength, length), day, cycleLength };
}
