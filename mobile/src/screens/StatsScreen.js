import React, { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { deleteWorkout } from '../services/authService';
import { useWorkouts } from '../hooks/useWorkouts';
import { ThemedStatusBar, useStyles } from '../theme/ThemeContext';
import BackButton from '../components/BackButton';
import { useI18n } from '../i18n/I18nContext';
import { equipmentName, exerciseName, muscleName } from '../i18n/catalogText';
import {
  filterByPeriod,
  formatVolume,
  getMuscleBreakdown,
  getPersonalRecords,
  getWeeklyVolume,
  getWorkoutVolume,
  summarizePeriod,
} from '../utils/workoutStats';

const periods = [{ days: 7 }, { days: 30 }, { days: 90 }];

export default function StatsScreen({ user, token, navigation, onUserUpdate, onRecommendationUpdate }) {
  const styles = useStyles(createStyles);
  const { t, locale } = useI18n();
  const [period, setPeriod] = useState(periods[1]);
  const [selectedWorkout, setSelectedWorkout] = useState(null);
  const { workouts, status, reload } = useWorkouts(token, user?.workoutsCount);
  const hasWorkoutHistory = workouts.length > 0;

  const handleDeleted = data => {
    setSelectedWorkout(null);
    if (data?.user) onUserUpdate?.(data.user);
    if (data?.recommendation) onRecommendationUpdate?.(data.recommendation);

    reload();
  };

  const stats = useMemo(() => {
    const periodWorkouts = filterByPeriod(workouts, period.days);
    return {
      periodWorkouts,
      summary: summarizePeriod(workouts, period.days),
      muscles: getMuscleBreakdown(periodWorkouts),
      weeks: getWeeklyVolume(workouts, 7),
      records: getPersonalRecords(workouts, 3),
    };
  }, [workouts, period]);

  const { summary } = stats;
  const momentum = summary.count - summary.previousCount;
  const maxWeekVolume = Math.max(...stats.weeks.map(week => week.volume), 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedStatusBar />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <BackButton onPress={() => navigation?.goBack()} />
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{t('stats.eyebrow')}</Text>
            <Text style={styles.title}>{t('stats.title')}</Text>
          </View>
          <View style={styles.scoreBadge}>
            <Text style={styles.scoreLabel}>{t('stats.streak')}</Text>
            <Text style={styles.scoreValue}>{user?.streak || 0}</Text>
          </View>
        </View>

        <View style={styles.periodRow}>
          {periods.map(item => (
            <TouchableOpacity
              key={item.days}
              style={[
                styles.periodChip,
                period.days === item.days && styles.periodChipActive,
              ]}
              onPress={() => setPeriod(item)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('stats.periodA11y', { days: item.days })}
              accessibilityState={{ selected: period.days === item.days }}
            >
              <Text
                style={[
                  styles.periodChipText,
                  period.days === item.days && styles.periodChipTextActive,
                ]}
              >
                {t('stats.periodLabel', { days: item.days })}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.monthCard}>
          <Text style={styles.sectionTitle}>
            {t('stats.lastPeriod', { days: period.days })}
          </Text>
          <View style={styles.monthGrid}>
            <Metric value={`${summary.count}`} label={t('stats.metrics.workouts')} />
            <Metric value={formatVolume(summary.volume)} label={t('stats.metrics.volume')} />
            <Metric value={`${summary.minutes}`} label={t('stats.metrics.minutes')} />
            <Metric value={`${summary.activeWeeks}`} label={t('stats.metrics.activeWeeks')} />
          </View>
        </View>

        {status === 'loading' && !hasWorkoutHistory ? (
          <Text style={styles.explainText}>{t('stats.loading')}</Text>
        ) : status === 'error' ? (

          <View style={styles.errorCard}>
            <Text style={styles.inlineError}>{t('stats.loadError')}</Text>
            <TouchableOpacity onPress={reload} accessibilityRole="button" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.retryText}>{t('stats.retry')}</Text>
            </TouchableOpacity>
          </View>
        ) : !hasWorkoutHistory ? (
          <View style={styles.emptyHeroCard}>
            <Text style={styles.heroEyebrow}>{t('stats.eyebrow')}</Text>
            <Text style={styles.heroTitle}>{t('stats.empty.title')}</Text>
            <Text style={styles.heroText}>{t('stats.empty.text')}</Text>
          </View>
        ) : (
          <>
            <View style={styles.twoCards}>
              <View style={styles.smallCard}>
                <Text style={styles.cardLabel}>{t('stats.momentum.label')}</Text>
                <Text style={styles.bigValue}>
                  {momentum > 0 ? `+${momentum}` : momentum}
                </Text>
                <Text style={styles.cardText}>
                  {t('stats.momentum.text', { days: period.days })}
                </Text>
              </View>
              <View style={styles.smallCard}>
                <Text style={styles.cardLabel}>{t('stats.totalXp.label')}</Text>
                <Text style={styles.bigValue}>{user?.xp || 0}</Text>
                <Text style={styles.cardText}>
                  {t('stats.totalXp.text', { count: user?.workoutsCount || workouts.length })}
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('stats.muscles.title')}</Text>
                <Text style={styles.sectionLink}>
                  {t('stats.periodLabel', { days: period.days })}
                </Text>
              </View>
              {stats.muscles.length === 0 ? (
                <Text style={styles.explainText}>{t('stats.muscles.empty')}</Text>
              ) : (
                stats.muscles.map(item => (
                  <View key={item.name} style={styles.heatmapRow}>
                    <Text style={styles.heatmapName}>{muscleName(item.name)}</Text>
                    <View style={styles.progressTrack}>
                      <View
                        style={[styles.progressFill, { width: `${item.share * 100}%` }]}
                      />
                    </View>
                    <Text style={styles.heatmapStatus}>
                      {t('stats.muscles.sets', { count: item.sets })}
                    </Text>
                  </View>
                ))
              )}
            </View>

            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('stats.weeklyVolume.title')}</Text>
                <Text style={styles.sectionLink}>{t('stats.weeklyVolume.hint')}</Text>
              </View>
              {maxWeekVolume === 0 ? (
                <Text style={styles.explainText}>{t('stats.weeklyVolume.empty')}</Text>
              ) : (
                <View style={styles.chartRow}>
                  {stats.weeks.map(week => (
                    <View key={week.weekStart.toISOString()} style={styles.chartColumn}>
                      <View
                        style={[
                          styles.chartBar,
                          { height: `${Math.max((week.volume / maxWeekVolume) * 100, 2)}%` },
                        ]}
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{t('stats.records.title')}</Text>
                <Text style={styles.sectionLink}>{t('stats.records.hint')}</Text>
              </View>
              {stats.records.length === 0 ? (
                <Text style={styles.explainText}>{t('stats.records.empty')}</Text>
              ) : (
                stats.records.map(record => (
                  <View key={record.exercise} style={styles.prRow}>
                    <View>
                      <Text style={styles.prExercise}>{exerciseName(record.exercise)}</Text>
                      <Text style={styles.prValue}>
                        {t('stats.records.value', { weight: record.weight, reps: record.reps })}
                      </Text>
                    </View>
                    <Text style={styles.prChange}>{formatFullDate(record.date, locale)}</Text>
                  </View>
                ))
              )}
            </View>

            <WorkoutHistoryCard
              workouts={stats.periodWorkouts}
              onSelectWorkout={setSelectedWorkout}
            />
          </>
        )}
      </ScrollView>

      <WorkoutDetailModal
        workout={selectedWorkout}
        token={token}
        onClose={() => setSelectedWorkout(null)}
        onDeleted={handleDeleted}
      />
    </SafeAreaView>
  );
}

function WorkoutHistoryCard({ workouts, onSelectWorkout }) {
  const styles = useStyles(createStyles);
  const { t, locale } = useI18n();
  return (
    <View style={styles.card}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('stats.history.title')}</Text>
        <Text style={styles.sectionLink}>
          {t('stats.history.count', { count: workouts.length })}
        </Text>
      </View>
      {workouts.map(workout => (
        <TouchableOpacity
          key={workout.id}
          style={styles.workoutRow}
          onPress={() => onSelectWorkout(workout)}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <View style={styles.workoutDateBox}>
            <Text style={styles.workoutDay}>{formatDay(workout.date || workout.savedAt, locale)}</Text>
            <Text style={styles.workoutMonth}>{formatMonth(workout.date || workout.savedAt, locale)}</Text>
          </View>
          <View style={styles.workoutRowContent}>
            <Text style={styles.workoutName}>
              {workout.workout_name || t('stats.history.unnamed')}
            </Text>
            <Text style={styles.workoutMeta}>
              {formatFullDate(workout.date || workout.savedAt, locale)}
            </Text>
            <Text style={styles.workoutMeta}>
              {t('stats.history.meta', {
                minutes: workout.duration || 0,
                exercises: workout.exercises?.length || 0,
                volume: Math.round(getWorkoutVolume(workout)),
              })}
            </Text>
          </View>
          <Text style={styles.workoutChevron}>›</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function workoutTypeLabel(type, t) {
  if (!type) return '-';
  const key = `workout.types.${type}`;
  const label = t(key);

  return label === key ? type : label;
}

function WorkoutDetailModal({ workout, token, onClose, onDeleted }) {
  const styles = useStyles(createStyles);
  const { t, locale } = useI18n();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const deletingRef = useRef(false);
  if (!workout) return null;

  const close = () => {
    setDeleteError('');
    onClose();
  };

  const remove = async () => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setIsDeleting(true);
    setDeleteError('');
    try {
      const data = await deleteWorkout(token, workout.id);
      onDeleted(data);
    } catch (error) {
      setDeleteError(error.message || t('stats.detail.deleteFailed'));
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert(t('stats.detail.deleteConfirmTitle'), t('stats.detail.deleteConfirmText'), [
      { text: t('stats.detail.deleteCancel'), style: 'cancel' },
      { text: t('stats.detail.delete'), style: 'destructive', onPress: remove },
    ]);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={styles.modalBackdrop}>
        <View style={styles.detailSheet}>
          <View style={styles.detailHeader}>
            <View>
              <Text style={styles.eyebrow}>{t('stats.detail.eyebrow')}</Text>
              <Text style={styles.detailTitle}>
                {workout.workout_name || t('stats.history.unnamed')}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={close}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('stats.detail.close')}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.detailGrid}>
              <DetailMetric
                value={formatFullDate(workout.date || workout.savedAt, locale)}
                label={t('stats.detail.date')}
              />
              <DetailMetric
                value={t('stats.detail.durationValue', { count: workout.duration || 0 })}
                label={t('stats.detail.duration')}
              />
              <DetailMetric value={workoutTypeLabel(workout.workout_type, t)} label={t('stats.detail.type')} />
              <DetailMetric
                value={`${workout.workout_score || 0}/100`}
                label={t('stats.detail.score')}
              />
              <DetailMetric
                value={t('stats.detail.weight', { value: Math.round(getWorkoutVolume(workout)) })}
                label={t('stats.detail.volume')}
              />
              <DetailMetric
                value={t('stats.detail.setsValue', { count: getSetCount(workout) })}
                label={t('stats.detail.sets')}
              />
            </View>

            {!!workout.notes && (
              <View style={styles.detailCard}>
                <Text style={styles.detailSectionTitle}>{t('stats.detail.notes')}</Text>
                <Text style={styles.detailText}>{workout.notes}</Text>
              </View>
            )}

            <View style={styles.detailCard}>
              <Text style={styles.detailSectionTitle}>{t('stats.detail.exercises')}</Text>
              {(workout.exercises || []).map((exercise, index) => (
                <View key={`${exercise.exercise_name}-${index}`} style={styles.detailExercise}>
                  <View style={styles.detailExerciseHeader}>
                    <Text style={styles.detailExerciseName}>
                      {index + 1}.{' '}
                      {exercise.exercise_name
                        ? exerciseName(exercise.exercise_name)
                        : t('stats.detail.exerciseFallback')}
                    </Text>
                    <Text style={styles.detailExerciseTag}>
                      {exercise.effort ? t('stats.detail.effort', { value: exercise.effort }) : ''}
                    </Text>
                  </View>
                  <Text style={styles.detailText}>
                    {muscleName(exercise.muscle_group) || '-'} •{' '}
                    {equipmentName(exercise.equipment) || '-'}
                  </Text>
                  {!!nextWeightText(exercise, locale) && (
                    <Text style={styles.detailHint}>
                      {t('stats.detail.nextWeight', { value: nextWeightText(exercise, locale) })}
                    </Text>
                  )}
                  {(exercise.sets || []).map((set, setIndex) => (
                    <View key={setIndex} style={styles.setRow}>
                      <Text style={styles.setText}>
                        {t('stats.detail.setNumber', { number: setIndex + 1 })}
                      </Text>
                      <Text style={styles.setText}>
                        {t('stats.detail.reps', { count: set.reps || 0 })}
                      </Text>
                      <Text style={styles.setText}>
                        {t('stats.detail.weight', { value: set.weight || 0 })}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>

            {!!deleteError && <Text style={styles.inlineError}>{deleteError}</Text>}
            <TouchableOpacity
              style={[styles.deleteButton, isDeleting && styles.deleteButtonDisabled]}
              onPress={confirmDelete}
              disabled={isDeleting}
              accessibilityRole="button"
              accessibilityState={{ disabled: isDeleting, busy: isDeleting }}
            >
              <Text style={styles.deleteButtonText}>
                {isDeleting ? t('stats.detail.deleting') : t('stats.detail.delete')}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function DetailMetric({ value, label }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.detailMetric}>
      <Text style={styles.detailMetricValue}>{value}</Text>
      <Text style={styles.detailMetricLabel}>{label}</Text>
    </View>
  );
}

function getSetCount(workout) {
  return (workout.exercises || []).reduce(
    (total, exercise) => total + (exercise.sets?.length || 0),
    0,
  );
}

function formatDay(dateValue, locale) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleDateString(locale, { day: '2-digit' });
}

function formatMonth(dateValue, locale) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(locale, { month: 'short' }).replace('.', '');
}

function formatFullDate(dateValue, locale) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function Metric({ value, label }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function nextWeightText(exercise, locale) {
  const kg = Number(exercise?.next_weight_kg);
  if (exercise?.next_weight_kg !== undefined && exercise?.next_weight_kg !== null && Number.isFinite(kg)) {
    return `${kg.toLocaleString(locale, { maximumFractionDigits: 1 })} kg`;
  }
  return exercise?.next_weight_recommendation || '';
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
    marginBottom: 14,
  },

  headerText: {
    flex: 1,
    paddingRight: 10,
  },
  eyebrow: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  title: {
    color: c.text,
    fontSize: 28,
    fontWeight: '900',
  },
  scoreBadge: {
    flexShrink: 0,
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreLabel: {
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  scoreValue: {
    color: c.accentText,
    fontSize: 24,
    fontWeight: '900',
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  periodChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 14,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodChipActive: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
  },
  periodChipText: {
    color: c.textSecondary,
    fontSize: 13,
    fontWeight: '900',
  },
  periodChipTextActive: {
    color: c.accentText,
  },
  emptyHeroCard: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
  },
  heroEyebrow: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  heroTitle: {
    color: c.text,
    fontSize: 28,
    fontWeight: '900',
  },
  heroText: {
    color: c.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
    marginTop: 6,
    marginBottom: 14,
  },
  twoCards: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  smallCard: {
    flex: 1,
    minHeight: 132,
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 15,
    justifyContent: 'space-between',
  },
  cardLabel: {
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  bigValue: {
    color: c.accentText,
    fontSize: 34,
    fontWeight: '900',
  },
  cardText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: c.text,
    fontSize: 18,
    fontWeight: '900',
  },
  sectionLink: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
  },
  heatmapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 32,
  },
  heatmapName: {
    width: 64,
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '900',
  },
  progressTrack: {
    flex: 1,
    height: 8,
    backgroundColor: c.surfaceAlt,
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: c.accent,
    borderRadius: 6,
  },
  heatmapStatus: {
    width: 60,
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'right',
  },
  chartRow: {
    height: 128,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
  },
  explainText: {
    color: c.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
  chartColumn: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    backgroundColor: c.surfaceAlt,
    borderRadius: 10,
    overflow: 'hidden',
  },
  chartBar: {
    backgroundColor: c.accent,
    borderRadius: 10,
  },
  prRow: {
    minHeight: 52,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  prExercise: {
    color: c.text,
    fontSize: 14,
    fontWeight: '900',
  },
  prValue: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  prChange: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '900',
  },
  monthCard: {
    backgroundColor: c.surfaceNavy,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
  },
  monthGrid: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 12,
  },
  metric: {
    flex: 1,
    backgroundColor: c.surfaceAlt,
    borderRadius: 14,
    padding: 10,
  },
  metricValue: {
    color: c.text,
    fontSize: 15,
    fontWeight: '900',
  },
  metricLabel: {
    color: c.textMuted,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 3,
  },
  workoutRow: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingVertical: 12,
  },
  workoutDateBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutDay: {
    color: c.accentText,
    fontSize: 18,
    fontWeight: '900',
  },
  workoutMonth: {
    color: c.textMuted,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  workoutRowContent: {
    flex: 1,
  },
  workoutName: {
    color: c.text,
    fontSize: 15,
    fontWeight: '900',
  },
  workoutMeta: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 3,
  },
  workoutChevron: {
    color: c.accentText,
    fontSize: 28,
    fontWeight: '900',
  },
  inlineError: {
    color: c.danger,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
    marginBottom: 10,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: c.dangerSurface,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 2,
    marginBottom: 14,
  },
  retryText: {
    color: c.accentText,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 10,
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: c.danger,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  deleteButtonDisabled: {
    opacity: 0.6,
  },
  deleteButtonText: {
    color: c.danger,
    fontSize: 15,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: c.scrimStrong,
  },
  detailSheet: {
    maxHeight: '88%',
    backgroundColor: c.background,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 18,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  detailTitle: {
    color: c.text,
    fontSize: 24,
    fontWeight: '900',
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: c.text,
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 30,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  detailMetric: {
    width: '48%',
    backgroundColor: c.surface,
    borderRadius: 16,
    padding: 13,
  },
  detailMetricValue: {
    color: c.accentText,
    fontSize: 15,
    fontWeight: '900',
  },
  detailMetricLabel: {
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '900',
    marginTop: 4,
  },
  detailCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  detailSectionTitle: {
    color: c.text,
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 10,
  },
  detailText: {
    color: c.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
  detailHint: {
    color: c.accentText,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '900',
    marginTop: 8,
  },
  detailExercise: {
    borderTopWidth: 1,
    borderTopColor: c.border,
    paddingTop: 12,
    marginTop: 12,
  },
  detailExerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 6,
  },
  detailExerciseName: {
    flex: 1,
    color: c.text,
    fontSize: 15,
    fontWeight: '900',
  },
  detailExerciseTag: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
  },
  setRow: {
    minHeight: 34,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  setText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '900',
  },
});
