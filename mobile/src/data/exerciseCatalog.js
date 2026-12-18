import benchPressImage from '../assets/images/exercises/bench-press-pink.jpg';
import bentOverRowImage from '../assets/images/exercises/bent-over-row-pink.jpg';
import lungeImage from '../assets/images/exercises/lunge-pink.jpg';
import romanianDeadliftImage from '../assets/images/exercises/romanian-deadlift-pink.jpg';
import shoulderPressImage from '../assets/images/exercises/shoulder-press-pink.jpg';
import squatImage from '../assets/images/exercises/squat-pink.jpg';
import workoutPlans from '../../../shared/workoutPlans.json';
import { selectExercises } from '../../../shared/workoutSelection';

export const MUSCLE_GROUPS = ['Mell', 'Hát', 'Láb', 'Váll', 'Kar', 'Core', 'Farizom', 'Teljes test'];

const IMAGES = {
  bench_press: benchPressImage,
  squat: squatImage,
  bent_over_row: bentOverRowImage,
  romanian_deadlift: romanianDeadliftImage,
  lunge: lungeImage,
  shoulder_press: shoulderPressImage,
};

export const EXERCISES = workoutPlans.exercises.map(exercise =>
  IMAGES[exercise.id] ? { ...exercise, image: IMAGES[exercise.id] } : exercise,
);

export const LIBRARY_EXERCISE_IDS = [
  'bench_press',
  'squat',
  'bent_over_row',
  'romanian_deadlift',
  'lunge',
  'shoulder_press',
];

const byId = Object.fromEntries(EXERCISES.map(exercise => [exercise.id, exercise]));
const byName = Object.fromEntries(EXERCISES.map(exercise => [exercise.name, exercise]));

export function getExercise(id) {
  return byId[id];
}

export function findExerciseByName(name) {
  return byName[name] || null;
}

const pick = (id, equipment) => {
  const exercise = byId[id];
  return {
    id,
    name: exercise.name,
    muscle_group: exercise.muscle_group,
    equipment: equipment || exercise.equipment,
  };
};

export function exercisesFor(set, equipmentPreference = null) {
  return selectExercises(workoutPlans, set, equipmentPreference).map(item => pick(item.id, item.equipment));
}

export const EXERCISE_SETS = Object.fromEntries(
  Object.keys(workoutPlans.sets).map(set => [set, exercisesFor(set)]),
);

export const LIBRARY_TARGETS = {
  bench_press: ['Mell', 'Kar', 'Váll'],
  squat: ['Láb', 'Farizom', 'Core'],
  bent_over_row: ['Hát', 'Kar', 'Váll'],
  romanian_deadlift: ['Farizom', 'Láb', 'Hát'],
  lunge: ['Láb', 'Farizom', 'Core'],
  shoulder_press: ['Váll', 'Kar', 'Core'],
};

export const WORKOUT_PLANS = [
  { id: 'muscle_gain', duration: 45, difficulty: 'Közepes', set: 'upper' },
  { id: 'fat_loss', duration: 30, difficulty: 'Könnyű', set: 'hiit' },
  { id: 'strength', duration: 45, difficulty: 'Nehéz', set: 'strength' },
  { id: 'beginner', duration: 25, difficulty: 'Könnyű', set: 'bodyweight' },
  { id: 'home', duration: 30, difficulty: 'Közepes', set: 'bodyweight' },
  { id: 'mobility', duration: 20, difficulty: 'Könnyű', set: 'recovery' },
];

export const QUICK_WORKOUTS = [
  { id: 'core_wakeup', duration: 5, difficulty: 'Könnyű', set: 'core' },
  { id: 'full_body_circuit', duration: 10, difficulty: 'Közepes', set: 'bodyweight' },
  { id: 'hiit_block', duration: 15, difficulty: 'Nehéz', set: 'hiit' },
  { id: 'upper_pump', duration: 20, difficulty: 'Közepes', set: 'upper' },
];
