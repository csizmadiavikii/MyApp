import { startOfDay } from '../../../shared/dates';

export {
  daysBetween,
  isCalendarDateKey,
  sortWorkoutsNewestFirst,
  startOfDay,
  toDayKey,
  workoutDate,
  workoutDayKey,
} from '../../../shared/dates';

export function mondayOf(date) {
  const monday = startOfDay(date);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}
