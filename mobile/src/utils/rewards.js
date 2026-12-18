export function nextStreakGoal(challenges = [], currentStreak = 0) {
  const challenge = challenges.find(item => item.type === 'streak' && !item.completed);
  if (!challenge) return null;
  return { challenge, daysLeft: Math.max(challenge.target - currentStreak, 0) };
}
