export const PROFILE_OPTIONS = {
  goal: ['Izomnövelés', 'Fogyás', 'Erőnövelés', 'Általános erőnlét'],
  experience: ['Kezdő', 'Középhaladó', 'Haladó'],
  equipment: ['Saját testsúly', 'Súlyzó', 'Gép + súlyzó', 'Otthon'],
};

export function profileValueLabel(t, group, value) {
  if (!value) return '';
  const key = `profile.values.${group}.${value}`;
  const label = t(key);
  return label === key ? value : label;
}
