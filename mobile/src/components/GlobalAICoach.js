import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { askCoach, getMe, getRecommendation } from '../services/authService';
import AiConsentCard from './AiConsentCard';
import { onAskCoach } from '../services/coachBus';
import { useWorkouts } from '../hooks/useWorkouts';
import { getCycleInfo } from '../utils/cycleUtils';
import { toDayKey, workoutDate, workoutDayKey } from '../utils/dates';
import { getTodayCheckIn, getTodayWorkout } from '../utils/todayWorkout';
import { getWeekProgress } from '../utils/workoutStats';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';

const promptChips = ['whatToday', 'cycleAdvice', 'lowEnergy', 'plateau'];

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_TURNS = 10;
const MAX_HISTORY_TEXT = 2000;

let nextMessageId = 0;

export default function GlobalAICoach({ user, token, recommendation, onUserUpdate, onRecommendationUpdate }) {
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const styles = useStyles(createStyles);
  const { width, height } = useWindowDimensions();

  const windowSize = useRef({ width, height });
  windowSize.current = { width, height };
  const dragPosition = useRef(
    new Animated.ValueXY({
      x: Math.max(width - 82, 18),
      y: Math.round(height * 0.46),
    }),
  ).current;
  const dragOffset = useRef({ x: Math.max(width - 82, 18), y: Math.round(height * 0.46) });
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');

  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [consentDismissed, setConsentDismissed] = useState(false);
  const wasDragged = useRef(false);

  const requestRef = useRef(0);
  const inFlightRef = useRef(false);
  const { workouts, status: workoutsStatus } = useWorkouts(token, user?.workoutsCount);

  const cycle = useMemo(() => getCycleInfo(user?.profile), [user?.profile]);
  const coachContext = useMemo(
    () => buildCoachContext({ cycle, recommendation, user, workouts, workoutsStatus, t, locale }),
    [cycle, recommendation, user, workouts, workoutsStatus, t, locale],
  );

  useEffect(() => {
    requestRef.current += 1;
    setMessages([]);
  }, [user?.id]);

  const clearConversation = () => {
    requestRef.current += 1;
    inFlightRef.current = false;
    setIsLoading(false);
    setMessages([]);
    setError('');
  };

  const refreshFromServer = () => {
    if (!token) return;
    getMe(token)
      .then(result => result?.user && onUserUpdate?.(result.user))
      .catch(() => {});
    getRecommendation(token)
      .then(result => result?.recommendation && onRecommendationUpdate?.(result.recommendation))
      .catch(() => {});
  };

  const openCoach = () => {
    clearConversation();
    setMessage('');
    setConsentDismissed(false);
    setVisible(true);
    refreshFromServer();
  };

  const openCoachRef = useRef(openCoach);
  openCoachRef.current = openCoach;
  useEffect(
    () =>
      onAskCoach(question => {
        openCoachRef.current();
        setMessage(question);
      }),
    [],
  );

  const closeCoach = () => {
    clearConversation();
    setMessage('');
    setVisible(false);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3,
      onPanResponderGrant: () => {
        wasDragged.current = false;
      },
      onPanResponderMove: (_, gestureState) => {
        if (Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3) {
          wasDragged.current = true;
        }
        dragPosition.setValue(clampedPosition(dragOffset.current, gestureState, windowSize.current));
      },
      onPanResponderRelease: (_, gestureState) => {
        dragOffset.current = clampedPosition(dragOffset.current, gestureState, windowSize.current);
        dragPosition.setValue(dragOffset.current);
      },
    }),
  ).current;

  const handleAsk = async () => {
    const question = message.trim();
    if (!question) {
      setError(t('coach.emptyQuestion'));
      return;
    }
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    const history = messages.slice(-MAX_HISTORY_TURNS).map(item => ({
      role: item.role,
      text: item.text.slice(0, MAX_HISTORY_TEXT),
    }));
    setIsLoading(true);
    setError('');

    try {

      const result = await askCoach(token, { message: question, history });
      if (requestId !== requestRef.current) return;
      nextMessageId += 2;
      setMessages(current => [
        ...current,
        { id: nextMessageId - 1, role: 'user', text: question },
        {
          id: nextMessageId,
          role: 'assistant',
          text: result.answer || '',
          source: result.source === 'ai' ? 'ai' : 'fallback',
          notice: result.notice || '',
        },
      ]);
      setMessage('');
    } catch (err) {

      if (requestId === requestRef.current) setError(err.message || t('coach.askFailed'));
    } finally {
      if (requestId === requestRef.current) {
        inFlightRef.current = false;
        setIsLoading(false);
      }
    }
  };

  return (
    <>
      <Animated.View
        style={[
          styles.floatingButtonWrap,
          {
            transform: dragPosition.getTranslateTransform(),
          },
        ]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => {
            if (!wasDragged.current) {
              openCoach();
            }
            wasDragged.current = false;
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={t('coach.openLabel')}
        >
          <Text style={styles.floatingText}>{t('coach.button')}</Text>
        </TouchableOpacity>
      </Animated.View>

      <Modal visible={visible} animationType="slide" transparent onRequestClose={closeCoach}>
        <View style={styles.modalBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.eyebrow}>{t('coach.eyebrow')}</Text>
                <Text style={styles.title} accessibilityRole="header">{t('coach.title')}</Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeCoach}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={t('coach.closeLabel')}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {!user?.aiConsent && !consentDismissed && (
                <AiConsentCard
                  user={user}
                  token={token}
                  onUserUpdate={onUserUpdate}
                  onDismiss={() => setConsentDismissed(true)}
                />
              )}
              <View style={styles.recoveryCard}>
                <Text style={styles.cardLabel}>{t('coach.noticed')}</Text>
                <Text style={styles.recoveryTitle}>
                  {coachContext.title}
                </Text>
                <Text style={styles.cardText}>
                  {coachContext.message}
                </Text>
              </View>

              <View style={styles.memoryGrid}>
                {coachContext.memoryFacts.map(fact => (
                  <View key={fact} style={styles.memoryPill}>
                    <Text style={styles.memoryText}>{fact}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.storyCard}>
                <Text style={styles.cardLabel}>{t('coach.weeklyHistory')}</Text>
                <Text style={styles.cardText}>
                  {coachContext.weeklyStory}
                </Text>
              </View>

              {messages.map(item =>
                item.role === 'user' ? (
                  <View key={item.id} style={styles.userBubble}>
                    <Text style={styles.answerLabel}>{t('coach.youLabel')}</Text>
                    <Text style={styles.answerText}>{item.text}</Text>
                  </View>
                ) : (
                  <View key={item.id} style={[styles.answerCard, item.source !== 'ai' && styles.fallbackCard]}>
                    <Text style={styles.answerLabel}>
                      {item.source === 'ai' ? t('coach.answerLabel') : t('coach.fallbackLabel')}
                    </Text>
                    {!!item.notice && <Text style={styles.noticeText}>{item.notice}</Text>}
                    <Text style={styles.answerText}>{item.text}</Text>
                  </View>
                ),
              )}

              {messages.length > 0 && (
                <TouchableOpacity onPress={clearConversation} accessibilityRole="button" style={styles.newChatButton}>
                  <Text style={styles.newChatText}>{t('coach.newChat')}</Text>
                </TouchableOpacity>
              )}

              <View style={styles.chipGrid}>
                {promptChips.map(chip => (
                  <TouchableOpacity
                    key={chip}
                    style={styles.promptChip}
                    onPress={() => setMessage(t(`coach.chips.${chip}`))}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                  >
                    <Text style={styles.promptChipText}>{t(`coach.chips.${chip}`)}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.inputCard}>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder={t('coach.inputPlaceholder')}
                  placeholderTextColor={colors.placeholder}
                  multiline
                  maxLength={MAX_MESSAGE_LENGTH}
                  accessibilityLabel={t('coach.inputLabel')}
                  style={styles.input}
                />
                <TouchableOpacity
                  style={[
                    styles.askButton,
                    isLoading && styles.askButtonDisabled,
                  ]}
                  onPress={handleAsk}
                  disabled={isLoading}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isLoading, busy: isLoading }}
                >
                  <Text style={styles.askButtonText}>
                    {isLoading ? t('coach.thinking') : t('coach.ask')}
                  </Text>
                  <Text style={styles.sendText}>›</Text>
                </TouchableOpacity>
              </View>

              {!!error && (
                <View style={styles.errorCard}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function clampedPosition(offset, gestureState, size) {
  return {
    x: clamp(offset.x + gestureState.dx, 10, size.width - 68),
    y: clamp(offset.y + gestureState.dy, 90, size.height - 140),
  };
}

function buildCoachContext({ cycle, recommendation, user, workouts, workoutsStatus, t, locale }) {
  const known = workoutsStatus === 'ready';
  const sortedWorkouts = [...(workouts || [])].sort(
    (a, b) => (workoutDate(b)?.getTime() || 0) - (workoutDate(a)?.getTime() || 0),
  );

  const todayKey = toDayKey(new Date());
  const todayWorkout = known ? sortedWorkouts.find(workout => workoutDayKey(workout) === todayKey) : null;
  const lastWorkout = known ? sortedWorkouts[0] || null : null;

  const weeklyWorkoutCount = getWeekProgress(sortedWorkouts, user?.profile?.trainingDays).count;
  const recommendedTitle = getTodayWorkout({
    cycle,
    recommendation,
    checkIn: getTodayCheckIn(user?.cycleCheckIns),
    profile: user?.profile,
  }).title;
  const cycleDayText = cycle?.day
    ? t('coach.context.cycleDay', { day: cycle.day })
    : t('coach.context.noCycleDay');

  const lastWorkoutText = !known
    ? t(workoutsStatus === 'error' ? 'coach.context.workoutsUnavailable' : 'coach.context.workoutsLoading')
    : lastWorkout
    ? t('coach.context.lastWorkout', {
        name: lastWorkout.workout_name || t('coach.context.unnamedWorkout'),
        when: formatRelativeDate(lastWorkout, t, locale),
      })
    : t('coach.context.noWorkoutYet');
  const weeklyText = known ? weeklyWorkoutCount : lastWorkoutText;
  const phaseText = cycle.day
    ? t('coach.context.phaseWithDay', { phase: cycle.phase, day: cycle.day })
    : cycle.phase;

  let title = t('coach.context.titleDefault');

  if (todayWorkout) {
    title = t('coach.context.titleTrainedToday');
  } else if (cycle.phaseKey === 'luteal') {
    title = t('coach.context.titleLuteal');
  } else if (cycle.phaseKey === 'ovulation') {
    title = t('coach.context.titleOvulation');
  }

  const message = todayWorkout
    ? t('coach.context.messageTrainedToday', {
        name: todayWorkout.workout_name || t('coach.context.unnamedWorkoutLong'),
        phase: phaseText,
      })
    : t('coach.context.messageDefault', {
        phase: phaseText,
        last: lastWorkoutText,
        recommendation: recommendedTitle,
      });

  const weeklyStory = !known
    ? t(workoutsStatus === 'error' ? 'coach.context.weeklyUnavailable' : 'coach.context.workoutsLoading')
    : weeklyWorkoutCount > 0
    ? `${t('coach.context.weeklyCount', { count: weeklyWorkoutCount })} ${
        todayWorkout
          ? t('coach.context.weeklyTrainedToday')
          : t('coach.context.weeklyNotToday', { cycleDay: cycleDayText })
      }`
    : t('coach.context.weeklyNone', { cycleDay: cycleDayText });

  return {
    memoryFacts: [
      t('coach.context.factCycle', { cycleDay: cycleDayText }),
      todayWorkout ? t('coach.context.factTodayDone') : t('coach.context.factTodayNone'),
      t('coach.context.factWeekly', { count: weeklyText }),
      t('coach.context.factLast', { last: lastWorkoutText }),
    ],
    message,
    title,
    weeklyStory,
  };
}

function formatRelativeDate(workout, t, locale) {
  const key = workoutDayKey(workout);
  if (!key) return '-';
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (key === toDayKey(today)) return t('coach.context.today');
  if (key === toDayKey(yesterday)) return t('coach.context.yesterday');

  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
  });
}

const createStyles = c =>
  StyleSheet.create({
  floatingButtonWrap: {
    position: 'absolute',
    zIndex: 50,
  },
  floatingButton: {
    width: 58,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.accent,
    borderRadius: 22,
    shadowColor: c.accent,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  floatingText: {
    color: c.onAccent,
    fontSize: 13,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: c.scrim,
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: c.background,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 18,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  eyebrow: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 5,
  },
  title: {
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
  recoveryCard: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  cardLabel: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  recoveryTitle: {
    color: c.text,
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
  },
  cardText: {
    color: c.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  memoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  memoryPill: {
    backgroundColor: c.surface,
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  memoryText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  storyCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  promptChip: {
    backgroundColor: c.surfaceAlt,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  promptChipText: {
    color: c.text,
    fontSize: 12,
    fontWeight: '800',
  },
  inputCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 13,
    marginBottom: 10,
  },
  input: {
    minHeight: 86,
    color: c.text,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    textAlignVertical: 'top',
  },
  askButton: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.accent,
    borderRadius: 15,
    paddingVertical: 13,
    marginTop: 10,
  },
  askButtonDisabled: {
    opacity: 0.65,
  },
  askButtonText: {
    color: c.onAccent,
    fontSize: 15,
    fontWeight: '900',
  },
  sendText: {
    color: c.onAccent,
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 24,
  },
  answerCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: c.accent,
    marginBottom: 10,
  },
  answerLabel: {
    color: c.accentText,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  answerText: {
    color: c.text,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    backgroundColor: c.accentSoft,
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
  },
  fallbackCard: {
    borderColor: c.borderStrong,
    borderStyle: 'dashed',
  },
  noticeText: {
    color: c.textMuted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '800',
    marginBottom: 8,
  },
  newChatButton: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    marginBottom: 12,
  },
  newChatText: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '900',
  },
  errorCard: {
    backgroundColor: c.dangerSurface,
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
  },
  errorText: {
    color: c.dangerText,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '800',
  },
});
