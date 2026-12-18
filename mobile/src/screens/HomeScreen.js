import React, { useEffect, useRef, useState } from 'react';
import { useNow } from '../hooks/useNow';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  getRecommendation,
  saveCycleCheckIn,
} from '../services/authService';
import {
  addDays,
  formatDaysUntil,
  formatOvulationCountdown,
  formatShortDate,
  getCycleInfo,
  getLunaInsight,
  getOvulationOffset,
  getPeriodSaveKind,
  parseDate,
  toLocalDateKey,
} from '../utils/cycleUtils';
import { ThemedStatusBar, useStyles } from '../theme/ThemeContext';
import HomeProgress from '../components/HomeProgress';
import PeriodLogCard from '../components/PeriodLogCard';
import { useI18n } from '../i18n/I18nContext';
import { useWorkouts } from '../hooks/useWorkouts';
import { getTodayCheckIn, getTodayWorkout } from '../utils/todayWorkout';

export default function HomeScreen({
  navigation,
  user,
  token,
  initialRecommendation,
  onUserUpdate,
  onRecommendationUpdate,
}) {
  const styles = useStyles(createStyles);
  const { t, locale } = useI18n();
  const [energy, setEnergy] = useState(4);
  const [mood, setMood] = useState(3);
  const [sleep, setSleep] = useState(3);
  const [hasSoreness, setHasSoreness] = useState(false);
  const [recommendation, setRecommendation] = useState(initialRecommendation);
  const { workouts, status: workoutsStatus, reload: reloadWorkouts } = useWorkouts(
    token,
    user?.workoutsCount,
  );
  const [periodPromptDismissed, setPeriodPromptDismissed] = useState(false);

  const [periodForm, setPeriodForm] = useState(null);
  const [periodMessage, setPeriodMessage] = useState('');
  const [isSavingCheckIn, setIsSavingCheckIn] = useState(false);
  const [checkInMessage, setCheckInMessage] = useState('');
  const [checkInError, setCheckInError] = useState('');

  const now = useNow();
  const dayKey = toLocalDateKey(now);
  const todayLabel = now.toLocaleDateString(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const hour = now.getHours();
  const greeting = t(
    hour < 10 ? 'home.greeting.morning' : hour < 18 ? 'home.greeting.day' : 'home.greeting.evening',
  );

  useEffect(() => {
    setRecommendation(initialRecommendation);
    if (!token || initialRecommendation) return;

    getRecommendation(token)
      .then(result => {
        setRecommendation(result.recommendation);
        onRecommendationUpdate?.(result.recommendation);
      })

      .catch(() => setRecommendation(null));
  }, [initialRecommendation, onRecommendationUpdate, token, user?.profile]);

  const shownDayRef = useRef(dayKey);
  useEffect(() => {
    if (shownDayRef.current === dayKey) return;
    shownDayRef.current = dayKey;
    if (!token) return;
    getRecommendation(token)
      .then(result => {
        setRecommendation(result.recommendation);
        onRecommendationUpdate?.(result.recommendation);
      })
      .catch(() => {});
  }, [dayKey, token, onRecommendationUpdate]);

  useEffect(() => {
    const todayCheckIn = getTodayCheckIn(user?.cycleCheckIns);
    if (!todayCheckIn) return;

    if (todayCheckIn.energy) setEnergy(Number(todayCheckIn.energy));
    if (todayCheckIn.mood) setMood(Number(todayCheckIn.mood));
    if (todayCheckIn.sleepQuality) setSleep(Number(todayCheckIn.sleepQuality));
    setHasSoreness(Boolean(todayCheckIn.hasSoreness));
  }, [user?.cycleCheckIns]);

  const displayName = user?.name?.trim().split(/\s+/).at(-1);
  const cycle = getCycleInfo(user?.profile);
  const todayWorkout = getTodayWorkout({
    cycle,
    recommendation,
    checkIn: getTodayCheckIn(user?.cycleCheckIns),
    profile: user?.profile,
  });
  const lunaInsight = getLunaInsight(user?.profile, user?.cycleCheckIns || [], workouts, user?.periodHistory);

  const hasPeriodStart = cycle.day !== null;
  const periodDue = !hasPeriodStart || Boolean(cycle.periodPrompt?.shouldAsk);
  const showPeriodPrompt = hasPeriodStart && periodDue && !periodPromptDismissed && !periodForm;
  const showPeriodLogCard = Boolean(periodForm) || (periodDue && !showPeriodPrompt);
  const showCorrectLink =
    !periodDue && !periodForm && getPeriodSaveKind(user?.profile, now) !== 'new';

  const handleConfirmPeriod = () => {
    setPeriodPromptDismissed(true);
    setPeriodMessage('');
    setPeriodForm('log');
  };

  const handlePeriodSaved = result => {
    onUserUpdate?.(result.user);
    onRecommendationUpdate?.(result.recommendation);
    setRecommendation(result.recommendation);
    setPeriodMessage(t('home.periodLog.saved'));

    setPeriodPromptDismissed(false);
  };

  const handlePeriodLogOpenChange = nextOpen => {
    if (nextOpen) setPeriodMessage('');
    setPeriodForm(nextOpen ? 'log' : null);
  };

  const handleSaveQuickCheckIn = async () => {
    setCheckInMessage('');
    setCheckInError('');
    setIsSavingCheckIn(true);

    try {
      const result = await saveCycleCheckIn(token, {
        date: toLocalDateKey(),
        energy,
        mood,
        sleepQuality: sleep,
        hasSoreness,
        source: 'home',
      });

      onUserUpdate?.(result.user);
      onRecommendationUpdate?.(result.recommendation);
      setRecommendation(result.recommendation);
      setCheckInMessage(t('home.checkIn.saved'));
    } catch (error) {
      setCheckInError(error.message || t('home.checkIn.failed'));
    } finally {
      setIsSavingCheckIn(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedStatusBar />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.date}>{todayLabel}</Text>
            <Text style={styles.title}>
              {displayName
                ? t('home.greeting.withName', { greeting, name: displayName })
                : t('home.greeting.withoutName', { greeting })}
            </Text>
          </View>
          <View style={styles.dayBadge}>
            <Text style={styles.dayBadgeText}>{t('home.todayBadge')}</Text>
          </View>
        </View>

        <View style={styles.cycleCard}>
          <View style={styles.sectionHeaderCompact}>
            <View>
              <Text style={styles.cardEyebrow}>{t('home.cycleCard.eyebrow')}</Text>
              <Text style={styles.cycleTitle}>{cycle.phase}</Text>
            </View>
            <Text style={styles.sectionHint}>
              {cycle.hasCycleData
                ? t('home.cycleCard.dayOfCycle', { day: cycle.day, length: cycle.cycleLength })
                : t('home.cycleCard.needsSetup')}
            </Text>
          </View>
          <View style={styles.cycleGrid}>
            <CycleStat
              label={t('home.cycleCard.energy')}
              value={cycle.hasCycleData ? cycle.energy : t('common.noValue')}
            />
            <CycleStat
              label={t('home.cycleCard.nextPeriod')}
              value={formatDaysUntil(cycle.nextPeriodIn, { compact: true })}
              detail={formatOffsetDate(cycle.nextPeriodIn)}
            />
            <CycleStat
              label={t('home.cycleCard.ovulation')}
              value={formatOvulationCountdown(cycle, { compact: true })}
              detail={formatOffsetDate(getOvulationOffset(cycle))}
            />
          </View>
          <Text style={styles.cycleText}>
            {cycle.tip}
          </Text>
        </View>

        {showPeriodPrompt && (
          <View style={styles.periodPromptCard}>
            <Text style={styles.cardEyebrow}>{t('home.periodPrompt.eyebrow')}</Text>
            <Text style={styles.periodPromptTitle}>
              {cycle.periodPrompt.text}
            </Text>
            <Text style={styles.periodPromptText}>{t('home.periodPrompt.text')}</Text>
            <View style={styles.periodPromptActions}>
              <TouchableOpacity
                style={styles.periodPrimaryButton}
                onPress={handleConfirmPeriod}
                activeOpacity={0.85}
                accessibilityRole="button"
              >
                <Text style={styles.periodPrimaryText}>{t('common.yes')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.periodSecondaryButton}
                onPress={() => setPeriodPromptDismissed(true)}
                activeOpacity={0.85}
                accessibilityRole="button"
              >
                <Text style={styles.periodSecondaryText}>{t('common.notYet')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {showPeriodLogCard && (
          <PeriodLogCard
            user={user}
            token={token}
            open={Boolean(periodForm)}
            mode={periodForm || 'log'}
            onOpenChange={handlePeriodLogOpenChange}
            onSaved={handlePeriodSaved}
          />
        )}

        {showCorrectLink && (
          <TouchableOpacity
            style={styles.periodCorrectLink}
            onPress={() => {
              setPeriodMessage('');
              setPeriodForm('correct');
            }}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <Text style={styles.periodCorrectLinkText}>
              {t('home.periodLog.correctLink', {
                date: formatShortDate(parseDate(user.profile.lastPeriodStart)),
              })}
            </Text>
          </TouchableOpacity>
        )}

        {!!periodMessage && (
          <Text style={styles.periodMessage}>{periodMessage}</Text>
        )}

        <HomeProgress
          user={user}
          workouts={workouts}
          status={workoutsStatus}
          onRetry={reloadWorkouts}
          navigation={navigation}
        />

        <View style={styles.heroCard}>
          <Text style={styles.cardEyebrow}>{t('home.focus.eyebrow')}</Text>
          <Text style={styles.heroTitle}>
            {t(
              `home.focus.titles.${
                ['ovulation', 'menstrual', 'luteal'].includes(cycle.phaseKey)
                  ? cycle.phaseKey
                  : 'default'
              }`,
            )}
          </Text>
          <Text style={styles.focusText}>{cycle.workout}</Text>
          <TouchableOpacity
            style={styles.focusWorkout}
            onPress={() => navigation?.navigate('Workout')}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityHint={t('home.focus.openWorkout')}
          >
            <View style={styles.focusWorkoutMain}>
              <Text style={styles.focusWorkoutLabel}>{t('home.focus.recommended')}</Text>
              <Text style={styles.focusWorkoutTitle}>{todayWorkout.title}</Text>
              <Text style={styles.focusWorkoutMeta}>
                {t('home.focus.meta', {
                  duration: todayWorkout.duration,
                  difficulty: todayWorkout.difficultyLabel,
                  count: todayWorkout.exerciseCount,
                })}
              </Text>
            </View>
            <Text style={styles.focusWorkoutChevron}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.insightCard}>
          <Text style={styles.cardEyebrow}>{t('home.insight.eyebrow')}</Text>
          <Text style={styles.insightText}>{lunaInsight}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeaderCompact}>
            <Text style={styles.sectionTitle}>{t('home.checkIn.title')}</Text>
            <Text style={styles.sectionHint}>{t('home.checkIn.hint')}</Text>
          </View>

          <RatingRow label={t('home.checkIn.energy')} value={energy} onChange={setEnergy} />
          <RatingRow label={t('home.checkIn.mood')} value={mood} onChange={setMood} />
          <RatingRow label={t('home.checkIn.sleep')} value={sleep} onChange={setSleep} />
          <TouchableOpacity
            style={styles.sorenessRow}
            onPress={() => setHasSoreness(value => !value)}
            activeOpacity={0.85}
            accessibilityRole="switch"
            accessibilityLabel={t('home.checkIn.soreness')}
            accessibilityState={{ checked: hasSoreness }}
          >
            <View>
              <Text style={styles.checkTitle}>{t('home.checkIn.soreness')}</Text>
              <Text style={styles.checkSubtitle}>{t('home.checkIn.sorenessHint')}</Text>
            </View>
            <View style={[styles.toggle, hasSoreness && styles.toggleActive]}>
              <View
                style={[
                  styles.toggleKnob,
                  hasSoreness && styles.toggleKnobActive,
                ]}
              />
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.checkInButton,
              isSavingCheckIn && styles.buttonDisabled,
            ]}
            onPress={handleSaveQuickCheckIn}
            disabled={isSavingCheckIn}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ disabled: isSavingCheckIn }}
          >
            <Text style={styles.checkInButtonText}>
              {isSavingCheckIn ? t('common.saving') : t('home.checkIn.save')}
            </Text>
          </TouchableOpacity>
          {!!checkInMessage && (
            <Text style={styles.checkInMessage}>{checkInMessage}</Text>
          )}
          {!!checkInError && (
            <Text style={styles.checkInError}>{checkInError}</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function formatOffsetDate(daysFromToday) {
  if (daysFromToday === null || daysFromToday === undefined) return null;
  return formatShortDate(addDays(new Date(), daysFromToday));
}

function RatingRow({ label, value, onChange }) {
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  return (
    <View style={styles.ratingBlock}>
      <View style={styles.ratingTopRow}>
        <Text style={styles.checkTitle}>{label}</Text>
        <Text style={styles.ratingLabel}>{t(`home.checkIn.ratings.${value}`)}</Text>
      </View>
      <View style={styles.ratingDots}>
        {[1, 2, 3, 4, 5].map(rating => (
          <TouchableOpacity
            key={rating}
            style={[
              styles.ratingDot,
              rating <= value && styles.ratingDotActive,
            ]}
            onPress={() => onChange(rating)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={t('home.checkIn.ratingA11y', { label, rating })}
            accessibilityState={{ selected: rating === value }}
          >
            <Text
              style={[
                styles.ratingDotText,
                rating <= value && styles.ratingDotTextActive,
              ]}
            >
              {rating}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function CycleStat({ label, value, detail }) {
  const styles = useStyles(createStyles);
  return (
    <View
      style={styles.cycleStat}
      accessible
      accessibilityLabel={[label, value, detail].filter(Boolean).join(', ')}
    >
      <Text style={styles.cycleStatLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.cycleStatValue} numberOfLines={2}>
        {value}
      </Text>
      {!!detail && <Text style={styles.cycleStatDetail}>{detail}</Text>}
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  date: {
    color: c.textMuted,
    fontSize: 13,
    marginBottom: 5,
    textTransform: 'capitalize',
  },
  title: {
    color: c.text,
    fontSize: 28,
    fontWeight: '800',
  },

  headerText: {
    flex: 1,
    paddingRight: 10,
  },
  dayBadge: {
    flexShrink: 0,
    backgroundColor: c.cardAccentAlt,
    borderWidth: 1,
    borderColor: c.borderAccent,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  dayBadgeText: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: c.cardAccent,
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: c.borderAccent,
  },
  cardEyebrow: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: c.text,
    fontSize: 24,
    fontWeight: '900',
    maxWidth: 230,
  },
  focusText: {
    color: c.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '800',
    marginTop: 10,
  },
  focusWorkout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: c.accentSurface,
    borderWidth: 1,
    borderColor: c.borderAccentSoft,
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  focusWorkoutMain: {
    flex: 1,
  },
  focusWorkoutLabel: {
    color: c.textLabel,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  focusWorkoutTitle: {
    color: c.text,
    fontSize: 16,
    fontWeight: '900',
  },
  focusWorkoutMeta: {
    color: c.accentTextSoft,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 4,
  },
  focusWorkoutChevron: {
    color: c.accentText,
    fontSize: 24,
    fontWeight: '900',
  },
  insightCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: c.borderAccent,
  },
  insightText: {
    color: c.text,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '800',
  },
  sectionHeaderCompact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    color: c.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionHint: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  ratingBlock: {
    marginBottom: 16,
  },
  ratingTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  checkTitle: {
    color: c.text,
    fontSize: 15,
    fontWeight: '800',
  },
  ratingLabel: {
    color: c.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  ratingDots: {
    flexDirection: 'row',
    gap: 8,
  },
  ratingDot: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: c.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingDotActive: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
  },
  ratingDotText: {
    color: c.textMuted,
    fontSize: 14,
    fontWeight: '800',
  },
  ratingDotTextActive: {
    color: c.accentText,
  },
  sorenessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    borderRadius: 16,
    padding: 13,
  },
  checkSubtitle: {
    color: c.textMuted,
    fontSize: 12,
    marginTop: 3,
    maxWidth: 210,
  },
  toggle: {
    width: 52,
    height: 30,
    borderRadius: 15,
    backgroundColor: c.inactive,
    padding: 3,
    justifyContent: 'center',
  },
  toggleActive: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: c.knob,
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
    backgroundColor: c.accent,
  },
  checkInButton: {
    backgroundColor: c.accent,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 14,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  checkInButtonText: {
    color: c.onAccent,
    fontSize: 15,
    fontWeight: '900',
  },
  checkInMessage: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: 10,
  },
  checkInError: {
    color: c.danger,
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: 10,
  },
  cycleCard: {
    backgroundColor: c.cardAccent,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: c.borderAccent,
  },
  cycleTitle: {
    color: c.text,
    fontSize: 22,
    fontWeight: '900',
  },
  cycleGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  cycleStat: {
    flex: 1,
    backgroundColor: c.accentSurface,
    borderWidth: 1,
    borderColor: c.borderAccentSoft,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  cycleStatLabel: {
    color: c.textLabel,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  cycleStatValue: {
    color: c.text,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '900',
  },
  cycleStatDetail: {
    color: c.accentTextSoft,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  cycleText: {
    color: c.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
    borderTopWidth: 1,
    borderTopColor: c.dividerAccent,
    paddingTop: 12,
  },
  periodPromptCard: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.accent,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  periodPromptTitle: {
    color: c.text,
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 8,
  },
  periodPromptText: {
    color: c.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
  },
  periodPromptActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  periodPrimaryButton: {
    flex: 1,
    backgroundColor: c.accent,
    borderRadius: 15,
    alignItems: 'center',
    paddingVertical: 13,
  },
  periodPrimaryText: {
    color: c.onAccent,
    fontSize: 14,
    fontWeight: '900',
  },
  periodSecondaryButton: {
    flex: 1,
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
    borderRadius: 15,
    alignItems: 'center',
    paddingVertical: 13,
  },
  periodSecondaryText: {
    color: c.accentText,
    fontSize: 14,
    fontWeight: '900',
  },
  periodCorrectLink: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    marginTop: -6,
    marginBottom: 10,
  },
  periodCorrectLinkText: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  periodMessage: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
    marginTop: -4,
    marginBottom: 12,
  },
});
