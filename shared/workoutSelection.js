export const MIN_EXERCISES = 3;

export const EQUIPMENT_BY_PREFERENCE = {
  'Saját testsúly': ['Saját testsúly'],
  Otthon: ['Saját testsúly'],
  Súlyzó: ['Súlyzó', 'Saját testsúly'],
  'Gép + súlyzó': ['Gép', 'Súlyzó', 'Rúd', 'Saját testsúly'],
};

export function allowedEquipment(preference) {
  const list = EQUIPMENT_BY_PREFERENCE[preference];
  return list ? new Set(list) : null;
}

export function selectExercises(plans, setKey, preference = null) {
  const set = plans.sets[setKey];
  if (!set) return [];
  const allowed = allowedEquipment(preference);
  const picked = [];

  const take = option => {
    const exercise = plans.exercises.find(item => item.id === option.id);
    if (!exercise || picked.some(item => item.id === exercise.id)) return false;
    const equipment = option.equipment || exercise.equipment;
    if (allowed && !allowed.has(equipment)) return false;
    picked.push({ id: exercise.id, name: exercise.name, muscle_group: exercise.muscle_group, equipment });
    return true;
  };

  set.slots.forEach(slot => slot.some(take));
  for (const option of set.fill || []) {
    if (picked.length >= MIN_EXERCISES) break;
    take(option);
  }
  return picked;
}

export function goalPlanSet(goal, soreness = '') {
  if (String(soreness || '').toLowerCase().includes('láb')) return 'upper';
  if (goal === 'Fogyás') return 'hiit';
  if (goal === 'Erőnövelés') return 'strength';
  if (goal === 'Izomnövelés') return 'upper_core';
  return 'general';
}
