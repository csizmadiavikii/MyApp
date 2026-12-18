import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { setAiConsent } from '../services/authService';
import { useI18n } from '../i18n/I18nContext';
import { useStyles, useTheme } from '../theme/ThemeContext';

export default function AiConsentCard({ user, token, onUserUpdate, onDismiss, compact = false }) {
  const { t, tList } = useI18n();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const accepted = Boolean(user?.aiConsent);

  const save = async next => {
    setIsSaving(true);
    setError('');
    try {
      const result = await setAiConsent(token, next);
      if (result?.user) onUserUpdate?.(result.user);
    } catch (err) {
      setError(err.message || t('coach.consent.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.card} accessibilityRole="summary">
      <Text style={styles.label}>{t('coach.consent.label')}</Text>
      <Text style={styles.title}>
        {accepted ? t('coach.consent.titleOn') : t('coach.consent.titleOff')}
      </Text>
      {!compact && (
        <>
          <Text style={styles.text}>{t('coach.consent.intro')}</Text>
          <Text style={styles.subTitle}>{t('coach.consent.sentTitle')}</Text>
          {tList('coach.consent.sent').map(item => (
            <Text key={item} style={styles.bullet}>• {item}</Text>
          ))}
          <Text style={styles.subTitle}>{t('coach.consent.notSentTitle')}</Text>
          <Text style={styles.text}>{t('coach.consent.notSent')}</Text>
        </>
      )}
      <Text style={styles.text}>
        {accepted ? t('coach.consent.withdrawHint') : t('coach.consent.declineHint')}
      </Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.button, accepted ? styles.secondaryButton : styles.primaryButton]}
          onPress={() => save(!accepted)}
          disabled={isSaving}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityState={{ busy: isSaving, disabled: isSaving }}
        >
          {isSaving ? (
            <ActivityIndicator color={accepted ? colors.accent : colors.onAccent} />
          ) : (
            <Text style={accepted ? styles.secondaryText : styles.primaryText}>
              {accepted ? t('coach.consent.withdraw') : t('coach.consent.accept')}
            </Text>
          )}
        </TouchableOpacity>
        {!accepted && onDismiss && (
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={onDismiss}
            disabled={isSaving}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryText}>{t('coach.consent.notNow')}</Text>
          </TouchableOpacity>
        )}
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const createStyles = c =>
  StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      padding: 16,
      marginBottom: 14,
    },
    label: {
      color: c.accent,
      fontSize: 12,
      fontWeight: '900',
      textTransform: 'uppercase',
      marginBottom: 6,
    },
    title: {
      color: c.text,
      fontSize: 17,
      fontWeight: '900',
      marginBottom: 8,
    },
    subTitle: {
      color: c.text,
      fontSize: 14,
      fontWeight: '900',
      marginTop: 8,
      marginBottom: 4,
    },
    text: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '600',
      marginBottom: 6,
    },
    bullet: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '600',
    },
    row: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 8,
    },
    button: {
      flex: 1,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryButton: {
      backgroundColor: c.accent,
    },
    secondaryButton: {
      borderWidth: 1,
      borderColor: c.accent,
    },
    primaryText: {
      color: c.onAccent,
      fontSize: 15,
      fontWeight: '900',
    },
    secondaryText: {
      color: c.accent,
      fontSize: 15,
      fontWeight: '900',
    },
    error: {
      color: c.danger,
      fontSize: 13,
      fontWeight: '700',
      marginTop: 8,
    },
  });
