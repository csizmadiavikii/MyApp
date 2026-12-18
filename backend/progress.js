import { XP_PER_WORKOUT } from '../shared/rules.js';
import {
  dayKeyToDate as keyToDate,
  isCalendarDateKey,
  toDayKey,
  workoutDayKey,
} from '../shared/dates.js';

export { XP_PER_WORKOUT, isCalendarDateKey, workoutDayKey };

export function toLocalDateKey(date = new Date()) {
  return toDayKey(date);
}

const MORNING_BEFORE_HOUR = 9;
const STRETCH_PATTERN = /nyújt|mobilit|jóga|stretch/i;

export const CHALLENGES = [
  { id: 'first_workout', title: 'Első edzés teljesítése', type: 'total_workouts', target: 1, category: 'Kezdő', rewardXp: 25, badge: 'Start' },
  { id: 'first_exercise', title: 'Első gyakorlat rögzítése', type: 'total_exercises', target: 1, category: 'Kezdő', rewardXp: 20, badge: 'Alapozó' },
  { id: 'first_weight', title: 'Első súly megadása', type: 'weight_used', target: 1, category: 'Kezdő', rewardXp: 35, badge: 'Vasérintés' },
  { id: 'three_exercises', title: '3 gyakorlat egy edzésen belül', type: 'exercises_in_workout', target: 3, category: 'Kezdő', rewardXp: 45, badge: 'Komplett edzés' },
  { id: 'streak_3', title: '3 nap egymás után edzés', type: 'streak', target: 3, category: 'Streak', rewardXp: 60, badge: 'Lendület' },
  { id: 'streak_7', title: '7 napos streak kihívás', type: 'streak', target: 7, category: 'Streak', rewardXp: 100, badge: 'Vasakarat' },
  { id: 'weekly_4', title: '4 edzés egy héten', type: 'weekly_workouts', target: 4, category: 'Heti cél', rewardXp: 70, badge: 'Heti hős' },
  { id: 'monthly_10', title: '10 edzés egy hónapban', type: 'monthly_workouts', target: 10, category: 'Havi cél', rewardXp: 140, badge: 'Maratonista' },
  { id: 'morning_10', title: 'Koránkelő: 10 edzés 9 óra előtt', type: 'morning_workouts', target: 10, category: 'Jelvény', rewardXp: 160, badge: 'Koránkelő' },
  { id: 'stretch_master', title: 'Nyújtás Mestere: 15 mobilitás edzés', type: 'stretch_sessions', target: 15, category: 'Jelvény', rewardXp: 220, badge: 'Nyújtás Mestere' },
];

function workoutStartHour(workout) {
  const hour = Number(workout.local_start_hour);
  if (Number.isInteger(hour) && hour >= 0 && hour <= 23) return hour;
  const start = new Date(workout.start_time || workout.date || workout.savedAt);
  return Number.isNaN(start.getTime()) ? null : start.getHours();
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function exercisesOf(workout) {
  return asArray(workout.exercises).filter(exercise => exercise && typeof exercise === 'object');
}

function trainedDayKeys(workouts) {
  return new Set(workouts.map(workoutDayKey).filter(Boolean));
}

function previousDay(date) {
  const result = new Date(date);
  result.setDate(result.getDate() - 1);
  return result;
}

export function calculateStreak(workouts = [], today = new Date()) {
  const days = trainedDayKeys(workouts);
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  if (!days.has(toLocalDateKey(cursor))) cursor = previousDay(cursor);

  let streak = 0;
  while (days.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = previousDay(cursor);
  }

  return streak;
}

export function longestStreak(workouts = []) {
  const days = trainedDayKeys(workouts);
  let best = 0;

  for (const key of days) {
    const date = keyToDate(key);

    if (days.has(toLocalDateKey(previousDay(date)))) continue;

    let length = 0;
    const cursor = new Date(date);
    while (days.has(toLocalDateKey(cursor))) {
      length += 1;
      cursor.setDate(cursor.getDate() + 1);
    }
    best = Math.max(best, length);
  }

  return best;
}

function weekKey(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return toLocalDateKey(monday);
}

function bestBucketCount(workouts, keyOf) {
  const counts = new Map();
  for (const date of workouts.map(workoutDayKey).filter(Boolean).map(keyToDate)) {
    const key = keyOf(date);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Math.max(0, ...counts.values());
}

export function countWorkoutsThisWeek(workouts = [], today = new Date()) {
  const currentWeek = weekKey(today);
  return workouts
    .map(workoutDayKey)
    .filter(key => key && weekKey(keyToDate(key)) === currentWeek).length;
}

function isStretchSession(workout) {
  const texts = [
    workout.workout_name,
    workout.workout_type,
    ...exercisesOf(workout).map(exercise => exercise.exercise_name),
  ];
  return texts.some(text => STRETCH_PATTERN.test(String(text || '')));
}

function challengeProgress(type, workouts) {
  const exercises = workouts.flatMap(exercisesOf);

  switch (type) {
    case 'total_workouts':
      return workouts.length;
    case 'total_exercises':
      return exercises.length;
    case 'weight_used':
      return exercises.some(exercise =>
        asArray(exercise.sets).some(set => Number(set?.weight) > 0),
      ) ? 1 : 0;
    case 'exercises_in_workout':
      return Math.max(0, ...workouts.map(workout => exercisesOf(workout).length));
    case 'streak':
      return longestStreak(workouts);
    case 'weekly_workouts':
      return bestBucketCount(workouts, weekKey);
    case 'monthly_workouts':
      return bestBucketCount(workouts, date => `${date.getFullYear()}-${date.getMonth()}`);
    case 'morning_workouts':
      return workouts.filter(workout => {
        const hour = workoutStartHour(workout);
        return hour !== null && hour < MORNING_BEFORE_HOUR;
      }).length;
    case 'stretch_sessions':
      return workouts.filter(isStretchSession).length;
    default:
      return 0;
  }
}

export function getProgressSummary(workouts = [], today = new Date()) {
  const challenges = CHALLENGES.map(challenge => {
    const progress = challengeProgress(challenge.type, workouts);
    return {
      ...challenge,
      progress: Math.min(progress, challenge.target),
      completed: progress >= challenge.target,
    };
  });
  const completed = challenges.filter(challenge => challenge.completed);

  return {
    challenges,
    badges: completed.map(challenge => ({ title: challenge.badge, detail: challenge.title })),
    xp:
      workouts.length * XP_PER_WORKOUT +
      completed.reduce((sum, challenge) => sum + challenge.rewardXp, 0),
    streak: calculateStreak(workouts, today),
  };
}
