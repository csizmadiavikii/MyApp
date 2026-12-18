export const PROFILE_FORM_FIELDS = [
  'weight',
  'height',
  'age',
  'goal',
  'trainingDays',
  'experience',
  'equipment',
  'preferredDuration',
  'sleepHours',
  'energy',
  'soreness',
  'limitations',
  'lastPeriodStart',
  'lastPeriodEnd',
  'cycleLength',
  'periodLength',
];

function toInputValue(value) {
  if (value === null || value === undefined) return '';
  return String(value);
}

export function createProfileForm(user) {
  const profile = user?.profile || {};
  const form = { name: user?.name || '' };
  PROFILE_FORM_FIELDS.forEach(field => {
    form[field] = toInputValue(profile[field]);
  });
  return form;
}

export function changedFields(form, baseline) {
  const changes = {};
  Object.keys(form).forEach(field => {
    if (form[field] !== baseline[field]) changes[field] = form[field];
  });
  return changes;
}

export function mergeExternalChanges(current, previousBaseline, nextBaseline) {
  const merged = { ...current };
  Object.keys(nextBaseline).forEach(field => {
    if (current[field] === previousBaseline[field]) merged[field] = nextBaseline[field];
  });
  return merged;
}
