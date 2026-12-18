import { Image, StyleSheet, Text, View } from 'react-native';
import checkIcon from '../assets/images/checked.png';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import { challengeBadge, challengeCategory, challengeTitle } from '../i18n/catalogText';

export default function ChallengeCard({ challenge }) {
  const progress = challenge.progress || 0;
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  const target = Number(challenge.target) || 0;

  const completed = challenge.completed ?? (target > 0 && progress >= target);

  const percent = target > 0 ? Math.min(Math.max(progress / target, 0), 1) : completed ? 1 : 0;

  return (
    <View style={[styles.card, completed && styles.completedCard]}>
      <View style={styles.topRow}>
        <Text style={styles.category}>{challengeCategory(challenge)}</Text>
        <Image
          source={checkIcon}
          style={[
            styles.checkIcon,
            { tintColor: completed ? colors.accent : colors.inactive },
          ]}
        />
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {challengeTitle(challenge)}
      </Text>

      <View style={styles.progressMeta}>
        <Text style={styles.progressText}>
          {progress} / {target}
        </Text>
        <Text style={styles.rewardText}>
          {t('rewards.card.reward', { xp: challenge.rewardXp || 25 })}
        </Text>
      </View>

      <View style={styles.progressBg}>
        <View style={[styles.progressFill, { width: `${percent * 100}%` }]} />
      </View>

      <Text style={styles.badgeText}>
        {t('rewards.card.badge', { badge: challengeBadge(challenge) })}
      </Text>
    </View>
  );
}

const createStyles = c =>
  StyleSheet.create({
  card: {
    width: '48%',
    minHeight: 160,
    backgroundColor: c.surface,
    padding: 14,
    borderRadius: 18,
    justifyContent: 'space-between',
  },
  completedCard: {
    borderWidth: 1,
    borderColor: c.accent,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  category: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '900',
  },
  checkIcon: {
    width: 20,
    height: 20,
  },
  title: {
    color: c.text,
    fontSize: 15,
    fontWeight: '900',
    lineHeight: 20,
    marginTop: 10,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  progressText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  rewardText: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
  },
  progressBg: {
    height: 7,
    backgroundColor: c.surfaceAlt,
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: {
    height: 7,
    backgroundColor: c.accent,
  },
  badgeText: {
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 10,
  },
});
