import { toLocalDateKey } from '../src/utils/cycleUtils';

export const FIXED_NOW = new Date(2026, 9, 18, 12, 0, 0);                           

export function freezeDate(now = FIXED_NOW) {
  jest.useFakeTimers({
    now,
    doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'nextTick', 'queueMicrotask'],
  });
}

export function makeWorkouts(now = FIXED_NOW) {
  return [
    {
      id: 'w1',
      workout_name: 'Leg day',
      workout_type: '',
      duration: 45,
      date: now.toISOString(),
      local_date: toLocalDateKey(now),
      exercises: [
        { exercise_name: 'Guggolás', muscle_group: 'Láb', equipment: 'Rúd', sets: [{ reps: 8, weight: 70 }] },
        { exercise_name: 'Fekvenyomás', muscle_group: 'Mell', equipment: 'Kézisúlyzó', sets: [{ reps: 10, weight: 30 }] },
      ],
    },
  ];
}

export function makeUser(now = FIXED_NOW, overrides = {}) {
  const today = toLocalDateKey(now);
  return {
    id: 'u1',
    name: 'Anna',
    email: 'anna@example.com',
    createdAt: '2026-06-01T10:00:00Z',
    onboardingCompleted: true,
    workoutsCount: 1,
    xp: 70,
    streak: 1,
    badges: [{ title: 'Start', detail: 'Első edzés teljesítése' }],
    challenges: [
      { id: 'first_workout', title: 'Első edzés teljesítése', type: 'total_workouts', category: 'Kezdő', progress: 1, target: 1, completed: true, rewardXp: 25, badge: 'Start' },
      { id: 'streak_3', title: '3 nap egymás után edzés', type: 'streak', category: 'Streak', progress: 1, target: 3, completed: false, rewardXp: 60, badge: 'Lendület' },
      { id: 'weekly_4', title: '4 edzés egy héten', type: 'weekly_workouts', category: 'Heti cél', progress: 1, target: 4, completed: false, rewardXp: 70, badge: 'Heti hős' },
    ],
    cycleCheckIns: [
      { date: today, energy: 4, mood: 3, sleepQuality: 3, feeling: 'ok', symptoms: ['görcs'], pmsSymptoms: ['puffadás'], updatedAt: now.toISOString() },
    ],
    profile: {
      cycleLength: 28,
      periodLength: 5,
      lastPeriodStart: today.replace(/-/g, '.'),
      trainingDays: 3,
      goal: 'Erőnövelés',
      experience: 'Középhaladó',
      equipment: 'Gép + súlyzó',
    },
    ...overrides,
  };
}
