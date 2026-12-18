import { workoutDate } from './dates';

const DEFAULT_REP_RANGE = { min: 8, max: 12 };
const BODYWEIGHT_REP_RANGE = { min: 10, max: 20 };

export const REP_RANGES = [
  { min: 5, max: 8 },
  { min: 8, max: 12 },
  { min: 12, max: 15 },
];
export const BODYWEIGHT_REP_RANGES = [
  { min: 8, max: 12 },
  { min: 10, max: 20 },
  { min: 15, max: 25 },
];

const VERY_HARD = 1;
const STALL_SESSIONS = 2;
const DELOAD = 0.9;

const HEAVY_LOWER_BODY = new Set(['Guggolás', 'Felhúzás', 'Román felhúzás', 'Csípőemelés', 'Lábtoló gép']);

export function isBodyweight(exercise = {}) {
  return exercise.equipment === 'Saját testsúly';
}

export function defaultRepRange(exercise = {}) {
  return isBodyweight(exercise) ? BODYWEIGHT_REP_RANGE : DEFAULT_REP_RANGE;
}

export function weightStep(exercise = {}) {
  if (HEAVY_LOWER_BODY.has(exercise.name)) return 5;
  if (exercise.equipment === 'Súlyzó') return 2;
  return 2.5;
}

export function parseNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  const text = String(value ?? '').trim().replace(',', '.');
  return text === '' ? NaN : Number(text);
}

export function completedSets(sets = []) {
  return sets
    .map(set => ({ reps: parseNumber(set.reps), weight: parseNumber(set.weight) }))
    .filter(set => Number.isInteger(set.reps) && set.reps > 0)
    .map(set => ({ reps: set.reps, weight: set.weight > 0 ? set.weight : 0 }));
}

export function exerciseSessions(workouts = [], exerciseName, dayKeyOf) {
  if (!exerciseName) return [];
  return workouts
    .map(workout => {
      const sets = (Array.isArray(workout.exercises) ? workout.exercises : [])
        .filter(exercise => exercise?.exercise_name === exerciseName)
        .flatMap(exercise => (Array.isArray(exercise.sets) ? exercise.sets : []));
      const time = workoutDate(workout)?.getTime() || 0;
      return { time, day: dayKeyOf ? dayKeyOf(workout) : null, sets: completedSets(sets) };
    })
    .filter(session => session.sets.length > 0)
    .sort((a, b) => b.time - a.time);
}

function roundTo(value, step) {
  return Math.round(value / step) * step;
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function summarize(sets) {
  const weight = Math.max(...sets.map(set => set.weight));
  const working = sets.filter(set => set.weight === weight);
  return {
    weight,
    workingSets: working.length,
    minReps: Math.min(...working.map(set => set.reps)),
    maxReps: Math.max(...working.map(set => set.reps)),
  };
}

export function recommendNextWeight({ exercise = {}, currentSets = [], effort = null, sessions = [], repRange } = {}) {
  const current = completedSets(currentSets);
  const basis = current.length ? 'current' : sessions.length ? 'history' : null;
  if (!basis) {
    const range = repRange || defaultRepRange(exercise);
    return { kind: 'none', basis: null, weight: null, reason: 'noData', params: { min: range.min, target: range.max } };
  }

  const sets = basis === 'current' ? current : sessions[0].sets;

  const previous = basis === 'current' ? sessions : sessions.slice(1);
  const summary = summarize(sets);
  const bodyweight = isBodyweight(exercise) || summary.weight === 0;

  if (bodyweight) {
    const range = repRange || BODYWEIGHT_REP_RANGE;
    const done = summary.minReps >= range.max;
    return {
      kind: 'bodyweight',
      basis,
      weight: null,
      reason: done ? 'bodyweightProgress' : 'bodyweightKeep',
      params: { reps: summary.minReps, target: range.max, nextReps: done ? range.max : Math.min(summary.minReps + 1, range.max) },
    };
  }

  const range = repRange || DEFAULT_REP_RANGE;
  const step = weightStep(exercise);
  const params = {
    weight: round1(summary.weight),
    reps: summary.minReps,
    sets: summary.workingSets,
    min: range.min,
    target: range.max,
    step,
  };
  const result = (kind, weight, reason, extra = {}) => ({
    kind,
    basis,
    weight: round1(weight),
    reason,
    params: { ...params, next: round1(weight), ...extra },
  });

  if (summary.minReps >= range.max) {

    if (effort === VERY_HARD) return result('maintain', summary.weight, 'hitButMaxEffort');
    return result('increase', summary.weight + step, 'hitTarget');
  }

  if (summary.minReps >= range.min) return result('maintain', summary.weight, 'inRange');

  const stalledBefore = previous.slice(0, STALL_SESSIONS).filter(session => {
    const past = summarize(session.sets);
    return past.weight === summary.weight && past.minReps < range.min;
  }).length;
  const stalled = stalledBefore >= STALL_SESSIONS;

  const tooHeavy = summary.minReps <= range.min - 3;
  if (!stalled && !tooHeavy) return result('maintain', summary.weight, 'belowRange');

  const reduced = Math.max(Math.min(roundTo(summary.weight * DELOAD, step), summary.weight - step), 0);

  if (reduced <= 0) return result('maintain', summary.weight, 'lightestLoad');
  if (stalled) return result('decrease', reduced, 'stalled', { sessions: stalledBefore + 1 });
  return result('decrease', reduced, 'tooHeavy');
}
