import { LIMITS, PROFILE_RANGES } from '../shared/rules.js';
import { MAX_CYCLE_LENGTH, MAX_PERIOD_LENGTH, MIN_CYCLE_LENGTH } from '../shared/cycleHistory.js';
import { daysBetween } from '../shared/dates.js';
import { isCalendarDateKey } from './progress.js';
import { parseCycleDate } from '../shared/cycleInfo.js';
import { tr } from './i18n.js';

export function text(value, maxLength = 200) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).trim().slice(0, maxLength);
}

export function textList(value, maxItems = 20, maxLength = 60) {
  return Array.isArray(value) ? value.slice(0, maxItems).map(item => text(item, maxLength)).filter(Boolean) : [];
}

export function isBlank(value) {
  return value === '' || value === null || value === undefined;
}

export function toNumber(value) {
  return Number(typeof value === 'string' ? value.trim().replace(',', '.') : value);
}

export function asNumber(value, fallback = 0) {
  if (isBlank(value)) return fallback;
  const number = toNumber(value);
  return Number.isFinite(number) ? number : fallback;
}

export function optionalNumber(value) {
  if (isBlank(value)) return null;
  const number = toNumber(value);
  return Number.isFinite(number) ? number : null;
}

export function sleepQualityToHours(value) {
  const quality = asNumber(value, 3);
  const hoursByQuality = {
    1: 4.5,
    2: 5.5,
    3: 7,
    4: 8,
    5: 8.5,
  };

  return hoursByQuality[Math.max(1, Math.min(5, Math.round(quality)))] || 7;
}

export function isInRange(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

export const PROFILE_FIELDS = {
  weight: 'number',
  height: 'number',
  age: 'number',
  goal: 100,
  trainingDays: 'number',
  experience: 100,
  equipment: 100,
  preferredDuration: 'number',
  sleepHours: 'number',
  energy: 'number',
  soreness: 200,
  limitations: 500,
  lastPeriodStart: 20,
  lastPeriodEnd: 20,
  cycleLength: 'number',
  periodLength: 'number',
};

export function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

const PROFILE_NUMBER_LABELS = {
  weight: ['testsúly (kg)', 'weight (kg)'],
  height: ['magasság (cm)', 'height (cm)'],
  age: ['életkor', 'age'],
  trainingDays: ['heti edzésnapok', 'training days per week'],
  preferredDuration: ['edzés hossza (perc)', 'workout length (min)'],
  sleepHours: ['alvás (óra)', 'sleep (hours)'],
  energy: ['energiaszint', 'energy level'],
};
export const PROFILE_NUMBER_RANGES = Object.fromEntries(
  Object.entries(PROFILE_NUMBER_LABELS).map(([field, label]) => [field, { ...PROFILE_RANGES[field], label }]),
);

export function isUnchanged(body, previous, field) {
  const stored = optionalNumber(previous?.[field]);
  return stored !== null && optionalNumber(body[field]) === stored;
}

export function validateProfileNumbers(body, lang = 'hu', previous = {}) {
  for (const [field, { min, max, label: [hu, en] }] of Object.entries(PROFILE_NUMBER_RANGES)) {
    if (isBlank(body[field]) || isUnchanged(body, previous, field)) continue;
    const value = optionalNumber(body[field]);
    if (!isInRange(value, min, max)) {
      return tr(lang,
        `Érvénytelen érték (${hu}): ${min} és ${max} között lehet.`,
        `Invalid value (${en}): must be between ${min} and ${max}.`);
    }
  }

  return null;
}

export function isWholeNumberInRange(value, min, max) {
  return Number.isInteger(value) && isInRange(value, min, max);
}

export function validateCycleFields(body, today = new Date(), lang = 'hu', previous = {}) {
  const cycleLength = optionalNumber(body.cycleLength);
  const periodLength = optionalNumber(body.periodLength);
  const changed = field => !isBlank(body[field]) && !isUnchanged(body, previous, field);

  if (changed('cycleLength') && !isWholeNumberInRange(cycleLength, MIN_CYCLE_LENGTH, MAX_CYCLE_LENGTH)) {
    return tr(lang,
      `A ciklushossz ${MIN_CYCLE_LENGTH} és ${MAX_CYCLE_LENGTH} nap között lehet.`,
      `Cycle length must be between ${MIN_CYCLE_LENGTH} and ${MAX_CYCLE_LENGTH} days.`);
  }

  if (changed('periodLength') && !isWholeNumberInRange(periodLength, 1, MAX_PERIOD_LENGTH)) {
    return tr(lang,
      `A menstruáció hossza 1 és ${MAX_PERIOD_LENGTH} nap között lehet.`,
      `Period length must be between 1 and ${MAX_PERIOD_LENGTH} days.`);
  }

  const dates = {};

  for (const [field, label, labelEn] of [
    ['lastPeriodStart', 'menstruáció kezdete', 'period start'],
    ['lastPeriodEnd', 'menstruáció vége', 'period end'],
  ]) {
    if (!body[field]) continue;
    const date = parseCycleDate(body[field]);

    if (!date) {
      return tr(lang,
        `Érvénytelen dátum (${label}). Formátum: ÉÉÉÉ.HH.NN`,
        `Invalid date (${labelEn}). Format: YYYY.MM.DD`);
    }

    if (daysBetween(today, date) > 0) {
      return tr(lang,
        `A ${label} nem lehet jövőbeli dátum.`,
        `The ${labelEn} cannot be in the future.`);
    }

    dates[field] = date;
  }

  if (dates.lastPeriodStart && dates.lastPeriodEnd && daysBetween(dates.lastPeriodStart, dates.lastPeriodEnd) < 0) {
    return tr(lang,
      'A menstruáció vége nem lehet korábbi, mint a kezdete.',
      'The period end cannot be earlier than its start.');
  }

  return null;
}

export const MAX_WORKOUT_MINUTES = LIMITS.maxWorkoutMinutes;
export const MAX_EXERCISES = LIMITS.maxExercises;
export const MAX_SETS = LIMITS.maxSets;
export const MAX_CLIENT_ID_LENGTH = 100;
export const MAX_REPS_PER_SET = LIMITS.maxRepsPerSet;
export const FUTURE_TOLERANCE_MS = LIMITS.futureToleranceMinutes * 60 * 1000;

export function isValidTime(value) {
  return !Number.isNaN(new Date(value).getTime());
}

export function validateWorkout(body, lang = 'hu') {
  if (!isBlank(body.client_id) && String(body.client_id).length > MAX_CLIENT_ID_LENGTH) {
    return tr(lang, 'Érvénytelen edzésazonosító.', 'Invalid workout id.');
  }

  if (!isBlank(body.duration) && !isInRange(optionalNumber(body.duration), 0, MAX_WORKOUT_MINUTES)) {
    return tr(lang, `Az edzés hossza 0 és ${MAX_WORKOUT_MINUTES} perc között lehet.`, `Workout length must be between 0 and ${MAX_WORKOUT_MINUTES} minutes.`);
  }

  for (const field of ['date', 'start_time', 'end_time']) {
    if (!isBlank(body[field]) && !isValidTime(body[field])) return tr(lang, 'Érvénytelen időpont.', 'Invalid time.');
  }

  const latestAllowed = Date.now() + FUTURE_TOLERANCE_MS;
  for (const field of ['date', 'start_time', 'end_time']) {
    if (!isBlank(body[field]) && new Date(body[field]).getTime() > latestAllowed) {
      return tr(lang, 'Az edzés időpontja nem lehet a jövőben.', 'The workout time cannot be in the future.');
    }
  }

  if (!isBlank(body.start_time) && !isBlank(body.end_time) &&
      new Date(body.end_time) < new Date(body.start_time)) {
    return tr(lang, 'Az edzés vége nem lehet korábban, mint a kezdete.', 'The workout cannot end before it starts.');
  }

  if (!isBlank(body.workout_score) && !isInRange(optionalNumber(body.workout_score), 0, 100)) {
    return tr(lang, 'Az edzés pontszáma 0 és 100 között lehet.', 'The workout score must be between 0 and 100.');
  }

  if (body.exercises === undefined) return null;
  if (!Array.isArray(body.exercises) || body.exercises.length > MAX_EXERCISES) {
    return tr(lang, 'Érvénytelen gyakorlatlista.', 'Invalid exercise list.');
  }

  for (const exercise of body.exercises) {
    if (!exercise || typeof exercise !== 'object') return tr(lang, 'Érvénytelen gyakorlat.', 'Invalid exercise.');
    if (!isBlank(exercise.effort) && !isWholeNumberInRange(optionalNumber(exercise.effort), 1, 5)) {
      return tr(lang, 'Az érzet 1 és 5 közötti egész szám lehet.', 'Effort must be a whole number between 1 and 5.');
    }
    if (exercise.sets === undefined) continue;
    if (!Array.isArray(exercise.sets) || exercise.sets.length > MAX_SETS) return tr(lang, 'Érvénytelen sorozatlista.', 'Invalid set list.');

    for (const set of exercise.sets) {
      if (!set || typeof set !== 'object') return tr(lang, 'Érvénytelen sorozat.', 'Invalid set.');
      if (!isBlank(set.reps) && !isWholeNumberInRange(optionalNumber(set.reps), 0, MAX_REPS_PER_SET)) {
        return tr(lang, 'Az ismétlésszám 0 és 1000 közötti egész szám lehet.', 'Reps must be a whole number between 0 and 1000.');
      }
      if (!isBlank(set.weight) && !isInRange(optionalNumber(set.weight), 0, LIMITS.maxWeightKg)) {
        return tr(lang, 'A súly 0 és 1000 kg között lehet.', 'Weight must be between 0 and 1000 kg.');
      }
    }
  }

  return null;
}

export function normalizeWorkout(body) {
  const optional = (key, value) => (isBlank(body[key]) ? {} : { [key]: value });
  const exercises = Array.isArray(body.exercises) ? body.exercises : [];

  return {
    ...optional('client_id', text(body.client_id, MAX_CLIENT_ID_LENGTH)),
    workout_name: text(body.workout_name, LIMITS.workoutName),
    ...optional('duration', optionalNumber(body.duration)),
    notes: text(body.notes, LIMITS.workoutNotes),
    ...optional('date', text(body.date, 40)),
    ...optional('start_time', text(body.start_time, 40)),
    ...optional('end_time', text(body.end_time, 40)),

    ...(isCalendarDateKey(body.local_date) && { local_date: body.local_date }),
    ...optional('local_start_hour', optionalNumber(body.local_start_hour)),
    ...optional('workout_type', text(body.workout_type, 100)),
    ...optional('workout_score', optionalNumber(body.workout_score)),
    exercises: exercises.map(exercise => {
      const range = exercise.target_reps;
      const validRange = range && Number.isInteger(range.min) && Number.isInteger(range.max) &&
        range.min > 0 && range.max >= range.min && range.max <= MAX_REPS_PER_SET;
      return {
        exercise_name: text(exercise.exercise_name, 120),
        muscle_group: text(exercise.muscle_group, 60),
        equipment: text(exercise.equipment, 60),
        ...(isBlank(exercise.effort) ? {} : { effort: optionalNumber(exercise.effort) }),
        ...(validRange ? { target_reps: { min: range.min, max: range.max } } : {}),

        next_weight_recommendation: text(exercise.next_weight_recommendation, 40),
        ...(isInRange(optionalNumber(exercise.next_weight_kg), 0, LIMITS.maxWeightKg)
          ? { next_weight_kg: optionalNumber(exercise.next_weight_kg) }
          : {}),
        ...(isBlank(exercise.order_index) ? {} : { order_index: optionalNumber(exercise.order_index) }),
        sets: (Array.isArray(exercise.sets) ? exercise.sets : []).map(set => ({
          reps: asNumber(set.reps, 0),
          weight: asNumber(set.weight, 0),
        })),
      };
    }),
  };
}
