export const MIN_PASSWORD_LENGTH = 6;

export const XP_PER_WORKOUT = 25;

export const PROFILE_RANGES = {
  weight: { min: 20, max: 400 },
  height: { min: 80, max: 250 },
  age: { min: 10, max: 100 },
  trainingDays: { min: 0, max: 7 },
  preferredDuration: { min: 5, max: 240 },
  sleepHours: { min: 0, max: 24 },
  energy: { min: 1, max: 5 },
  cycleLength: { min: 21, max: 45, whole: true },
  periodLength: { min: 1, max: 10, whole: true },
};

export const LIMITS = {
  userName: 80,
  workoutName: 120,
  workoutNotes: 1000,
  maxWorkoutMinutes: 24 * 60,
  maxExercises: 50,
  maxSets: 50,

  maxRepsPerSet: 1000,
  maxWeightKg: 1000,

  futureToleranceMinutes: 5,
};
