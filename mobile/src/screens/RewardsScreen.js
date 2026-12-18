import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ChallengeCard from '../components/ChallengeCard';
import BackButton from '../components/BackButton';
import { ThemedStatusBar, useStyles } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import { challengeBadge, challengeTitle } from '../i18n/catalogText';
import { nextStreakGoal } from '../utils/rewards';
import { XP_PER_WORKOUT } from '../../../shared/rules';

const tabs = ['all', 'active', 'completed'];

export default function RewardsScreen({ user, navigation }) {
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState('all');

  const challenges = user?.challenges || [];
  const completedCount = challenges.filter(
    challenge => challenge.completed,
  ).length;
  const totalCount = challenges.length;
  const completionPercent = totalCount ? completedCount / totalCount : 0;
  const totalXp = user?.xp || 0;

  const badgeCount = user?.badges?.length || 0;
  const streak = user?.streak || 0;
  const streakGoal = nextStreakGoal(challenges, streak);
  const nextGoal = challenges.find(challenge => !challenge.completed);

  const visibleChallenges = challenges.filter(challenge => {
    if (activeTab === 'active') return !challenge.completed;
    if (activeTab === 'completed') return challenge.completed;
    return true;
  });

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
            <Text style={styles.eyebrow}>{t('rewards.eyebrow')}</Text>
            <Text style={styles.title}>{t('rewards.title')}</Text>
          </View>
          <View style={styles.xpBadge}>
            <Text style={styles.xpBadgeLabel}>{t('rewards.xp')}</Text>
            <Text style={styles.xpBadgeValue}>{totalXp}</Text>
          </View>
        </View>

        <View style={styles.progressHero}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroEyebrow}>{t('rewards.progress.eyebrow')}</Text>
              <Text style={styles.heroTitle}>
                {t('rewards.progress.completed', { done: completedCount, total: totalCount })}
              </Text>
            </View>
            <Text style={styles.heroPercent}>
              {Math.round(completionPercent * 100)}%
            </Text>
          </View>

          <View style={styles.heroProgressTrack}>
            <View
              style={[
                styles.heroProgressFill,
                { width: `${completionPercent * 100}%` },
              ]}
            />
          </View>

          <View style={styles.xpRow}>
            <MiniMetric
              value={t('rewards.metrics.xpValue', { count: totalXp })}
              label={t('rewards.metrics.total')}
            />
            <MiniMetric value={`${badgeCount}`} label={t('rewards.metrics.badges')} />
            <MiniMetric
              value={t('rewards.metrics.streakValue', { count: streak })}
              label={t('rewards.metrics.streak')}
            />
          </View>
        </View>

        <View style={styles.streakCard}>
          <View>
            <Text style={styles.sectionEyebrow}>{t('rewards.streak.eyebrow')}</Text>
            <Text style={styles.streakValue}>
              {t('rewards.streak.value', { count: streak })}
            </Text>
            <Text style={styles.streakText}>
              {streakGoal
                ? t('rewards.streak.untilBadge', {
                    days: streakGoal.daysLeft,
                    badge: challengeBadge(streakGoal.challenge),
                  })
                : t('rewards.streak.allDone')}
            </Text>
          </View>
          <View style={styles.streakRing}>
            <Text style={styles.streakRingText}>
              {streakGoal ? `${streak}/${streakGoal.challenge.target}` : '✓'}
            </Text>
          </View>
        </View>

        {nextGoal && (
          <View style={styles.nextGoalCard}>
            <Text style={styles.sectionEyebrow}>{t('rewards.nextGoal.eyebrow')}</Text>
            <Text style={styles.nextGoalTitle}>{challengeTitle(nextGoal)}</Text>
            <View style={styles.nextGoalRow}>
              <Text style={styles.nextGoalProgress}>
                {nextGoal.progress} / {nextGoal.target}
              </Text>
              <TouchableOpacity
                style={styles.continueButton}
                onPress={() => navigation?.navigate('Add')}
                activeOpacity={0.85}
                accessibilityRole="button"
              >
                <Text style={styles.continueButtonText}>{t('rewards.nextGoal.continue')}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.smallProgressTrack}>
              <View
                style={[
                  styles.smallProgressFill,
                  {
                    width: `${
                      Math.min(nextGoal.progress / nextGoal.target, 1) * 100
                    }%`,
                  },
                ]}
              />
            </View>
          </View>
        )}

        <View style={styles.tabRow}>
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.85}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === tab }}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && styles.tabTextActive,
                ]}
              >
                {t(`rewards.tabs.${tab}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.challengeGrid}>
          {visibleChallenges.map(challenge => (
            <ChallengeCard key={challenge.id} challenge={challenge} />
          ))}
        </View>

        <View style={styles.logicCard}>
          <Text style={styles.sectionTitle}>{t('rewards.logic.title')}</Text>
          <Text style={styles.logicText}>{t('rewards.logic.text', { xp: XP_PER_WORKOUT })}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function MiniMetric({ value, label }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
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
  xpBadge: {
    flexShrink: 0,
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xpBadgeLabel: {
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  xpBadgeValue: {
    color: c.accentText,
    fontSize: 18,
    fontWeight: '900',
  },
  progressHero: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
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
    fontSize: 24,
    fontWeight: '900',
  },
  heroPercent: {
    color: c.accentText,
    fontSize: 24,
    fontWeight: '900',
  },
  heroProgressTrack: {
    height: 12,
    backgroundColor: c.onAccentTrackStrong,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 14,
  },
  heroProgressFill: {
    height: '100%',
    backgroundColor: c.onAccent,
    borderRadius: 8,
  },
  xpRow: {
    flexDirection: 'row',
    gap: 9,
  },

  metricCard: {
    flex: 1,
    backgroundColor: c.onAccentTrack,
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
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2,
  },
  streakCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  sectionEyebrow: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  streakValue: {
    color: c.text,
    fontSize: 34,
    fontWeight: '900',
  },
  streakText: {
    color: c.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  streakRing: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 7,
    borderColor: c.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakRingText: {
    color: c.text,
    fontSize: 15,
    fontWeight: '900',
  },
  sectionTitle: {
    color: c.text,
    fontSize: 18,
    fontWeight: '900',
  },
  nextGoalCard: {
    backgroundColor: c.surfaceAlt,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  nextGoalTitle: {
    color: c.text,
    fontSize: 21,
    fontWeight: '900',
    marginBottom: 12,
  },
  nextGoalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  nextGoalProgress: {
    color: c.textSecondary,
    fontSize: 14,
    fontWeight: '900',
  },
  continueButton: {
    backgroundColor: c.accent,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  continueButtonText: {
    color: c.onAccent,
    fontSize: 13,
    fontWeight: '900',
  },
  smallProgressTrack: {
    height: 8,
    backgroundColor: c.surface,
    borderRadius: 6,
    overflow: 'hidden',
  },
  smallProgressFill: {
    height: '100%',
    backgroundColor: c.accent,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: c.surface,
    borderRadius: 16,
    padding: 4,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    minHeight: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
  },
  tabText: {
    color: c.textSecondary,
    fontSize: 13,
    fontWeight: '900',
  },
  tabTextActive: {
    color: c.accentText,
  },
  challengeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
    marginBottom: 14,
  },
  logicText: {
    color: c.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  logicCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
  },
});
