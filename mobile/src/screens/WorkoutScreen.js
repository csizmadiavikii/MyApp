import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LIBRARY_EXERCISE_IDS,
  LIBRARY_TARGETS,
  QUICK_WORKOUTS,
  WORKOUT_PLANS,
  exercisesFor,
  getExercise,
} from '../data/exerciseCatalog';
import ExerciseGuideModal from '../components/ExerciseGuideModal';
import { useI18n } from '../i18n/I18nContext';
import { difficultyName, equipmentName, exerciseName, muscleName } from '../i18n/catalogText';
import { getCycleInfo } from '../utils/cycleUtils';
import { getTodayCheckIn, getTodayWorkout } from '../utils/todayWorkout';
import { ThemedStatusBar, useStyles, useTheme } from '../theme/ThemeContext';

const ALL = 'all';

const muscleFilters = [ALL, 'Mell', 'Hát', 'Láb', 'Váll', 'Kar'];
const libraryExercises = LIBRARY_EXERCISE_IDS.map(id => getExercise(id));
const equipmentFilters = [ALL, ...new Set(libraryExercises.map(exercise => exercise.equipment))];

const randomDurationOptions = [
  { value: 10, labelKey: 'workout.random.duration10' },
  { value: 20, labelKey: 'workout.random.duration20' },
  { value: 35, labelKey: 'workout.random.duration30Plus' },
];

const WORKOUT_TYPE = {
  recommended: 'recommended',
  plan: 'plan',
  quick: 'quick',
  random: 'random',
};

const randomEquipmentOptions = ['Saját testsúly', 'Súlyzó', 'Gép'];

const RANDOM_EQUIPMENT_PREFERENCE = {
  'Saját testsúly': 'Saját testsúly',
  Súlyzó: 'Súlyzó',
  Gép: 'Gép + súlyzó',
};
const randomIntensityOptions = ['Könnyű', 'Közepes', 'Nehéz'];

function createStarterWorkout({ title, duration, difficulty, equipment, type, exercises }) {
  return {
    id: `${Date.now()}-${title}`,
    title,
    duration,
    difficulty,
    equipment,
    type,
    mainMuscle: exercises?.[0]?.muscle_group || 'Teljes test',

    exercises: exercises.map(exercise => ({
      name: exercise.name,
      muscle_group: exercise.muscle_group,
      equipment: exercise.equipment || equipment,
      effort: 3,
      sets: [0, 1, 2].map(() => ({ reps: '10', weight: '' })),
    })),
  };
}

export default function WorkoutScreen({ navigation, user, recommendation }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState(ALL);
  const [equipment, setEquipment] = useState(ALL);
  const [randomTime, setRandomTime] = useState(20);
  const [randomEquipment, setRandomEquipment] = useState('Saját testsúly');
  const [randomIntensity, setRandomIntensity] = useState('Közepes');

  const [guideExerciseId, setGuideExerciseId] = useState(null);
  const cycle = getCycleInfo(user?.profile);
  const todayWorkout = getTodayWorkout({
    cycle,
    recommendation,
    checkIn: getTodayCheckIn(user?.cycleCheckIns),
    profile: user?.profile,
  });

  const filteredExercises = libraryExercises.filter(exercise => {
    const normalizedSearch = search.trim().toLowerCase();

    const searchable = [
      exercise.name,
      exerciseName(exercise.name),
      t(`catalog.library.${exercise.id}.muscles`),
    ]
      .join(' ')
      .toLowerCase();
    const matchesSearch = !normalizedSearch || searchable.includes(normalizedSearch);
    const matchesMuscle = muscle === ALL || LIBRARY_TARGETS[exercise.id].includes(muscle);
    const matchesEquipment = equipment === ALL || exercise.equipment === equipment;
    return matchesSearch && matchesMuscle && matchesEquipment;
  });

  const openStarter = starterWorkout => navigation?.navigate('Add', { starterWorkout });

  const startRecommendedWorkout = () => {
    openStarter(
      createStarterWorkout({
        title: todayWorkout.title,
        duration: todayWorkout.duration,
        difficulty: todayWorkout.difficulty,
        equipment: todayWorkout.equipment,
        type: WORKOUT_TYPE.recommended,
        exercises: todayWorkout.exercises,
      }),
    );
  };

  const startCatalogWorkout = (item, title, type) => {
    const exercises = exercisesFor(item.set, user?.profile?.equipment);
    openStarter(
      createStarterWorkout({
        title,
        duration: item.duration,
        difficulty: item.difficulty,
        equipment: exercises[0]?.equipment || user?.profile?.equipment || 'Saját testsúly',
        type,
        exercises,
      }),
    );
  };

  const chooseForMe = () => {
    const set =
      randomEquipment === 'Saját testsúly'
        ? 'bodyweight'
        : randomEquipment === 'Gép'
        ? 'machine'
        : randomIntensity === 'Nehéz'
        ? 'strength'
        : 'general';
    const exerciseSource = exercisesFor(set, RANDOM_EQUIPMENT_PREFERENCE[randomEquipment]);
    const title =
      randomEquipment === 'Saját testsúly'
        ? t('workout.random.bodyweightTitle', { minutes: randomTime })
        : randomEquipment === 'Gép'
        ? t('workout.random.machineTitle', { minutes: randomTime })
        : randomIntensity === 'Nehéz'
        ? t('workout.random.strengthTitle')
        : t('workout.random.fullBodyTitle', { minutes: randomTime });

    openStarter(
      createStarterWorkout({
        title,
        duration: randomTime,
        difficulty: randomIntensity,
        equipment: randomEquipment,
        type: WORKOUT_TYPE.random,
        exercises: exerciseSource,
      }),
    );
  };

  const filterLabel = (value, toLabel) => (value === ALL ? t('workout.all') : toLabel(value));

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedStatusBar />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.recommendedCard}>
          <View style={styles.recommendedTop}>
            <View>
              <Text style={styles.heroEyebrow}>{t('workout.recommendedEyebrow')}</Text>
              <Text style={styles.recommendedTitle}>
                {todayWorkout.title}
              </Text>
            </View>
            <Text style={styles.recommendedMeta}>
              {t('common.minutesValue', { count: todayWorkout.duration })}
            </Text>
          </View>

          <View style={styles.recommendedStats}>
            <MiniStat value={todayWorkout.difficultyLabel} label={t('workout.difficulty')} />
            <MiniStat value={todayWorkout.equipmentLabel} label={t('workout.equipment')} />
            <MiniStat value={`${todayWorkout.exerciseCount}`} label={t('workout.exercises')} />
          </View>

          <TouchableOpacity
            style={styles.heroButton}
            onPress={startRecommendedWorkout}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.heroButtonText}>{t('workout.startWorkout')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{t('workout.eyebrow')}</Text>
            <Text style={styles.title}>{t('workout.title')}</Text>
          </View>
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>
              {t('workout.planCount', { count: WORKOUT_PLANS.length })}
            </Text>
          </View>
        </View>

        <View style={styles.searchCard}>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('workout.searchPlaceholder')}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel={t('workout.searchPlaceholder')}
            style={styles.searchInput}
          />

          <FilterGroup
            title={t('workout.muscleFilter')}
            options={muscleFilters.map(value => ({ value, label: filterLabel(value, muscleName) }))}
            value={muscle}
            onChange={setMuscle}
          />
          <FilterGroup
            title={t('workout.equipmentFilter')}
            options={equipmentFilters.map(value => ({ value, label: filterLabel(value, equipmentName) }))}
            value={equipment}
            onChange={setEquipment}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('workout.plansTitle')}</Text>
          <Text style={styles.sectionLink}>{t('workout.plansHint')}</Text>
        </View>
        <View style={styles.planGrid}>
          {WORKOUT_PLANS.map(plan => {
            const title = t(`catalog.plans.${plan.id}.title`);
            return (
              <TouchableOpacity
                key={plan.id}
                style={styles.planCard}
                onPress={() => startCatalogWorkout(plan, title, WORKOUT_TYPE.plan)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={t('workout.startPlanLabel', { title, minutes: plan.duration })}
              >
                <Text style={styles.planTitle}>{title}</Text>
                <Text style={styles.planSubtitle}>{t(`catalog.plans.${plan.id}.subtitle`)}</Text>
                <Text style={styles.planLevel}>
                  {difficultyName(plan.difficulty)} · {t('common.minutesValue', { count: plan.duration })}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('workout.exercisesTitle')}</Text>
          <Text style={styles.sectionLink}>
            {t('workout.results', { count: filteredExercises.length })}
          </Text>
        </View>
        {filteredExercises.map(exercise => (
          <TouchableOpacity
            key={exercise.id}
            style={styles.exerciseCard}
            onPress={() => setGuideExerciseId(exercise.id)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={exerciseName(exercise.name)}
            accessibilityHint={t('exerciseGuide.openHint')}
          >
            {                                                                      }
            <View style={styles.videoPreview}>
              <Image
                source={exercise.image}
                style={styles.exerciseImage}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
            </View>
            <View style={styles.exerciseInfo}>
              <View style={styles.exerciseTitleRow}>
                <Text style={styles.exerciseTitle}>{exerciseName(exercise.name)}</Text>
                <Text style={styles.exerciseTag}>{equipmentName(exercise.equipment)}</Text>
              </View>
              <Text style={styles.exerciseText}>{t(`catalog.library.${exercise.id}.muscles`)}</Text>
              <Text style={styles.exerciseMistake}>{t(`catalog.library.${exercise.id}.tip`)}</Text>
            </View>
          </TouchableOpacity>
        ))}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('workout.quickTitle')}</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {QUICK_WORKOUTS.map(workout => {
            const title = t(`catalog.quick.${workout.id}`);
            return (
              <TouchableOpacity
                key={workout.id}
                style={styles.quickCard}
                onPress={() => startCatalogWorkout(workout, title, WORKOUT_TYPE.quick)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={t('workout.startPlanLabel', { title, minutes: workout.duration })}
              >
                <Text style={styles.quickTime}>{workout.duration}</Text>
                <Text style={styles.quickUnit}>{t('workout.quickUnit')}</Text>
                <Text style={styles.quickTitle}>{title}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.randomCard}>
          <Text style={styles.randomTitle}>{t('workout.random.title')}</Text>
          <Text style={styles.randomSubtitle}>{t('workout.random.subtitle')}</Text>

          <FilterGroup
            title={t('workout.random.time')}
            options={randomDurationOptions.map(option => ({ value: option.value, label: t(option.labelKey) }))}
            value={randomTime}
            onChange={setRandomTime}
          />
          <FilterGroup
            title={t('workout.random.equipment')}
            options={randomEquipmentOptions.map(value => ({ value, label: equipmentName(value) }))}
            value={randomEquipment}
            onChange={setRandomEquipment}
          />
          <FilterGroup
            title={t('workout.random.intensity')}
            options={randomIntensityOptions.map(value => ({ value, label: difficultyName(value) }))}
            value={randomIntensity}
            onChange={setRandomIntensity}
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={chooseForMe}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>{t('workout.random.button')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <ExerciseGuideModal exerciseId={guideExerciseId} onClose={() => setGuideExerciseId(null)} />
    </SafeAreaView>
  );
}

function FilterGroup({ title, options, value, onChange }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.filterGroup}>
      <Text style={styles.filterTitle}>{title}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {options.map(option => (
          <TouchableOpacity
            key={String(option.value)}
            style={[styles.chip, value === option.value && styles.chipActive]}
            onPress={() => onChange(option.value)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ selected: value === option.value }}
          >
            <Text
              style={[
                styles.chipText,
                value === option.value && styles.chipTextActive,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function MiniStat({ value, label }) {
  const styles = useStyles(createStyles);

  const singleWord = !/[\s–-]/.test(String(value));
  return (
    <View style={styles.miniStat}>
      <Text
        style={styles.miniStatValue}
        numberOfLines={singleWord ? 1 : 2}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {value}
      </Text>
      <Text style={styles.miniStatLabel}>
        {label}
      </Text>
    </View>
  );
}

const createStyles = c =>
  StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: c.background,
  },
  container: {
    flex: 1,
    backgroundColor: c.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 115,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  eyebrow: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  title: {
    color: c.text,
    fontSize: 28,
    fontWeight: '900',
  },

  headerText: {
    flex: 1,
    paddingRight: 10,
  },
  headerBadge: {
    flexShrink: 0,
    backgroundColor: c.surface,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  headerBadgeText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  searchCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 14,
    marginBottom: 16,
  },
  searchInput: {
    minHeight: 48,
    backgroundColor: c.surfaceAlt,
    borderRadius: 15,
    paddingHorizontal: 14,
    color: c.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 14,
  },
  filterGroup: {
    marginBottom: 12,
  },
  filterTitle: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
  },
  chipRow: {
    gap: 8,
    paddingRight: 4,
  },
  chip: {
    minHeight: 36,
    borderRadius: 13,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceAlt,
  },
  chipActive: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
  },
  chipText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  chipTextActive: {
    color: c.accentText,
  },
  recommendedCard: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
  },
  recommendedTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  heroEyebrow: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  recommendedTitle: {
    color: c.text,
    fontSize: 24,
    fontWeight: '900',
    maxWidth: 220,
  },
  recommendedMeta: {
    color: c.accentText,
    fontSize: 14,
    fontWeight: '900',
  },
  recommendedStats: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 16,
  },

  miniStat: {
    flex: 1,
    backgroundColor: c.onAccentTrack,
    borderRadius: 14,
    padding: 10,
  },
  miniStatValue: {
    color: c.text,
    fontSize: 14,
    fontWeight: '900',
  },
  miniStatLabel: {
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  heroButton: {
    backgroundColor: c.accent,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 15,
  },
  heroButtonText: {
    color: c.onAccent,
    fontSize: 16,
    fontWeight: '900',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    color: c.text,
    fontSize: 18,
    fontWeight: '900',
  },
  sectionLink: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '800',
  },
  planGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  planCard: {
    width: '48.5%',
    minHeight: 112,
    backgroundColor: c.surface,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'space-between',
  },
  planTitle: {
    color: c.text,
    fontSize: 16,
    fontWeight: '900',
  },
  planSubtitle: {
    color: c.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  planLevel: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
  },
  exerciseCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 12,
    marginBottom: 12,
  },
  videoPreview: {
    height: 120,
    borderRadius: 16,
    backgroundColor: c.surfaceAlt,
    marginBottom: 12,
    overflow: 'hidden',
  },
  exerciseImage: {
    width: '100%',
    height: '100%',
  },
  exerciseInfo: {
    gap: 6,
  },
  exerciseTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  exerciseTitle: {
    color: c.text,
    fontSize: 17,
    fontWeight: '900',
    flex: 1,
  },
  exerciseTag: {
    color: c.accentText,
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
    borderRadius: 12,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: '900',
  },
  exerciseText: {
    color: c.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  exerciseMistake: {
    color: c.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  horizontalList: {
    gap: 10,
    paddingRight: 16,
    marginBottom: 16,
  },
  quickCard: {
    width: 126,
    minHeight: 132,
    backgroundColor: c.surfaceAlt,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'space-between',
  },
  quickTime: {
    color: c.accentText,
    fontSize: 36,
    fontWeight: '900',
  },
  quickUnit: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '800',
    marginTop: -6,
  },
  quickTitle: {
    color: c.text,
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 19,
  },
  randomCard: {
    backgroundColor: c.surfaceNavy,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
  },
  randomTitle: {
    color: c.text,
    fontSize: 21,
    fontWeight: '900',
    marginBottom: 6,
  },
  randomSubtitle: {
    color: c.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  primaryButton: {
    backgroundColor: c.accent,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 15,
    marginTop: 2,
  },
  primaryButtonText: {
    color: c.onAccent,
    fontSize: 16,
    fontWeight: '900',
  },
});
