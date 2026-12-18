import { toLocalDateKey } from './cycleUtils';
import { exercisesFor } from '../data/exerciseCatalog';
import workoutPlans from '../../../shared/workoutPlans.json';
import { chooseTodayPlan } from '../../../shared/todayPlan';
import { difficultyName, equipmentName } from '../i18n/catalogText';
import { tr } from '../i18n/translate';

const DEFAULT_DURATION = 30;

export function getTodayCheckIn(checkIns = [], now = new Date()) {
  const today = toLocalDateKey(now);
  return checkIns.find(item => item.date === today) || null;
}

export function getTodayWorkout({ cycle, recommendation, checkIn, profile } = {}) {
  const chosen = chooseTodayPlan({
    plans: workoutPlans,
    cycle,
    checkIn,
    goal: profile?.goal,
    soreness: profile?.soreness,
  });
  const lowReadiness = chosen.lowReadiness;

  const exercises = exercisesFor(chosen.set, profile?.equipment);
  const preferred = Number(profile?.preferredDuration) || null;

  return {

    title: tr(`catalog.todayWorkout.${chosen.titleKey}`),
    titleKey: chosen.titleKey,
    difficulty: chosen.difficulty,
    difficultyLabel: difficultyName(chosen.difficulty),
    duration: chosen.duration || Number(recommendation?.duration) || preferred || DEFAULT_DURATION,

    equipment: exercises[0]?.equipment || profile?.equipment || 'Saját testsúly',
    equipmentLabel: equipmentName(exercises[0]?.equipment || profile?.equipment || 'Saját testsúly'),
    exercises,
    exerciseCount: exercises.length,
    lowReadiness,
  };
}
