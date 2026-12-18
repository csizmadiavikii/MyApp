import { AVATAR_DIR, AVATAR_TYPES } from './config.js';
import { asNumber } from './validation.js';
import { getPeriodHistory } from './cycle.js';
import { getProgressSummary, toLocalDateKey } from './progress.js';
import path from 'node:path';
import { unlink } from 'node:fs/promises';

export function sanitizeUser(user, today = new Date()) {
  if (!user) return null;
  const workouts = user.workouts || [];
  const totalWorkoutMinutes = workouts.reduce(
    (sum, workout) => sum + asNumber(workout.duration),
    0,
  );

  const progress = getProgressSummary(workouts, today);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    onboardingCompleted: Boolean(user.onboardingCompleted),
    profile: user.profile || null,
    xp: progress.xp,
    streak: progress.streak,
    workoutsCount: workouts.length,
    totalWorkoutMinutes,
    cycleCheckIns: user.cycleCheckIns || [],
    periodHistory: getPeriodHistory(user).map(({ start, end }) => ({
      start: toLocalDateKey(start),
      end: end ? toLocalDateKey(end) : '',
    })),
    goals: user.goals || [],
    badges: progress.badges,
    challenges: progress.challenges,
    avatarUrl: user.avatarFile
      ? `/avatars/${user.avatarFile}?v=${user.avatarUpdatedAt}`
      : null,
    aiConsent: hasAiConsent(user),
  };
}

export const AI_CONSENT_VERSION = 1;

export function hasAiConsent(user) {
  return user?.aiConsent?.version === AI_CONSENT_VERSION && Boolean(user.aiConsent.acceptedAt);
}

export async function removeAvatarFiles(userId) {
  for (const { ext } of Object.values(AVATAR_TYPES)) {
    await unlink(path.join(AVATAR_DIR, `${userId}.${ext}`)).catch(() => {});
  }
}
