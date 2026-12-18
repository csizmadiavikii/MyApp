import { asNumber } from './validation.js';
import { getCycleInfo } from './cycle.js';
import { PLAN_FOCUS, PLAN_TITLES } from './planTexts.js';
import { chooseTodayPlan } from '../shared/todayPlan.js';
import { localizeCycle, tr, vocab } from './i18n.js';
import { readFileSync } from 'node:fs';
import { selectExercises } from '../shared/workoutSelection.js';
import { toLocalDateKey } from './progress.js';

export const WORKOUT_PLANS = JSON.parse(readFileSync(new URL('../shared/workoutPlans.json', import.meta.url), 'utf8'));

export function setExercises(set, equipment) {
  return selectExercises(WORKOUT_PLANS, set, equipment).map(exercise => exercise.name);
}

export function buildRecommendation(user, today = new Date(), lang = 'hu') {
  const profile = user.profile || {};
  const goal = profile.goal || 'Általános erőnlét';
  const preferredDuration = asNumber(profile.preferredDuration, 30);

  const equipment = profile.equipment || 'Bármilyen eszköz';
  const cycle = getCycleInfo(profile, today);
  const todayKey = toLocalDateKey(today);
  const todayCheckIn = (user.cycleCheckIns || []).find(item => item.date === todayKey) || null;
  const plan = chooseTodayPlan({ plans: WORKOUT_PLANS, cycle, checkIn: todayCheckIn, goal, soreness: profile.soreness });
  const { lowReadiness } = plan;
  const chosen = {
    title: PLAN_TITLES[plan.titleKey],
    difficulty: plan.difficulty,
    focus: PLAN_FOCUS[plan.focusKey],
    exercises: setExercises(plan.set, profile.equipment),
    duration: plan.duration,
  };

  const readinessText = !todayCheckIn
    ? tr(lang, 'mai check-in nélkül', 'without a check-in today')
    : lowReadiness
    ? tr(lang, 'a mai check-in alapján (alacsony energia, rossz alvás vagy izomláz)', "based on today's check-in (low energy, poor sleep or soreness)")
    : tr(lang, 'a mai check-in alapján', "based on today's check-in");
  const shownCycle = localizeCycle(cycle, lang);
  const phaseText = cycle.hasCycleData
    ? tr(lang, `, ${shownCycle.phase} alapján`, ` and the ${shownCycle.phase.toLowerCase()}`)
    : '';

  return {
    title: vocab(lang, chosen.title),
    duration: chosen.duration || preferredDuration,
    difficulty: vocab(lang, chosen.difficulty),
    focus: vocab(lang, chosen.focus),
    equipment: vocab(lang, equipment),
    exercises: chosen.exercises.map(name => vocab(lang, name)),
    cycle: shownCycle,
    lowReadiness,
    reason: tr(lang,
      `${goal} célhoz igazítva, ${readinessText}${phaseText} számolva.`,
      `Tailored to your goal (${vocab(lang, goal)}), ${readinessText}${phaseText}.`),
  };
}
