import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { askCoachAbout } from '../services/coachBus';
import {
  getCycleInfo,
  getCyclePerformanceInsights,
  getCyclePredictions,
  getFullCycleCalendarDays,
  getPhasePlan,
} from '../utils/cycleUtils';
import { useWorkouts } from '../hooks/useWorkouts';
import { ThemedStatusBar, useStyles, useTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';

const cycleTabs = ['overview', 'calendar', 'analysis'];
const knowledgeTopics = [
  'recovery',
  'pms',
  'ovulation',
  'nutrition',
  'hormones',
];
const coachQuestions = ['lowEnergy', 'legDay', 'weaker'];

export default function CycleScreen({
  user,
  token,
}) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { t } = useI18n();

  const profile = user?.profile;
  const checkIns = user?.cycleCheckIns;
  const cycle = getCycleInfo(profile);
  const phasePlan = getPhasePlan(cycle.phaseKey);
  const predictions = getCyclePredictions(profile || {});
  const calendarDays = getFullCycleCalendarDays(profile);
  const { workouts, status: workoutsStatus } = useWorkouts(
    token,
    user?.workoutsCount,
  );

  const [activeTab, setActiveTab] = useState('overview');

  const periodHistory = user?.periodHistory;
  const insights = useMemo(
    () => getCyclePerformanceInsights(workouts, profile || {}, checkIns || [], periodHistory),
    [checkIns, periodHistory, profile, workouts],
  );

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
            <Text style={styles.eyebrow}>{t('cycleScreen.eyebrow')}</Text>
            <Text style={styles.title}>{t('cycleScreen.title')}</Text>
          </View>
          <View
            style={styles.dayBadge}
            accessible
            accessibilityLabel={
              cycle.day
                ? t('cycleScreen.dayBadgeA11y', { day: cycle.day })
                : undefined
            }
          >
            <Text style={styles.dayBadgeLabel}>
              {t('cycleScreen.dayBadge')}
            </Text>
            <Text style={styles.dayBadgeValue}>{cycle.day || '-'}</Text>
          </View>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>{t('cycleScreen.todayPhase')}</Text>
          <Text style={styles.heroTitle}>{cycle.phase}</Text>
          <Text style={styles.heroText}>{cycle.tip}</Text>
        </View>

        <View style={styles.tabRow}>
          {cycleTabs.map(tab => (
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
                {t(`cycleScreen.tabs.${tab}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'calendar' && (
          <View style={styles.card}>
            <SectionHeader
              title={t('cycleScreen.calendar.title')}
              meta={t('cycleScreen.calendar.meta', {
                count: calendarDays.length,
              })}
            />
            <View style={styles.legendRow}>
              <Legend
                color={colors.phaseMenstrual}
                label={t('cycleScreen.calendar.menstrual')}
              />
              <Legend
                color={colors.phaseFollicular}
                label={t('cycleScreen.calendar.follicular')}
              />
              <Legend
                color={colors.phaseOvulation}
                label={t('cycleScreen.calendar.ovulation')}
              />
              <Legend
                color={colors.phaseLuteal}
                label={t('cycleScreen.calendar.luteal')}
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.calendarRow}>
                {calendarDays.map((day, index) => (
                  <View
                    key={day.id}
                    style={[
                      styles.dayTile,
                      index === 0 && styles.dayTileToday,
                      styles[`phase_${day.phaseKey}`],
                    ]}
                  >
                    <Text style={styles.dayLabel}>{day.dayLabel}</Text>
                    <Text style={styles.dateLabel}>{day.dateLabel}</Text>
                    <Text style={styles.cycleDayLabel}>
                      {day.cycleDay
                        ? t('cycleScreen.calendar.cycleDay', {
                            day: day.cycleDay,
                          })
                        : t('common.noValue')}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {activeTab === 'overview' && (
          <>
            <View style={styles.card}>
              <SectionHeader
                title={t('cycleScreen.overview.predictions')}
                meta={t('cycleScreen.overview.predictionsMeta')}
              />
              <View style={styles.predictionGrid}>
                {predictions.map(item => (
                  <View key={item.label} style={styles.predictionTile}>
                    <Text style={styles.predictionValue}>{item.value}</Text>
                    <Text style={styles.predictionLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.card}>
              <SectionHeader
                title={t('cycleScreen.overview.plan')}
                meta={phasePlan.intensity}
              />
              <Text style={styles.phaseMessage}>{phasePlan.message}</Text>
              <View style={styles.planGrid}>
                {phasePlan.workouts.map(item => (
                  <View key={item} style={styles.planChip}>
                    <Text style={styles.planChipText}>{item}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.avoidText}>
                {t('cycleScreen.overview.avoid', { items: phasePlan.avoid })}
              </Text>
            </View>

            <View style={styles.card}>
              <SectionHeader
                title={t('cycleScreen.overview.nutrition')}
                meta={cycle.phase}
              />
              <Text style={styles.explainText}>{cycle.nutrition}</Text>
            </View>
          </>
        )}

        {activeTab === 'analysis' && (
          <>
            <View style={styles.card}>
              <SectionHeader
                title={t('cycleScreen.analysis.patternTitle')}
                meta={t('cycleScreen.analysis.patternMeta')}
              />
              <Text style={styles.explainText}>
                {t('cycleScreen.analysis.patternText')}
              </Text>
            </View>

            <View style={styles.card}>
              <SectionHeader
                title={t('cycleScreen.analysis.labTitle')}
                meta={t('cycleScreen.analysis.labMeta')}
              />
              {workoutsStatus === 'error' ? (
                <Text style={styles.insightText}>
                  {t('cycleScreen.analysis.loadFailed')}
                </Text>
              ) : workoutsStatus === 'loading' && workouts.length === 0 ? (
                <Text style={styles.insightText}>
                  {t('cycleScreen.analysis.loading')}
                </Text>
              ) : (
                insights.map(item => (
                  <Text key={item} style={styles.insightText}>
                    {item}
                  </Text>
                ))
              )}
            </View>

            <View style={styles.card}>
              <SectionHeader
                title={t('cycleScreen.analysis.knowledgeTitle')}
                meta={t('cycleScreen.analysis.knowledgeMeta')}
              />
              {knowledgeTopics.map(topic => (
                <AskLunaRow
                  key={topic}
                  label={t(`cycleScreen.analysis.knowledge.${topic}`)}
                  question={t('cycleScreen.analysis.askAbout', {
                    topic: t(`cycleScreen.analysis.knowledge.${topic}`),
                  })}
                />
              ))}
            </View>

            <View style={styles.card}>
              <SectionHeader
                title={t('cycleScreen.analysis.questionsTitle')}
                meta={t('cycleScreen.analysis.questionsMeta')}
              />
              {coachQuestions.map(question => (
                <AskLunaRow
                  key={question}
                  label={t(`cycleScreen.analysis.questions.${question}`)}
                  question={t(`cycleScreen.analysis.questions.${question}`)}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({ title, meta }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionMeta}>{meta}</Text>
    </View>
  );
}

function Legend({ color, label }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function AskLunaRow({ label, question }) {
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  return (
    <TouchableOpacity
      style={[styles.questionRow, styles.questionRowPressable]}
      onPress={() => askCoachAbout(question)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityHint={t('cycleScreen.analysis.askHint')}
    >
      <Text style={[styles.questionText, styles.questionTextPressable]}>{label}</Text>
      <Text style={styles.questionChevron}>›</Text>
    </TouchableOpacity>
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
    dayBadge: {
      flexShrink: 0,
      width: 62,
      height: 62,
      borderRadius: 18,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayBadgeLabel: {
      color: c.onAccent,
      fontSize: 11,
      fontWeight: '900',
    },
    dayBadgeValue: {
      color: c.onAccent,
      fontSize: 22,
      fontWeight: '900',
    },
    heroCard: {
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
    },
    heroTitle: {
      color: c.text,
      fontSize: 28,
      fontWeight: '900',
      marginTop: 6,
    },
    heroText: {
      color: c.textSecondary,
      fontSize: 14,
      fontWeight: '800',
      lineHeight: 21,
      marginTop: 8,
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: 20,
      padding: 16,
      marginBottom: 14,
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
      minHeight: 40,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tabActive: {
      backgroundColor: c.accent,
    },
    tabText: {
      color: c.textSecondary,
      fontSize: 11,
      fontWeight: '900',
    },
    tabTextActive: {
      color: c.onAccent,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      marginBottom: 12,
    },
    sectionTitle: {
      color: c.text,
      fontSize: 18,
      fontWeight: '900',
    },
    sectionMeta: {
      color: c.accentText,
      fontSize: 12,
      fontWeight: '900',
    },
    phase_menstrual: {
      backgroundColor: c.phaseMenstrual,
    },
    phase_follicular: {
      backgroundColor: c.phaseFollicular,
    },
    phase_ovulation: {
      backgroundColor: c.phaseOvulation,
    },
    phase_luteal: {
      backgroundColor: c.phaseLuteal,
    },
    predictionGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    predictionTile: {
      width: '48%',
      backgroundColor: c.surfaceAlt,
      borderRadius: 16,
      padding: 12,
    },
    predictionValue: {
      color: c.accentText,
      fontSize: 18,
      fontWeight: '900',
    },
    predictionLabel: {
      color: c.textSecondary,
      fontSize: 11,
      fontWeight: '800',
      marginTop: 5,
    },
    calendarRow: {
      flexDirection: 'row',
      gap: 8,
    },
    legendRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 12,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    legendDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    legendText: {
      color: c.textSecondary,
      fontSize: 11,
      fontWeight: '800',
    },
    dayTile: {
      width: 58,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.borderStrong,
      backgroundColor: c.surfaceAlt,
      paddingVertical: 10,
      alignItems: 'center',
    },
    dayTileToday: {
      borderColor: c.accent,
    },
    dayLabel: {
      color: c.textMuted,
      fontSize: 10,
      fontWeight: '900',
    },
    dateLabel: {
      color: c.text,
      fontSize: 20,
      fontWeight: '900',
      marginTop: 4,
    },
    cycleDayLabel: {
      color: c.accentText,
      fontSize: 11,
      fontWeight: '900',
      marginTop: 4,
    },
    phaseMessage: {
      color: c.textSecondary,
      fontSize: 14,
      fontWeight: '800',
      lineHeight: 21,
      marginBottom: 12,
    },
    planGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    planChip: {
      backgroundColor: c.accentSoft,
      borderWidth: 1,
      borderColor: c.accent,
      borderRadius: 14,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    planChipText: {
      color: c.accentText,
      fontSize: 12,
      fontWeight: '900',
    },
    avoidText: {
      color: c.textMuted,
      fontSize: 12,
      fontWeight: '800',
      lineHeight: 18,
      marginTop: 12,
    },
    explainText: {
      color: c.textSecondary,
      fontSize: 14,
      fontWeight: '800',
      lineHeight: 21,
    },
    insightText: {
      color: c.textSecondary,
      fontSize: 13,
      fontWeight: '800',
      lineHeight: 20,
      marginBottom: 8,
    },
    questionRowPressable: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    questionTextPressable: {
      flex: 1,
    },
    questionChevron: {
      color: c.accent,
      fontSize: 20,
      fontWeight: '900',
      marginLeft: 8,
    },
    questionRow: {
      backgroundColor: c.surfaceAlt,
      borderRadius: 14,
      padding: 12,
      marginBottom: 8,
    },
    questionText: {
      color: c.text,
      fontSize: 13,
      fontWeight: '800',
      lineHeight: 19,
    },
  });
