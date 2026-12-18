import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import DateTimeField from './DateTimeField';
import { confirmPeriodStarted } from '../services/authService';
import {
  formatShortDate,
  getPeriodSaveKind,
  parseDate,
  toLocalDateKey,
} from '../utils/cycleUtils';
import { startOfDay } from '../utils/dates';
import { useI18n } from '../i18n/I18nContext';
import { useStyles, useTheme } from '../theme/ThemeContext';

function initialForm(profile, today, mode) {
  const latest = parseDate(profile?.lastPeriodStart);
  const isCorrection = mode === 'correct' && Boolean(latest);

  if (!isCorrection) {
    return { isCorrection, start: today, ongoing: true, end: today };
  }

  const latestEnd = parseDate(profile.lastPeriodEnd);
  return { isCorrection, start: latest, ongoing: !latestEnd, end: latestEnd || today };
}

export default function PeriodLogCard({ user, token, open, mode = 'log', onOpenChange, onSaved }) {
  const styles = useStyles(createStyles);
  const { scheme } = useTheme();
  const { t, locale } = useI18n();
  const profile = user?.profile;
  const today = startOfDay(new Date());
  const [form, setForm] = useState(() => initialForm(profile, today, mode));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const savingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setForm(initialForm(profile, startOfDay(new Date()), mode));
    setError('');
  }, [open, mode, profile]);

  const latestLabel = profile?.lastPeriodStart
    ? formatShortDate(parseDate(profile.lastPeriodStart) || today)
    : '';
  const kind = getPeriodSaveKind(profile, form.start);
  const endBeforeStart = !form.ongoing && form.end < form.start;
  const canSave = !isSaving && kind !== 'locked' && !endBeforeStart;

  const update = changes => {
    setError('');
    setForm(current => ({ ...current, ...changes }));
  };

  const changeStart = value => {
    const start = startOfDay(value);
    update(form.end < start ? { start, ongoing: true, end: start } : { start });
  };

  const save = async action => {
    if (savingRef.current || !canSave) return;
    savingRef.current = true;
    setIsSaving(true);
    setError('');
    const date = toLocalDateKey(form.start);

    try {
      const result = await confirmPeriodStarted(token, date, {
        endDate: form.ongoing ? '' : toLocalDateKey(form.end),
        action,
      });
      onOpenChange(false);
      onSaved?.(result);
    } catch (err) {
      if (err.status === 409 && err.data?.code === 'confirm_required') {
        askHowToSave(err.data, date);
      } else {
        setError(err.message || t('home.periodLog.failed'));
      }
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const askHowToSave = ({ latest, canAddNew }, date) => {
    const params = {
      latest: formatShortDate(parseDate(latest?.start) || today),
      date: formatShortDate(parseDate(date)),
    };
    Alert.alert(
      t('home.periodLog.confirmTitle'),
      t(canAddNew ? 'home.periodLog.confirmText' : 'home.periodLog.confirmTextReplaceOnly', params),
      [
        { text: t('home.periodLog.replace'), onPress: () => save('replace') },
        canAddNew && { text: t('home.periodLog.addNew'), onPress: () => save('new') },
        { text: t('home.periodLog.cancel'), style: 'cancel' },
      ].filter(Boolean),
    );
  };

  const title = t(form.isCorrection && open ? 'home.periodLog.correctTitle' : 'home.periodLog.title');

  if (!open) {
    return (
      <View style={styles.card}>
        <View style={styles.collapsedRow}>
          <View style={styles.collapsedText}>
            <Text style={styles.eyebrow}>{t('home.periodLog.eyebrow')}</Text>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{t('home.periodLog.subtitle')}</Text>
          </View>
          <TouchableOpacity
            style={styles.openButton}
            onPress={() => onOpenChange(true)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={t('home.periodLog.title')}
          >
            <Text style={styles.openButtonText}>{t('home.periodLog.open')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.card, styles.cardOpen]}>
      <Text style={styles.eyebrow}>{t('home.periodLog.eyebrow')}</Text>
      <Text style={styles.title}>{title}</Text>

      <DateTimeField
        label={t('home.periodLog.start')}
        mode="date"
        value={form.start}
        maximumDate={today}
        onChange={changeStart}
        locale={locale}
        scheme={scheme}
        styles={styles}
      />

      <TouchableOpacity
        style={styles.toggleRow}
        onPress={() => update({ ongoing: !form.ongoing })}
        activeOpacity={0.85}
        accessibilityRole="switch"
        accessibilityLabel={t('home.periodLog.ongoing')}
        accessibilityState={{ checked: form.ongoing }}
      >
        <View>
          <Text style={styles.toggleTitle}>{t('home.periodLog.ongoing')}</Text>
          <Text style={styles.toggleHint}>{t('home.periodLog.ongoingHint')}</Text>
        </View>
        <View style={[styles.toggle, form.ongoing && styles.toggleActive]}>
          <View style={[styles.toggleKnob, form.ongoing && styles.toggleKnobActive]} />
        </View>
      </TouchableOpacity>

      {!form.ongoing && (
        <DateTimeField
          label={t('home.periodLog.end')}
          mode="date"
          value={form.end}
          minimumDate={form.start}
          maximumDate={today}
          onChange={value => update({ end: startOfDay(value) })}
          locale={locale}
          scheme={scheme}
          styles={styles}
        />
      )}

      <Text style={[styles.hint, kind === 'locked' && styles.errorText]}>
        {t(`home.periodLog.kind.${kind}`, {
          date: kind === 'new' ? formatShortDate(form.start) : latestLabel,
        })}
      </Text>
      {endBeforeStart && (
        <Text style={styles.errorText}>{t('home.periodLog.endBeforeStart')}</Text>
      )}
      {!!error && <Text style={styles.errorText}>{error}</Text>}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.primaryButton, !canSave && styles.buttonDisabled]}
          onPress={() => save()}
          disabled={!canSave}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
        >
          <Text style={styles.primaryText}>
            {t(isSaving ? 'home.periodLog.saving' : 'home.periodLog.save')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => onOpenChange(false)}
          disabled={isSaving}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>{t('home.periodLog.cancel')}</Text>
        </TouchableOpacity>
      </View>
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
    cardOpen: {
      borderWidth: 1,
      borderColor: c.accent,
    },
    collapsedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    collapsedText: {
      flex: 1,
    },
    eyebrow: {
      color: c.accentText,
      fontSize: 12,
      fontWeight: '800',
      marginBottom: 6,
      textTransform: 'uppercase',
    },
    title: {
      color: c.text,
      fontSize: 18,
      fontWeight: '900',
      marginBottom: 6,
    },
    subtitle: {
      color: c.textSecondary,
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 18,
    },
    openButton: {
      backgroundColor: c.accent,
      borderRadius: 15,
      paddingVertical: 11,
      paddingHorizontal: 18,
    },
    openButtonText: {
      color: c.onAccent,
      fontSize: 14,
      fontWeight: '900',
    },
    fieldLabel: {
      color: c.textLabel,
      fontSize: 12,
      fontWeight: '800',
      marginBottom: 6,
      marginTop: 8,
    },
    pickerField: { marginBottom: 6 },
    nativePicker: { alignSelf: 'flex-start', marginBottom: 6 },
    input: {
      backgroundColor: c.surfaceSunken,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 14,
      marginBottom: 10,
      minHeight: 48,
      justifyContent: 'center',
    },
    inputText: { color: c.text, fontSize: 15, fontWeight: '700' },
    toggleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: c.surfaceAlt,
      borderRadius: 16,
      padding: 13,
      marginVertical: 8,
    },
    toggleTitle: {
      color: c.text,
      fontSize: 15,
      fontWeight: '800',
    },
    toggleHint: {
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
    hint: {
      color: c.textSecondary,
      fontSize: 13,
      fontWeight: '700',
      lineHeight: 18,
      marginTop: 6,
    },
    errorText: {
      color: c.dangerText,
      fontSize: 13,
      fontWeight: '800',
      marginTop: 6,
    },
    actions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 14,
    },
    primaryButton: {
      flex: 1,
      backgroundColor: c.accent,
      borderRadius: 15,
      alignItems: 'center',
      paddingVertical: 13,
    },
    primaryText: {
      color: c.onAccent,
      fontSize: 14,
      fontWeight: '900',
    },
    secondaryButton: {
      flex: 1,
      backgroundColor: c.accentSoft,
      borderWidth: 1,
      borderColor: c.accent,
      borderRadius: 15,
      alignItems: 'center',
      paddingVertical: 13,
    },
    secondaryText: {
      color: c.accentText,
      fontSize: 14,
      fontWeight: '900',
    },
    buttonDisabled: {
      opacity: 0.65,
    },
  });
