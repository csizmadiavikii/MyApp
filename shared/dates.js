export function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function daysBetween(from, to) {
  return Math.round((startOfDay(to) - startOfDay(from)) / 86400000);
}

export function toDayKey(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isCalendarDateKey(value) {
  const match = String(value ?? '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function dayKeyToDate(key) {
  const parts = String(key).split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function workoutDate(workout) {
  const date = new Date(workout?.date || workout?.start_time || workout?.savedAt || NaN);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function workoutDayKey(workout) {
  if (isCalendarDateKey(workout?.local_date)) return workout.local_date;
  const date = workoutDate(workout);
  return date ? toDayKey(date) : null;
}

export function sortWorkoutsNewestFirst(workouts = []) {
  const time = workout => workoutDate(workout)?.getTime() || 0;
  return [...workouts].sort((a, b) => time(b) - time(a));
}
