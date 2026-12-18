import { getTodayCheckIn, getTodayWorkout } from '../src/utils/todayWorkout';

const cycle = (phaseKey, extra = {}) => ({ hasCycleData: true, phaseKey, nextPeriodIn: 14, ...extra });

test('the shown exercise count is the number of exercises actually started', () => {
  const workout = getTodayWorkout({ cycle: cycle('follicular') });
  expect(workout.exerciseCount).toBe(workout.exercises.length);
  expect(workout.exercises.length).toBeGreaterThan(0);
});

test('follicular day with good readiness', () => {
  expect(getTodayWorkout({ cycle: cycle('follicular'), recommendation: { duration: 45 } })).toMatchObject({
    title: 'Follikuláris erőépítő edzés',
    difficulty: 'Közepes+',
    duration: 45,
    equipment: 'Súlyzó',
  });
});

test('low readiness from today’s check-in makes the plan easier', () => {
  const tired = getTodayWorkout({ cycle: cycle('ovulation'), checkIn: { energy: 2 } });
  expect(tired).toMatchObject({ title: 'Stabil erőnap, rekord nélkül', difficulty: 'Közepes' });
  const sore = getTodayWorkout({ cycle: cycle('ovulation'), checkIn: { hasSoreness: true } });
  expect(sore.difficulty).toBe('Közepes');
  const fresh = getTodayWorkout({ cycle: cycle('ovulation'), checkIn: { energy: 5, sleepQuality: 4 } });
  expect(fresh).toMatchObject({ title: 'Ovulációs erőnap', difficulty: 'Nehéz', equipment: 'Rúd' });
});

test('menstrual and late luteal days are short and gentle', () => {
  expect(getTodayWorkout({ cycle: cycle('menstrual'), checkIn: { sleepQuality: 1 } })).toMatchObject({
    title: 'Regeneráló mobilitás és séta',
    duration: 10,
    difficulty: 'Könnyű',
    equipment: 'Saját testsúly',
  });
  expect(getTodayWorkout({ cycle: cycle('luteal', { nextPeriodIn: 5 }) })).toMatchObject({
    title: 'Luteális kontroll + mobilitás',
    duration: 20,
  });
});

test('without cycle data the goal plan is chosen like on the server, with the server\'s length', () => {
  expect(
    getTodayWorkout({
      cycle: { hasCycleData: false, phaseKey: 'unknown' },
      recommendation: { title: 'Erő fókuszú alapgyakorlatok', difficulty: 'Haladó', duration: 40 },
      profile: { goal: 'Erőnövelés' },
    }),
  ).toMatchObject({ title: 'Erő fókuszú alapgyakorlatok', titleKey: 'strengthCompound', difficulty: 'Haladó', duration: 40 });
});

test('picks today’s check-in by local date', () => {
  const today = new Date(2026, 9, 18, 9);
  const checkIns = [{ date: '2026-10-17', energy: 1 }, { date: '2026-10-18', energy: 5 }];
  expect(getTodayCheckIn(checkIns, today).energy).toBe(5);
  expect(getTodayCheckIn([], today)).toBeNull();
});
