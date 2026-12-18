import { findExerciseByName } from '../data/exerciseCatalog';
import { tr } from './translate';

const MUSCLE_KEYS = {
  Mell: 'chest',
  Hát: 'back',
  Láb: 'legs',
  Váll: 'shoulders',
  Kar: 'arms',
  Core: 'core',
  Farizom: 'glutes',
  'Teljes test': 'fullBody',
};

const EQUIPMENT_KEYS = {
  Rúd: 'barbell',
  Súlyzó: 'dumbbell',
  Kézisúlyzó: 'dumbbell',
  Gép: 'machine',
  'Saját testsúly': 'bodyweight',
  'Nem használtam eszközt': 'bodyweight',
};

const DIFFICULTY_KEYS = {
  Könnyű: 'easy',
  'Könnyű-közepes': 'easyMedium',
  Közepes: 'medium',
  'Közepes+': 'mediumPlus',
  Nehéz: 'hard',
  Haladó: 'advanced',
};

const fromMap = (map, group, value) => (map[value] ? tr(`catalog.${group}.${map[value]}`) : value || '');

export const exerciseName = name => {
  const exercise = findExerciseByName(name);
  return exercise ? tr(`catalog.exercises.${exercise.id}`) : name || '';
};
export const muscleName = value => fromMap(MUSCLE_KEYS, 'muscles', value);
export const equipmentName = value => fromMap(EQUIPMENT_KEYS, 'equipment', value);
export const difficultyName = value => fromMap(DIFFICULTY_KEYS, 'difficulty', value);

export const challengeTitle = challenge =>
  challenge?.id ? tr(`catalog.challenges.${challenge.id}.title`) : challenge?.title || '';
export const challengeBadge = challenge =>
  challenge?.id ? tr(`catalog.challenges.${challenge.id}.badge`) : challenge?.badge || '';
export const challengeCategory = challenge =>
  challenge?.category ? tr(`catalog.challengeCategories.${challenge.category}`) : '';
