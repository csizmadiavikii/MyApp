import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useStyles } from '../theme/ThemeContext';
import { formatVolume, getRecentWorkouts, getWeekProgress } from '../utils/workoutStats';
import { formatShortDate } from '../utils/cycleUtils';
import { useI18n } from '../i18n/I18nContext';
import { challengeTitle } from '../i18n/catalogText';

export default function HomeProgress({ user, workouts, status = 'ready', onRetry, navigation }) {
  const styles = useStyles(createStyles);
  const { t, locale } = useI18n();
  const week = getWeekProgress(workouts, user?.profile?.trainingDays);
  const recent = getRecentWorkouts(workouts, 3);
  const challenges = user?.challenges || [];
  const nextChallenge = challenges.find(challenge => !challenge.completed);
  const badgeCount = user?.badges?.length || 0;

  const listKnown = status === 'ready' || status === 'idle' || workouts.length > 0;
  const streak = user?.streak || 0;

  const one = count => (count === 1 ? 'One' : '');

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.eyebrow}>{t('home.progress.eyebrow')}</Text>
        <TouchableOpacity
          onPress={() => navigation?.navigate('Stats')}
          activeOpacity={0.85}
          accessibilityRole="button"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.link}>{t('home.progress.statsLink')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.goalRow}>
        <Text style={styles.goalTitle}>{t('home.progress.weeklyGoal')}</Text>
        <Text style={styles.goalValue}>
          {listKnown
            ? t('home.progress.weeklyValue', { count: week.count, goal: week.goal })
            : t('home.progress.weeklyValueUnknown', { goal: week.goal })}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${week.percent * 100}%` }]} />
      </View>
      <View
        style={styles.dayRow}
        accessible
        accessibilityLabel={t('home.progress.trainedDaysA11y', {
          count: week.days.filter(day => day.trained).length,
        })}
      >
        {week.days.map(day => (
          <View key={day.key} style={styles.day}>
            <View
              style={[
                styles.dayDot,
                day.trained && styles.dayDotTrained,
                day.isToday && styles.dayDotToday,
              ]}
            />
            <Text style={[styles.dayLabel, day.isToday && styles.dayLabelToday]}>
              {weekdayLabel(day.key, locale)}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.metricRow}>
        <Metric
          value={t(`home.progress.streakValue${one(streak)}`, { count: streak })}
          label={t('home.progress.streak')}
          styles={styles}
        />
        <Metric
          value={`${user?.workoutsCount || 0}`}
          label={t('home.progress.totalWorkouts')}
          styles={styles}
        />
        <Metric value={`${user?.xp || 0}`} label={t('home.progress.xp')} styles={styles} />
      </View>

      <TouchableOpacity
        style={styles.section}
        onPress={() => navigation?.navigate('Rewards')}
        activeOpacity={0.85}
        accessibilityRole="button"
      >
        <View style={styles.goalRow}>
          <Text style={styles.sectionTitle}>
            {nextChallenge
              ? t('home.progress.nextChallenge', { title: challengeTitle(nextChallenge) })
              : t('home.progress.allChallengesDone')}
          </Text>
          <Text style={styles.link}>{t('home.progress.challengesLink')}</Text>
        </View>
        {nextChallenge && (
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${Math.min(nextChallenge.progress / nextChallenge.target, 1) * 100}%` },
              ]}
            />
          </View>
        )}
        <Text style={styles.muted}>
          {nextChallenge
            ? t(`home.progress.challengeProgressWithBadges${one(badgeCount)}`, {
                progress: nextChallenge.progress,
                target: nextChallenge.target,
                count: badgeCount,
              })
            : t(`home.progress.badgesEarned${one(badgeCount)}`, { count: badgeCount })}
        </Text>
      </TouchableOpacity>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('home.progress.recentTitle')}</Text>
        {recent.length > 0 ? (
          recent.map(workout => (
            <View key={workout.id} style={styles.recentRow}>
              <View style={styles.recentMain}>
                <Text style={styles.recentName} numberOfLines={1}>
                  {workout.name || t('stats.history.unnamed')}
                </Text>
                <Text style={styles.muted}>{formatShortDate(workout.date)}</Text>
              </View>
              <Text style={styles.recentMeta}>
                {workout.volume > 0
                  ? t('home.progress.recentMetaWithVolume', {
                      duration: workout.duration,
                      volume: formatVolume(workout.volume),
                    })
                  : t('home.progress.recentMeta', { duration: workout.duration })}
              </Text>
            </View>
          ))
        ) : status === 'error' ? (
          <View>
            <Text style={styles.muted}>{t('home.progress.loadFailed')}</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={onRetry}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={styles.emptyButtonText}>{t('home.progress.retry')}</Text>
            </TouchableOpacity>
          </View>
        ) : status === 'loading' ? (
          <Text style={styles.muted}>{t('home.progress.loading')}</Text>
        ) : (
          <View>
            <Text style={styles.muted}>{t('home.progress.empty')}</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => navigation?.navigate('Add')}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={styles.emptyButtonText}>{t('home.progress.logWorkout')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

function weekdayLabel(dayKey, locale) {
  const [year, month, day] = dayKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(locale, { weekday: 'short' });
}

function Metric({ value, label, styles }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const createStyles = c =>
  StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderRadius: 20,
      padding: 16,
      marginBottom: 14,
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    eyebrow: {
      color: c.accentText,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    link: {
      color: c.accentText,
      fontSize: 13,
      fontWeight: '800',
    },
    goalRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
      marginBottom: 8,
    },
    goalTitle: {
      color: c.text,
      fontSize: 18,
      fontWeight: '800',
    },
    goalValue: {
      color: c.text,
      fontSize: 15,
      fontWeight: '900',
    },
    track: {
      height: 8,
      borderRadius: 4,
      backgroundColor: c.surfaceAlt,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: 4,
      backgroundColor: c.accent,
    },
    dayRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 12,
    },
    day: {
      alignItems: 'center',
      gap: 4,
      width: 30,
    },
    dayDot: {
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor: c.surfaceAlt,
    },
    dayDotTrained: {
      backgroundColor: c.accent,
    },
    dayDotToday: {
      borderWidth: 2,
      borderColor: c.accentText,
    },
    dayLabel: {
      color: c.textMuted,
      fontSize: 11,
      fontWeight: '800',
    },
    dayLabelToday: {
      color: c.text,
    },
    metricRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 14,
    },
    metric: {
      flex: 1,
      backgroundColor: c.surfaceAlt,
      borderRadius: 14,
      paddingVertical: 10,
      paddingHorizontal: 10,
    },
    metricValue: {
      color: c.text,
      fontSize: 17,
      fontWeight: '900',
    },
    metricLabel: {
      color: c.textMuted,
      fontSize: 11,
      fontWeight: '800',
      marginTop: 2,
    },
    section: {
      borderTopWidth: 1,
      borderTopColor: c.border,
      marginTop: 14,
      paddingTop: 12,
    },
    sectionTitle: {
      flex: 1,
      color: c.text,
      fontSize: 14,
      fontWeight: '800',
      marginBottom: 6,
    },
    muted: {
      color: c.textMuted,
      fontSize: 12,
      fontWeight: '700',
      marginTop: 6,
    },
    recentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingVertical: 6,
    },
    recentMain: {
      flex: 1,
    },
    recentName: {
      color: c.text,
      fontSize: 14,
      fontWeight: '800',
    },
    recentMeta: {
      color: c.textSecondary,
      fontSize: 13,
      fontWeight: '800',
    },
    emptyButton: {
      alignSelf: 'flex-start',
      backgroundColor: c.accent,
      borderRadius: 14,
      paddingHorizontal: 16,
      paddingVertical: 10,
      marginTop: 10,
    },
    emptyButtonText: {
      color: c.onAccent,
      fontSize: 14,
      fontWeight: '900',
    },
  });
