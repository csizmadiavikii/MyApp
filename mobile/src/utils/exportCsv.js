import { tr } from '../i18n/translate';
import { toDayKey, workoutDate } from './dates';

const HEADER_KEYS = [
  'date',
  'workout',
  'type',
  'duration',
  'exercise',
  'muscleGroup',
  'equipment',
  'set',
  'reps',
  'weight',
];

const FORMULA_START = /^[=+\-@\t\r]/;

export function escapeCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (typeof value !== 'number' && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildWorkoutsCsv(workouts = []) {
  const rows = [HEADER_KEYS.map(key => tr(`profile.csv.${key}`))];
  const sorted = [...workouts].sort((a, b) => (workoutDate(a) || 0) - (workoutDate(b) || 0));

  for (const workout of sorted) {
    const base = [
      toDayKey(workoutDate(workout)),
      workout.workout_name || '',
      workout.workout_type || '',
      workout.duration ?? '',
    ];
    const exercises = workout.exercises || [];

    if (exercises.length === 0) {
      rows.push([...base, '', '', '', '', '', '']);
      continue;
    }

    for (const exercise of exercises) {
      const sets = exercise.sets?.length ? exercise.sets : [{}];
      sets.forEach((set, index) => {
        rows.push([
          ...base,
          exercise.exercise_name || '',
          exercise.muscle_group || '',
          exercise.equipment || '',
          exercise.sets?.length ? index + 1 : '',
          set.reps ?? '',
          set.weight ?? '',
        ]);
      });
    }
  }

  return rows.map(row => row.map(escapeCell).join(',')).join('\n');
}
