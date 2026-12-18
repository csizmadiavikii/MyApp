import { mondayOf, startOfDay, toDayKey, workoutDate, workoutDayKey } from './dates';

export function getWorkoutVolume(workout) {
  return (workout.exercises || []).reduce(
    (total, exercise) =>
      total +
      (exercise.sets || []).reduce(
        (sum, set) => sum + (Number(set.reps) || 0) * (Number(set.weight) || 0),
        0,
      ),
    0,
  );
}

export function filterByPeriod(workouts, days, now = new Date()) {
  const from = startOfDay(now);
  from.setDate(from.getDate() - (days - 1));
  const until = startOfDay(now);
  until.setDate(until.getDate() + 1);
  return workouts.filter(workout => {
    const date = workoutDate(workout);
    return date && date >= from && date < until;
  });
}

export function summarizePeriod(workouts, days, now = new Date()) {
  const current = filterByPeriod(workouts, days, now);

  const previousEnd = startOfDay(now);
  previousEnd.setDate(previousEnd.getDate() - days);
  const previous = filterByPeriod(workouts, days, previousEnd);
  const activeWeeks = new Set(
    current.map(workout => mondayOf(workoutDate(workout)).getTime()),
  );

  return {
    count: current.length,
    previousCount: previous.length,
    minutes: current.reduce((sum, workout) => sum + (Number(workout.duration) || 0), 0),
    volume: current.reduce((sum, workout) => sum + getWorkoutVolume(workout), 0),
    activeWeeks: activeWeeks.size,
  };
}

export function getWeeklyVolume(workouts, weeks = 7, now = new Date()) {
  const thisMonday = mondayOf(now);

  return Array.from({ length: weeks }, (_, index) => {
    const start = new Date(thisMonday);
    start.setDate(start.getDate() - (weeks - 1 - index) * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const volume = workouts
      .filter(workout => {
        const date = workoutDate(workout);
        return date && date >= start && date < end;
      })
      .reduce((sum, workout) => sum + getWorkoutVolume(workout), 0);

    return { weekStart: start, volume };
  });
}

export function getPersonalRecords(workouts, limit = 3) {
  const best = new Map();

  for (const workout of workouts) {
    for (const exercise of workout.exercises || []) {
      const name = exercise.exercise_name;
      if (!name) continue;
      for (const set of exercise.sets || []) {
        const weight = Number(set.weight) || 0;
        const reps = Number(set.reps) || 0;
        const current = best.get(name);
        if (weight > 0 && (!current || weight > current.weight || (weight === current.weight && reps > current.reps))) {
          best.set(name, { exercise: name, weight, reps, date: workoutDate(workout) });
        }
      }
    }
  }

  return [...best.values()].sort((a, b) => b.weight - a.weight).slice(0, limit);
}

export function getMuscleBreakdown(workouts, limit = 5) {
  const sets = new Map();

  for (const workout of workouts) {
    for (const exercise of workout.exercises || []) {
      const group = String(exercise.muscle_group || '').trim();
      if (!group) continue;
      sets.set(group, (sets.get(group) || 0) + (exercise.sets?.length || 0));
    }
  }

  const rows = [...sets.entries()]
    .map(([name, count]) => ({ name, sets: count }))
    .filter(row => row.sets > 0)
    .sort((a, b) => b.sets - a.sets)
    .slice(0, limit);
  const max = rows[0]?.sets || 1;

  return rows.map(row => ({ ...row, share: row.sets / max }));
}

export function formatVolume(kg) {
  if (kg >= 1000) return `${(kg / 1000).toFixed(1)} t`;
  return `${Math.round(kg)} kg`;
}

const DEFAULT_WEEKLY_GOAL = 3;

export function getWeekProgress(workouts, weeklyGoal, now = new Date()) {
  const goal = Number(weeklyGoal) > 0 ? Number(weeklyGoal) : DEFAULT_WEEKLY_GOAL;
  const monday = mondayOf(now);
  const todayKey = toDayKey(now);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return { key: toDayKey(date), isToday: toDayKey(date) === todayKey };
  });
  const weekKeys = new Set(days.map(day => day.key));
  const keys = workouts.map(workoutDayKey).filter(key => key && weekKeys.has(key));
  const trainedDays = new Set(keys);
  const count = keys.length;

  return {
    count,
    goal,
    percent: Math.min(count / goal, 1),
    days: days.map(day => ({ ...day, trained: trainedDays.has(day.key) })),
  };
}

export function getRecentWorkouts(workouts, limit = 3) {
  return [...workouts]
    .filter(workoutDate)
    .sort((a, b) => workoutDate(b) - workoutDate(a))
    .slice(0, limit)
    .map(workout => ({
      id: workout.id || workout.savedAt,
      name: workout.workout_name || '',
      date: workoutDate(workout),
      duration: Number(workout.duration) || 0,
      volume: getWorkoutVolume(workout),
    }));
}

export function getExerciseHistory(workouts, exerciseName) {
  if (!exerciseName) return { best: null, last: null };
  const best = getPersonalRecords(
    workouts.map(workout => ({
      ...workout,
      exercises: (workout.exercises || []).filter(exercise => exercise.exercise_name === exerciseName),
    })),
    1,
  )[0] || null;

  const lastWorkout = [...workouts]
    .filter(workout => workoutDate(workout))
    .sort((a, b) => workoutDate(b) - workoutDate(a))
    .find(workout => (workout.exercises || []).some(exercise => exercise.exercise_name === exerciseName));
  if (!lastWorkout) return { best, last: null };

  const sets = lastWorkout.exercises
    .filter(exercise => exercise.exercise_name === exerciseName)
    .flatMap(exercise => exercise.sets || []);
  const top = sets.reduce(
    (current, set) => ((Number(set.weight) || 0) > current.weight ? { weight: Number(set.weight) || 0, reps: Number(set.reps) || 0 } : current),
    { weight: 0, reps: 0 },
  );

  return {
    best,
    last: { date: workoutDate(lastWorkout), setCount: sets.length, topWeight: top.weight, topReps: top.reps },
  };
}
