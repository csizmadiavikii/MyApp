import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimeField from '../components/DateTimeField';
import { saveWorkout as saveWorkoutRequest } from '../services/authService';
import { useWorkouts } from '../hooks/useWorkouts';
import { getExerciseHistory, getWorkoutVolume } from '../utils/workoutStats';
import { toLocalDateKey } from '../utils/cycleUtils';
import { getWorkoutTiming } from '../utils/workoutTiming';
import { DEFAULT_EFFORT, getWorkoutScore } from '../utils/workoutScore';
import {
  BODYWEIGHT_REP_RANGES,
  REP_RANGES,
  completedSets,
  defaultRepRange,
  exerciseSessions,
  isBodyweight,
  parseNumber,
  recommendNextWeight,
} from '../utils/nextWeight';
import { EXERCISES, MUSCLE_GROUPS, findExerciseByName } from '../data/exerciseCatalog';
import { useI18n } from '../i18n/I18nContext';
import { difficultyName, equipmentName, exerciseName, muscleName } from '../i18n/catalogText';
import { LIMITS, XP_PER_WORKOUT } from '../../../shared/rules';
import { ThemedStatusBar, useStyles, useTheme } from '../theme/ThemeContext';

const MAX_REPS = LIMITS.maxRepsPerSet;
const MAX_WEIGHT = LIMITS.maxWeightKg;
const DEFAULT_LENGTH_MINUTES = 60;
const EFFORT_VALUES = [1, 2, 3, 4, 5];

export const SUCCESS_MESSAGE_MS = 1800;

const newClientId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

let nextKey = 0;
const newKey = () => `k${(nextKey += 1)}`;
const blankSet = () => ({ key: newKey(), reps: '', weight: '' });

function lastRecordedWeight(workouts, name) {
  const last = exerciseSessions(workouts, name)[0];
  const top = last ? Math.max(...last.sets.map(set => set.weight)) : 0;
  return top > 0 ? String(top) : '';
}

function defaultTimes(now = new Date(), lengthMinutes = DEFAULT_LENGTH_MINUTES) {
  const end = new Date(now);
  end.setSeconds(0, 0);
  let start = new Date(end.getTime() - lengthMinutes * 60000);
  if (start.getDate() !== end.getDate()) {
    start = new Date(end);
    start.setHours(0, 0, 0, 0);
  }
  return { date: end, start, end };
}

function isValidReps(value) {
  const reps = parseNumber(value);
  return Number.isInteger(reps) && reps >= 1 && reps <= MAX_REPS;
}

function isValidWeight(value) {
  if (String(value ?? '').trim() === '') return true;
  const weight = parseNumber(value);
  return Number.isFinite(weight) && weight >= 0 && weight <= MAX_WEIGHT;
}

const isBlankSet = set => String(set.reps).trim() === '' && String(set.weight).trim() === '';

function sameRange(a, b) {
  return a && b && a.min === b.min && a.max === b.max;
}

function lastRepRange(workouts, name, options) {
  const sorted = [...workouts].sort(
    (a, b) => new Date(b.date || b.savedAt || 0) - new Date(a.date || a.savedAt || 0),
  );
  for (const workout of sorted) {
    const saved = (workout.exercises || []).find(exercise => exercise.exercise_name === name);
    const range = saved?.target_reps;
    if (range) return options.find(option => sameRange(option, range)) || null;
  }
  return null;
}

function formatNumber(value, locale) {
  return Number(value).toLocaleString(locale, { maximumFractionDigits: 1 });
}

export default function AddScreen({
  navigation,
  route,
  token,
  onUserUpdate,
  onRecommendationUpdate,
}) {
  const { colors, scheme } = useTheme();
  const styles = useStyles(createStyles);
  const { t, locale } = useI18n();
  const initialTimes = useMemo(() => defaultTimes(), []);
  const [workoutName, setWorkoutName] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(initialTimes.date);
  const [startTime, setStartTime] = useState(initialTimes.start);
  const [endTime, setEndTime] = useState(initialTimes.end);
  const [workoutType, setWorkoutType] = useState('');
  const [exercises, setExercises] = useState([]);

  const [pickerFor, setPickerFor] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const successTimerRef = useRef(null);
  const [loadedStarterId, setLoadedStarterId] = useState(null);

  const {
    workouts: pastWorkouts,
    status: historyStatus,
    reload: reloadHistory,
  } = useWorkouts(token);
  const clientIdRef = useRef(newClientId());
  const savingRef = useRef(false);

  const dirtyRef = useRef(false);
  const markDirty = () => {
    dirtyRef.current = true;
  };

  const resetForm = useCallback(() => {
    const times = defaultTimes();
    setWorkoutName('');
    setNotes('');
    setDate(times.date);
    setStartTime(times.start);
    setEndTime(times.end);
    setWorkoutType('');
    setExercises([]);
    dirtyRef.current = false;
  }, []);

  useEffect(() => {
    if (!navigation?.addListener) return undefined;
    return navigation.addListener('focus', () => {
      if (!dirtyRef.current && !route?.params?.starterWorkout) resetForm();
    });
  }, [navigation, resetForm, route?.params?.starterWorkout]);

  useEffect(() => {
    const starterWorkout = route?.params?.starterWorkout;
    if (!starterWorkout || starterWorkout.id === loadedStarterId) return;

    const { start, end } = defaultTimes(new Date(), starterWorkout.duration || DEFAULT_LENGTH_MINUTES);

    setWorkoutName(starterWorkout.title || '');
    setWorkoutType(starterWorkout.type || '');
    setDate(start);
    setStartTime(start);
    setEndTime(end);
    setExercises(
      (starterWorkout.exercises || []).map(exercise => ({
        key: newKey(),
        name: exercise.name,
        muscle_group: exercise.muscle_group || findExerciseByName(exercise.name)?.muscle_group || '',
        equipment: exercise.equipment || '',
        effort: exercise.effort || DEFAULT_EFFORT,
        repRange: defaultRepRange(exercise),

        fillWeight: !isBodyweight(exercise),
        sets: (exercise.sets || []).map(set => ({
          key: newKey(),
          reps: String(set.reps ?? ''),

          weight: Number(set.weight) > 0 ? String(set.weight) : '',
        })),
      })),
    );
    setNotes(
      t('add.starterNote', {
        difficulty: difficultyName(starterWorkout.difficulty || 'Közepes'),
        equipment: equipmentName(starterWorkout.equipment),
      }),
    );
    clientIdRef.current = newClientId();
    dirtyRef.current = true;
    setLoadedStarterId(starterWorkout.id);
  }, [loadedStarterId, route?.params?.starterWorkout, t]);

  const timing = getWorkoutTiming(date, startTime, endTime);
  const historyReady = historyStatus === 'ready';

  useEffect(() => {
    if (!historyReady || !exercises.some(exercise => exercise.fillWeight)) return;
    setExercises(current =>
      current.map(exercise => {
        if (!exercise.fillWeight) return exercise;
        const weight = lastRecordedWeight(pastWorkouts, exercise.name);
        return {
          ...exercise,
          fillWeight: false,
          sets: weight ? exercise.sets.map(set => (set.weight === '' ? { ...set, weight } : set)) : exercise.sets,
        };
      }),
    );
  }, [historyReady, exercises, pastWorkouts]);

  const updateExercises = updater => {
    markDirty();
    setExercises(current => updater(current));
  };

  const updateExercise = (key, changes) =>
    updateExercises(current =>
      current.map(exercise =>
        exercise.key === key
          ? { ...exercise, ...(typeof changes === 'function' ? changes(exercise) : changes) }
          : exercise,
      ),
    );

  const exerciseFor = name => {
    const entry = findExerciseByName(name);
    const exercise = { name, muscle_group: entry?.muscle_group || '', equipment: entry?.equipment || '' };
    const options = isBodyweight(exercise) ? BODYWEIGHT_REP_RANGES : REP_RANGES;
    return {
      ...exercise,
      repRange: (historyReady && lastRepRange(pastWorkouts, name, options)) || defaultRepRange(exercise),
    };
  };

  const pickExercise = name => {
    if (pickerFor === 'new') {
      updateExercises(current => [
        ...current,
        { key: newKey(), effort: DEFAULT_EFFORT, sets: [blankSet()], ...exerciseFor(name) },
      ]);
    } else if (pickerFor) {

      updateExercise(pickerFor, exerciseFor(name));
    }
    setPickerFor(null);
  };

  const removeExercise = key =>
    updateExercises(current => current.filter(exercise => exercise.key !== key));

  const addSet = key =>
    updateExercise(key, exercise => {

      const last = exercise.sets[exercise.sets.length - 1];
      return { sets: [...exercise.sets, { ...blankSet(), weight: last?.weight || '' }] };
    });

  const removeSet = (key, setKey) =>
    updateExercise(key, exercise => ({ sets: exercise.sets.filter(set => set.key !== setKey) }));

  const changeSet = (key, setKey, field, value) =>
    updateExercise(key, exercise => ({
      ...(field === 'weight' && { fillWeight: false }),
      sets: exercise.sets.map(set => (set.key === setKey ? { ...set, [field]: value } : set)),
    }));

  const copyLastSets = (key, session) =>
    updateExercise(key, {
      sets: session.sets.map(set => ({
        key: newKey(),
        reps: String(set.reps),
        weight: set.weight > 0 ? String(set.weight) : '',
      })),
    });

  const validSets = exercise =>
    exercise.sets
      .filter(set => !isBlankSet(set) && isValidReps(set.reps) && isValidWeight(set.weight))
      .map(set => ({ reps: parseNumber(set.reps), weight: parseNumber(set.weight) || 0 }));

  const loggedExercises = exercises.map(exercise => ({ sets: validSets(exercise) }));
  const totals = {
    sets: loggedExercises.reduce((sum, exercise) => sum + exercise.sets.length, 0),
    volume: getWorkoutVolume({ exercises: loggedExercises }),
  };

  const sessionsFor = name => (historyReady ? exerciseSessions(pastWorkouts, name) : []);

  const recommendationFor = exercise =>
    recommendNextWeight({
      exercise,
      currentSets: exercise.sets,
      effort: exercise.effort,
      sessions: sessionsFor(exercise.name),
      repRange: exercise.repRange,
    });

  const topSet = sets =>
    sets.reduce(
      (top, set) =>
        set.weight > top.weight || (set.weight === top.weight && set.reps > top.reps) ? set : top,
      { weight: 0, reps: 0 },
    );

  const beatsRecord = (top, best) =>
    top.weight > best.weight || (top.weight === best.weight && top.reps > best.reps);

  const newRecord = (() => {
    if (!historyReady) return null;
    for (const exercise of exercises) {
      const { best } = getExerciseHistory(pastWorkouts, exercise.name);
      const top = topSet(completedSets(exercise.sets));
      if (best && top.weight > 0 && beatsRecord(top, best)) return { exercise, top, best };
    }
    return null;
  })();

  const defaultWorkoutName = () => {
    const muscles = [...new Set(exercises.map(exercise => exercise.muscle_group).filter(Boolean))];
    return muscles.length
      ? t('add.defaultName', { muscles: muscles.slice(0, 2).map(muscleName).join(' + ') })
      : t('add.defaultNameGeneric');
  };

  const validate = () => {
    if (!workoutName.trim() && exercises.length === 0) return t('add.missingText');
    if (!timing.valid) return t('add.timingInvalid');
    if (timing.minutes < 1) return t('add.durationZero');

    if (timing.start.getTime() > Date.now() + LIMITS.futureToleranceMinutes * 60000) {
      return t('add.futureTime');
    }
    if (savedTiming().minutes < 1) return t('add.durationZero');

    for (const exercise of exercises) {
      const label = exerciseName(exercise.name);
      const rows = exercise.sets.filter(set => !isBlankSet(set));
      if (rows.length === 0) return t('add.noSets', { exercise: label });
      for (const [index, set] of rows.entries()) {
        if (!isValidReps(set.reps)) return t('add.invalidReps', { exercise: label, set: index + 1 });
        if (!isValidWeight(set.weight)) return t('add.invalidWeight', { exercise: label, set: index + 1 });
      }
    }
    return null;
  };

  const finishSuccess = useCallback(() => {
    clearTimeout(successTimerRef.current);
    successTimerRef.current = null;
    setShowSuccess(false);
    if (navigation?.isFocused && !navigation.isFocused()) return;
    if (navigation?.canGoBack?.()) navigation.goBack();
    else navigation?.navigate?.('Home');
  }, [navigation]);

  useEffect(() => () => clearTimeout(successTimerRef.current), []);

  const savedTiming = () => {
    const now = new Date();
    now.setSeconds(0, 0);
    if (timing.end <= now) return timing;
    return { ...timing, end: now, minutes: Math.max(Math.round((now - timing.start) / 60000), 0) };
  };

  const saveWorkout = async () => {

    if (savingRef.current) return;

    const problem = validate();
    if (problem) {
      Alert.alert(t('add.missingTitle'), problem);
      return;
    }

    const saved = savedTiming();
    const payload = {
      client_id: clientIdRef.current,
      workout_name: workoutName.trim() || defaultWorkoutName(),
      duration: saved.minutes,
      notes: notes.trim(),
      date: saved.start.toISOString(),
      start_time: saved.start.toISOString(),
      end_time: saved.end.toISOString(),

      local_date: toLocalDateKey(timing.start),
      local_start_hour: timing.start.getHours(),
      workout_type: workoutType,
      workout_score: getWorkoutScore({
        volume: totals.volume,
        sets: totals.sets,
        efforts: exercises.map(exercise => exercise.effort),
      }),
      exercises: exercises.map((exercise, index) => {
        const recommendation = recommendationFor(exercise);
        return {
          exercise_name: exercise.name,
          muscle_group: exercise.muscle_group || findExerciseByName(exercise.name)?.muscle_group || '',
          equipment: exercise.equipment,
          effort: exercise.effort,
          target_reps: exercise.repRange,

          next_weight_kg: recommendation.weight === null ? null : Number(recommendation.weight.toFixed(1)),
          order_index: index,
          sets: validSets(exercise),
        };
      }),
    };

    savingRef.current = true;
    setIsSaving(true);

    try {
      const data = await saveWorkoutRequest(token, payload);
      if (data.user) onUserUpdate?.(data.user);
      if (data.recommendation) onRecommendationUpdate?.(data.recommendation);
      resetForm();
      clientIdRef.current = newClientId();
      reloadHistory();

      setShowSuccess(true);
      AccessibilityInfo.announceForAccessibility?.(`${t('add.saved')} ${t('add.savedText')}`);
      successTimerRef.current = setTimeout(finishSuccess, SUCCESS_MESSAGE_MS);
    } catch (err) {

      Alert.alert(t('add.saveFailed'), err.message || t('add.tryAgain'));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const durationText = !timing.valid
    ? t('add.timingInvalid')
    : timing.minutes < 1
    ? t('add.durationZero')
    : t('add.durationValue', { minutes: timing.minutes });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedStatusBar />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title} accessibilityRole="header">{t('add.title')}</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('add.details')}</Text>

          <Text style={styles.fieldLabel}>{t('add.nameLabel')}</Text>
          <TextInput
            style={styles.input}
            value={workoutName}
            onChangeText={value => {
              markDirty();
              setWorkoutName(value);
            }}
            placeholder={t('add.namePlaceholder')}
            placeholderTextColor={colors.placeholder}
            accessibilityLabel={t('add.nameLabel')}
            returnKeyType="done"
            maxLength={LIMITS.workoutName}
          />

          <DateTimeField
            label={t('add.dateLabel')}
            mode="date"
            value={date}
            maximumDate={new Date()}
            locale={locale}
            scheme={scheme}
            styles={styles}
            onChange={value => {
              markDirty();
              setDate(value);
            }}
          />

          <View style={styles.timeRow}>
            <View style={styles.timeCell}>
              <DateTimeField
                label={t('add.startTime')}
                mode="time"
                value={startTime}
                locale={locale}
                scheme={scheme}
                styles={styles}
                onChange={value => {
                  markDirty();
                  setStartTime(value);
                }}
              />
            </View>
            <View style={styles.timeCell}>
              <DateTimeField
                label={t('add.endTime')}
                mode="time"
                value={endTime}
                locale={locale}
                scheme={scheme}
                styles={styles}
                onChange={value => {
                  markDirty();
                  setEndTime(value);
                }}
              />
            </View>
          </View>

          <View
            style={[styles.durationPill, (!timing.valid || timing.minutes < 1) && styles.durationPillError]}
            accessibilityLabel={`${t('add.duration')}: ${durationText}`}
          >
            <Text style={styles.durationLabel}>{t('add.duration')}</Text>
            <Text
              style={[styles.durationValue, (!timing.valid || timing.minutes < 1) && styles.errorText]}
            >
              {durationText}
            </Text>
          </View>
          {timing.valid && timing.crossesMidnight && (
            <Text style={styles.hint}>{t('add.crossesMidnight')}</Text>
          )}

          <Text style={styles.fieldLabel}>{t('add.notes')}</Text>
          <TextInput
            placeholder={t('add.notesPlaceholder')}
            placeholderTextColor={colors.placeholder}
            style={[styles.input, styles.notesInput]}
            value={notes}
            multiline
            onChangeText={value => {
              markDirty();
              setNotes(value);
            }}
            accessibilityLabel={t('add.notes')}
            maxLength={LIMITS.workoutNotes}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('add.exercisesTitle')}</Text>
          {historyStatus === 'loading' && <Text style={styles.hint}>{t('add.history.loading')}</Text>}
        </View>

        {historyStatus === 'error' && (
          <View style={styles.noticeCard}>
            <Text style={styles.noticeText}>{t('add.history.failed')}</Text>
            <TouchableOpacity
              onPress={reloadHistory}
              accessibilityRole="button"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.linkText}>{t('add.history.retry')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {exercises.length === 0 && <Text style={styles.emptyText}>{t('add.emptyExercises')}</Text>}

        {exercises.map(exercise => (
          <ExerciseCard
            key={exercise.key}
            exercise={exercise}
            recommendation={recommendationFor(exercise)}
            history={historyReady ? getExerciseHistory(pastWorkouts, exercise.name) : null}
            lastSession={sessionsFor(exercise.name)[0] || null}
            historyStatus={historyStatus}
            styles={styles}
            colors={colors}
            t={t}
            locale={locale}
            onChangeExercise={() => setPickerFor(exercise.key)}
            onRemove={() => removeExercise(exercise.key)}
            onRepRange={repRange => updateExercise(exercise.key, { repRange })}
            onEffort={effort => updateExercise(exercise.key, { effort })}
            onChangeSet={(setKey, field, value) => changeSet(exercise.key, setKey, field, value)}
            onRemoveSet={setKey => removeSet(exercise.key, setKey)}
            onAddSet={() => addSet(exercise.key)}
            onCopyLast={session => copyLastSets(exercise.key, session)}
          />
        ))}

        <TouchableOpacity
          onPress={() => setPickerFor('new')}
          style={styles.addExerciseButton}
          accessibilityRole="button"
        >
          <Text style={styles.addExerciseText}>{`+ ${t('add.addExercise')}`}</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <View style={styles.statsRow}>
            <Stat label={t('add.summary.exercises')} value={exercises.length} styles={styles} />
            <Stat label={t('add.summary.sets')} value={totals.sets} styles={styles} />
            <Stat
              label={t('add.summary.volume')}
              value={formatNumber(Math.round(totals.volume), locale)}
              styles={styles}
            />
          </View>
          <Text style={styles.xpText}>{t('add.summary.xp', { xp: XP_PER_WORKOUT })}</Text>

          {newRecord && (
            <View style={styles.recordBanner}>
              <Text style={styles.recordTitle}>{t('add.newRecordTitle')}</Text>
              <Text style={styles.recordText}>
                {t('add.newRecordText', {
                  exercise: exerciseName(newRecord.exercise.name),
                  weight: formatNumber(newRecord.top.weight, locale),
                  reps: newRecord.top.reps,
                  bestWeight: formatNumber(newRecord.best.weight, locale),
                  bestReps: newRecord.best.reps,
                })}
              </Text>
            </View>
          )}

          <TouchableOpacity
            onPress={saveWorkout}
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            disabled={isSaving}
            accessibilityRole="button"
            accessibilityState={{ disabled: isSaving, busy: isSaving }}
          >
            <Text style={styles.saveText}>{isSaving ? t('common.saving') : t('add.save')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ExercisePicker
        visible={pickerFor !== null}
        selectedName={exercises.find(exercise => exercise.key === pickerFor)?.name}
        onPick={pickExercise}
        onClose={() => setPickerFor(null)}
        styles={styles}
        t={t}
      />

      <Modal visible={showSuccess} transparent animationType="fade" onRequestClose={finishSuccess}>
        <View style={styles.successBackdrop}>
          <TouchableOpacity
            style={styles.successCard}
            onPress={finishSuccess}
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel={`${t('add.saved')} ${t('add.savedText')}`}
            accessibilityHint={t('add.savedHint')}
          >
            <View style={styles.successBadge}>
              <Text style={styles.successCheck}>✓</Text>
            </View>
            <Text style={styles.successTitle}>{t('add.saved')}</Text>
            <Text style={styles.successText}>{t('add.savedText')}</Text>
            <View style={styles.successXp}>
              <Text style={styles.successXpText}>{t('add.savedXp', { xp: XP_PER_WORKOUT })}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Stat({ label, value, styles }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ExerciseCard({
  exercise,
  recommendation,
  history,
  lastSession,
  historyStatus,
  styles,
  colors,
  t,
  locale,
  onChangeExercise,
  onRemove,
  onRepRange,
  onEffort,
  onChangeSet,
  onRemoveSet,
  onAddSet,
  onCopyLast,
}) {
  const bodyweight = isBodyweight(exercise);
  const rangeOptions = bodyweight ? BODYWEIGHT_REP_RANGES : REP_RANGES;
  const allBlank = exercise.sets.every(isBlankSet);
  const name = exerciseName(exercise.name);

  const weightHint =
    recommendation.basis === 'history' && recommendation.weight !== null
      ? formatNumber(recommendation.weight, locale)
      : '0';

  const historyText = () => {
    if (historyStatus === 'loading') return t('add.history.loading');
    if (historyStatus === 'error' || !history) return null;
    const { last, best } = history;
    if (!last) return t('add.history.first');
    const when = last.date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
    const lastText = last.topWeight > 0
      ? t('add.history.last', { date: when, sets: last.setCount, weight: formatNumber(last.topWeight, locale), reps: last.topReps })
      : t('add.history.lastNoWeight', { date: when, sets: last.setCount });
    return best && best.weight > 0
      ? `${lastText} ${t('add.pr.best', { weight: formatNumber(best.weight, locale), reps: best.reps })}`
      : lastText;
  };

  const recommendationValue =
    recommendation.kind === 'bodyweight'
      ? t('add.next.repsValue', { value: recommendation.params.nextReps })
      : recommendation.weight !== null
      ? t('add.next.weightValue', { value: formatNumber(recommendation.weight, locale) })
      : null;
  const reasonParams = {
    ...recommendation.params,
    weight: recommendation.params.weight !== undefined ? formatNumber(recommendation.params.weight, locale) : undefined,
    next: recommendation.params.next !== undefined ? formatNumber(recommendation.params.next, locale) : undefined,
    step: recommendation.params.step !== undefined ? formatNumber(recommendation.params.step, locale) : undefined,
  };
  const historyLine = historyText();

  return (
    <View style={styles.card}>
      <View style={styles.exerciseHeader}>
        <TouchableOpacity
          style={styles.exerciseTitleButton}
          onPress={onChangeExercise}
          accessibilityRole="button"
          accessibilityLabel={t('add.changeExercise', { name })}
        >
          <Text style={styles.exerciseTitle}>{name}</Text>
          <Text style={styles.exerciseMeta}>
            {t('add.exerciseMeta', {
              muscle: muscleName(exercise.muscle_group),
              equipment: equipmentName(exercise.equipment),
            })}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={t('add.removeExercise')}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.removeText}>{t('common.delete')}</Text>
        </TouchableOpacity>
      </View>

      {!!historyLine && <Text style={styles.historyText}>{historyLine}</Text>}

      <Text style={styles.fieldLabel}>{t('add.target.label')}</Text>
      <View style={styles.chipRow}>
        {rangeOptions.map(range => {
          const selected = sameRange(range, exercise.repRange);
          return (
            <TouchableOpacity
              key={`${range.min}-${range.max}`}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => onRepRange(range)}
              accessibilityRole="button"
              accessibilityLabel={t('add.target.a11y', range)}
              accessibilityState={{ selected }}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {t('add.target.range', range)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.setHeaderRow}>
        <Text style={[styles.setHeaderText, styles.setIndexCol]} numberOfLines={1}>{t('add.setsHeader.set')}</Text>
        <Text style={[styles.setHeaderText, styles.setInputCol]}>{t('add.setsHeader.weight')}</Text>
        <Text style={[styles.setHeaderText, styles.setInputCol]}>{t('add.setsHeader.reps')}</Text>
        <View style={styles.setRemoveCol} />
      </View>

      {exercise.sets.map((set, index) => {
        const weightError = !isValidWeight(set.weight);
        const repsError = String(set.reps).trim() !== '' && !isValidReps(set.reps);
        return (
          <View key={set.key} style={styles.setRow}>
            <Text style={[styles.setIndex, styles.setIndexCol]}>{index + 1}</Text>
            <TextInput
              style={[styles.setInput, styles.setInputCol, weightError && styles.inputError]}
              value={String(set.weight)}
              onChangeText={value => onChangeSet(set.key, 'weight', value)}
              keyboardType="decimal-pad"
              placeholder={weightHint}
              placeholderTextColor={colors.placeholder}
              accessibilityLabel={t('add.weightInput', { number: index + 1 })}
              accessibilityHint={weightError ? t('add.invalidValue') : undefined}
              maxLength={6}
              selectTextOnFocus
            />
            <TextInput
              style={[styles.setInput, styles.setInputCol, repsError && styles.inputError]}
              value={String(set.reps)}
              onChangeText={value => onChangeSet(set.key, 'reps', value)}
              keyboardType="number-pad"
              placeholder={String(exercise.repRange.max)}
              placeholderTextColor={colors.placeholder}
              accessibilityLabel={t('add.repsInput', { number: index + 1 })}
              accessibilityHint={repsError ? t('add.invalidValue') : undefined}
              maxLength={4}
              selectTextOnFocus
            />
            <TouchableOpacity
              style={styles.setRemoveCol}
              onPress={() => onRemoveSet(set.key)}
              accessibilityRole="button"
              accessibilityLabel={t('add.removeSet', { number: index + 1 })}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.removeSetText}>×</Text>
            </TouchableOpacity>
          </View>
        );
      })}

      {bodyweight && <Text style={styles.hint}>{t('add.bodyweightHint')}</Text>}

      <View style={styles.setActions}>
        <TouchableOpacity onPress={onAddSet} accessibilityRole="button" style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>{`+ ${t('add.addSet')}`}</Text>
        </TouchableOpacity>
        {allBlank && lastSession && (
          <TouchableOpacity
            onPress={() => onCopyLast(lastSession)}
            accessibilityRole="button"
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>{t('add.copyLast')}</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.fieldLabel}>{t('add.effortTitle')}</Text>
      <View style={styles.chipRow}>
        {EFFORT_VALUES.map(value => {
          const selected = exercise.effort === value;
          return (
            <TouchableOpacity
              key={value}
              style={[styles.chip, styles.effortChip, selected && styles.chipSelected]}
              onPress={() => onEffort(value)}
              accessibilityRole="button"
              accessibilityLabel={t(`add.effort.${value}`)}
              accessibilityState={{ selected }}
            >
              <Text style={[styles.chipText, styles.effortChipText, selected && styles.chipTextSelected]}>
                {t(`add.effort.${value}`)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.recommendation}>
        <View style={styles.recommendationHeader}>
          <Text style={styles.recommendationTitle}>{t('add.next.title')}</Text>
          <View style={[styles.kindBadge, styles[`kind_${recommendation.kind}`]]}>
            <Text style={[styles.kindBadgeText, recommendation.kind === 'increase' && styles.kindBadgeTextOnAccent]}>
              {t(`add.next.kind.${recommendation.kind}`)}
            </Text>
          </View>
        </View>
        {!!recommendationValue && <Text style={styles.recommendationValue}>{recommendationValue}</Text>}
        <Text style={styles.recommendationReason}>
          {t(`add.next.reason.${recommendation.reason}`, reasonParams)}
        </Text>
        {!!recommendation.basis && (
          <Text style={styles.recommendationBasis}>
            {t(recommendation.basis === 'current' ? 'add.next.basisCurrent' : 'add.next.basisHistory')}
          </Text>
        )}
      </View>
    </View>
  );
}

function ExercisePicker({ visible, selectedName, onPick, onClose, styles, t }) {
  const [muscle, setMuscle] = useState(null);
  const list = muscle ? EXERCISES.filter(entry => entry.muscle_group === muscle) : EXERCISES;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle} accessibilityRole="header">{t('add.picker.title')}</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.linkText}>{t('add.picker.close')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.pickerFilters}
            contentContainerStyle={styles.filterRow}
          >
            {[null, ...MUSCLE_GROUPS].map(group => {
              const selected = muscle === group;
              const label = group ? muscleName(group) : t('add.picker.all');
              return (
                <TouchableOpacity
                  key={group || 'all'}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => setMuscle(group)}
                  accessibilityRole="button"
                  accessibilityLabel={t('add.picker.filterLabel', { muscle: label })}
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled">
            {list.map(entry => {
              const selected = entry.name === selectedName;
              return (
                <TouchableOpacity
                  key={entry.id}
                  style={[styles.pickerItem, selected && styles.pickerItemSelected]}
                  onPress={() => onPick(entry.name)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={styles.pickerItemTitle}>{exerciseName(entry.name)}</Text>
                  <Text style={styles.pickerItemMeta}>
                    {t('add.exerciseMeta', {
                      muscle: muscleName(entry.muscle_group),
                      equipment: equipmentName(entry.equipment),
                    })}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = c =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: c.backgroundAlt },
    screen: { flex: 1, backgroundColor: c.backgroundAlt },
    scrollContent: { padding: 16, paddingBottom: 120 },
    title: { color: c.text, fontSize: 28, fontWeight: '900', marginBottom: 16 },
    card: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 20,
      padding: 16,
      marginBottom: 14,
    },
    cardTitle: { color: c.text, fontSize: 17, fontWeight: '900', marginBottom: 12 },
    fieldLabel: {
      color: c.textLabel,
      fontSize: 12,
      fontWeight: '800',
      marginBottom: 6,
      marginTop: 4,
    },
    input: {
      backgroundColor: c.surfaceSunken,
      borderWidth: 1,
      borderColor: c.border,
      color: c.text,
      fontSize: 15,
      fontWeight: '700',
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 14,
      marginBottom: 10,
      minHeight: 48,
      justifyContent: 'center',
    },
    inputText: { color: c.text, fontSize: 15, fontWeight: '700' },
    notesInput: { minHeight: 72, textAlignVertical: 'top' },
    inputError: { borderColor: c.danger },
    errorText: { color: c.dangerText },
    pickerField: { marginBottom: 6 },
    nativePicker: { alignSelf: 'flex-start', marginBottom: 6 },
    timeRow: { flexDirection: 'row', gap: 12 },
    timeCell: { flex: 1 },
    durationPill: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: c.accentSoft,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginTop: 4,
      marginBottom: 8,
    },
    durationPillError: { backgroundColor: c.dangerSurface },
    durationLabel: { color: c.textSecondary, fontSize: 13, fontWeight: '800' },
    durationValue: { color: c.text, fontSize: 15, fontWeight: '900', flexShrink: 1, textAlign: 'right', marginLeft: 12 },
    hint: { color: c.textMuted, fontSize: 12, fontWeight: '700', lineHeight: 17, marginBottom: 8 },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: 4,
      marginBottom: 10,
    },
    sectionTitle: { color: c.text, fontSize: 20, fontWeight: '900' },
    emptyText: { color: c.textMuted, fontSize: 14, fontWeight: '700', lineHeight: 20, marginBottom: 12 },
    noticeCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: c.dangerSurface,
      borderRadius: 14,
      padding: 12,
      marginBottom: 12,
    },
    noticeText: { flex: 1, color: c.dangerText, fontSize: 13, fontWeight: '700', lineHeight: 18 },
    linkText: { color: c.accentText, fontSize: 14, fontWeight: '900' },
    exerciseHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 6 },
    exerciseTitleButton: { flex: 1 },
    exerciseTitle: { color: c.text, fontSize: 18, fontWeight: '900' },
    exerciseMeta: { color: c.textMuted, fontSize: 12, fontWeight: '700', marginTop: 2 },
    removeText: { color: c.danger, fontSize: 13, fontWeight: '800', paddingTop: 3 },
    historyText: { color: c.textSecondary, fontSize: 13, fontWeight: '600', lineHeight: 18, marginBottom: 8 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    chip: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surfaceSunken,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    chipSelected: { backgroundColor: c.accentSoft, borderColor: c.accent },
    chipText: { color: c.textSecondary, fontSize: 13, fontWeight: '800' },
    chipTextSelected: { color: c.accentText },
    effortChip: { paddingHorizontal: 10 },
    effortChipText: { fontSize: 12 },
    setHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
    setHeaderText: { color: c.textMuted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' },
    setRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    setIndexCol: { width: 52 },
    setInputCol: { flex: 1 },
    setRemoveCol: { width: 28, alignItems: 'center' },
    setIndex: { color: c.textSecondary, fontSize: 15, fontWeight: '900', textAlign: 'center' },
    setInput: {
      backgroundColor: c.surfaceSunken,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 12,
      color: c.text,
      fontSize: 17,
      fontWeight: '800',
      textAlign: 'center',
      paddingVertical: 10,
      minHeight: 46,
    },
    removeSetText: { color: c.danger, fontSize: 22, fontWeight: '800' },
    setActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    secondaryButton: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.borderAccent,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    secondaryButtonText: { color: c.accentText, fontSize: 13, fontWeight: '900' },
    recommendation: {
      backgroundColor: c.cardAccent,
      borderWidth: 1,
      borderColor: c.borderAccent,
      borderRadius: 16,
      padding: 14,
    },
    recommendationHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    recommendationTitle: { color: c.textMuted, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' },
    kindBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: c.surfaceAlt },
    kind_increase: { backgroundColor: c.accent },
    kind_maintain: { backgroundColor: c.surfaceAlt },
    kind_decrease: { backgroundColor: c.dangerSurface },
    kind_bodyweight: { backgroundColor: c.surfaceAlt },
    kind_none: { backgroundColor: c.surfaceAlt },
    kindBadgeText: { color: c.text, fontSize: 12, fontWeight: '900' },
    kindBadgeTextOnAccent: { color: c.onAccent },
    recommendationValue: { color: c.text, fontSize: 26, fontWeight: '900', marginTop: 6 },
    recommendationReason: { color: c.textSecondary, fontSize: 13, fontWeight: '600', lineHeight: 19, marginTop: 6 },
    recommendationBasis: { color: c.textMuted, fontSize: 11, fontWeight: '800', marginTop: 8 },
    addExerciseButton: {
      borderRadius: 18,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.accent,
      paddingVertical: 16,
      alignItems: 'center',
      marginBottom: 14,
    },
    addExerciseText: { color: c.accentText, fontSize: 15, fontWeight: '900' },
    statsRow: { flexDirection: 'row', gap: 8 },
    stat: { flex: 1, backgroundColor: c.surfaceSunken, borderRadius: 14, padding: 12 },
    statValue: { color: c.text, fontSize: 20, fontWeight: '900' },
    statLabel: { color: c.textMuted, fontSize: 11, fontWeight: '800', marginTop: 2 },
    xpText: { color: c.textSecondary, fontSize: 13, fontWeight: '800', marginTop: 12 },
    recordBanner: { backgroundColor: c.accentSoft, borderRadius: 14, padding: 12, marginTop: 12 },
    recordTitle: { color: c.accentText, fontSize: 13, fontWeight: '900', marginBottom: 4 },
    recordText: { color: c.text, fontSize: 13, fontWeight: '700', lineHeight: 18 },
    saveButton: {
      backgroundColor: c.accent,
      borderRadius: 16,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 14,
    },
    saveButtonDisabled: { opacity: 0.6 },
    successBackdrop: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 28,
      backgroundColor: c.scrim,
    },
    successCard: {
      width: '100%',
      maxWidth: 360,
      alignItems: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 24,
      paddingVertical: 26,
      paddingHorizontal: 22,
    },
    successBadge: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    successCheck: { color: c.onAccent, fontSize: 32, fontWeight: '900' },
    successTitle: { color: c.text, fontSize: 24, fontWeight: '900', textAlign: 'center' },
    successText: {
      color: c.textSecondary,
      fontSize: 15,
      lineHeight: 22,
      textAlign: 'center',
      marginTop: 8,
    },
    successXp: {
      backgroundColor: c.accentSoft,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 6,
      marginTop: 16,
    },
    successXpText: { color: c.accentText, fontSize: 14, fontWeight: '900' },
    saveText: { color: c.onAccent, fontSize: 16, fontWeight: '900' },
    modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
    sheet: {
      maxHeight: '82%',
      backgroundColor: c.background,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 16,
      paddingBottom: 28,
    },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    sheetTitle: { color: c.text, fontSize: 20, fontWeight: '900' },
    pickerFilters: { flexGrow: 0, flexShrink: 0 },
    filterRow: { alignItems: 'center', gap: 8, paddingBottom: 12 },
    pickerList: { flexGrow: 0, flexShrink: 1 },
    pickerItem: {
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 14,
      marginBottom: 8,
    },
    pickerItemSelected: { borderColor: c.accent, backgroundColor: c.accentSoft },
    pickerItemTitle: { color: c.text, fontSize: 15, fontWeight: '900' },
    pickerItemMeta: { color: c.textMuted, fontSize: 12, fontWeight: '700', marginTop: 2 },
  });
