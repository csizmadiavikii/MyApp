import { goalPlanSet } from './workoutSelection.js';

export function isLowReadiness(checkIn) {
  if (!checkIn) return false;
  const energy = Number(checkIn.energy) || 0;
  const sleep = Number(checkIn.sleepQuality) || 0;
  return (energy > 0 && energy <= 2) || (sleep > 0 && sleep <= 2) || Boolean(checkIn.hasSoreness);
}

export const GOAL_PLANS = {
  upper: { titleKey: 'upperBodyStrength', difficulty: 'Közepes', focusKey: 'legSparingUpper' },
  hiit: { titleKey: 'metabolicFullBody', difficulty: 'Közepes', focusKey: 'calorieBurn' },
  strength: { titleKey: 'strengthCompound', difficulty: 'Haladó', focusKey: 'progressiveOverload' },
  upper_core: { titleKey: 'hypertrophyUpperCore', difficulty: 'Közepes', focusKey: 'muscleGain' },
  general: { titleKey: 'fullBodyFoundation', difficulty: 'Közepes', focusKey: 'evenLoad' },
};

const PHASE_FOCUS = {
  menstrual: 'cycleFriendlyRecovery',
  follicular: 'risingEnergy',
  ovulation: { default: 'highIntensity', lowReadiness: 'steadyLoad' },
  luteal: 'steadyLoadRecovery',
};

export function chooseTodayPlan({ plans, cycle, checkIn, goal, soreness }) {
  const lowReadiness = isLowReadiness(checkIn);
  const phasePlans = cycle?.hasCycleData ? plans.todayPlans[cycle.phaseKey] : null;
  if (phasePlans) {
    const lateLuteal = cycle.phaseKey === 'luteal' && Number(cycle.nextPeriodIn) <= 7;
    const variant = lateLuteal ? 'late' : lowReadiness ? 'lowReadiness' : 'default';
    const focus = PHASE_FOCUS[cycle.phaseKey];
    return {
      ...phasePlans[variant],
      focusKey: typeof focus === 'string' ? focus : focus[variant],
      lowReadiness,
    };
  }
  if (lowReadiness) {
    return { ...plans.todayPlans.noCycle.lowReadiness, focusKey: 'recovery', lowReadiness };
  }
  const set = goalPlanSet(goal, soreness);
  return { ...GOAL_PLANS[set], set, lowReadiness };
}
