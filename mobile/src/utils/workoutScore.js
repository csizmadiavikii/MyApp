export const DEFAULT_EFFORT = 3;

export function getWorkoutScore({ volume = 0, sets = 0, efforts = [] } = {}) {
  const volumeScore = Math.min(Math.round((Number(volume) || 0) / 90), 45);
  const setsScore = Math.min((Number(sets) || 0) * 4, 25);
  const given = efforts.map(effort => Number(effort) || DEFAULT_EFFORT);
  const effortAverage = given.length
    ? given.reduce((sum, effort) => sum + effort, 0) / given.length
    : DEFAULT_EFFORT;
  const effortScore = Math.round((6 - effortAverage) * 6);
  return Math.min(100, 20 + volumeScore + setsScore + effortScore);
}
