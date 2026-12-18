import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { changePassword, deleteAccount } from '../services/authService';
import { useI18n } from '../i18n/I18nContext';
import { useStyles, useTheme } from '../theme/ThemeContext';
import AiConsentCard from './AiConsentCard';
import { MIN_PASSWORD_LENGTH, currentPasswordField, newPasswordField } from '../utils/credentialFields';

export default function AccountSection({ user, token, onUserUpdate, onLogout }) {
  const { t } = useI18n();
  const styles = useStyles(createStyles);

  return (
    <View>
      <AiConsentCard user={user} token={token} onUserUpdate={onUserUpdate} compact />
      <View style={styles.card}>
        <Text style={styles.sectionTitle} accessibilityRole="header">{t('profile.account.title')}</Text>
        <PasswordChange token={token} />
        <View style={styles.divider} />
        <DeleteAccount token={token} onDeleted={onLogout} />
      </View>
    </View>
  );
}

function Field({ label, value, onChangeText, inputProps }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={label}
        placeholderTextColor={colors.placeholder}
        style={styles.input}
      />
    </View>
  );
}

function PasswordChange({ token }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSave = async () => {
    setError('');
    setMessage('');
    if (!current) return setError(t('profile.account.currentRequired'));
    if (next.length < MIN_PASSWORD_LENGTH) {
      return setError(t('auth.passwordTooShort', { count: MIN_PASSWORD_LENGTH }));
    }
    if (next !== confirm) return setError(t('profile.account.mismatch'));

    setIsSaving(true);
    try {
      await changePassword(token, { currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      setConfirm('');
      setMessage(t('profile.account.passwordChanged'));
    } catch (err) {
      setError(err.message || t('profile.account.failed'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View>
      <Text style={styles.subTitle}>{t('profile.account.changePassword')}</Text>
      <Field label={t('profile.account.currentPassword')} value={current} onChangeText={setCurrent} inputProps={currentPasswordField} />
      <Field label={t('profile.account.newPassword')} value={next} onChangeText={setNext} inputProps={newPasswordField} />
      <Field label={t('profile.account.newPasswordConfirm')} value={confirm} onChangeText={setConfirm} inputProps={newPasswordField} />
      {!!message && <Text style={styles.success}>{message}</Text>}
      {!!error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity
        style={[styles.button, styles.primaryButton, isSaving && styles.disabled]}
        onPress={handleSave}
        disabled={isSaving}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityState={{ busy: isSaving, disabled: isSaving }}
      >
        {isSaving ? (
          <ActivityIndicator color={colors.onAccent} />
        ) : (
          <Text style={styles.primaryText}>{t('profile.account.savePassword')}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

function DeleteAccount({ token, onDeleted }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [password, setPassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const runDelete = async () => {
    setIsDeleting(true);
    setError('');
    try {
      await deleteAccount(token, password);
      onDeleted?.();
    } catch (err) {
      setError(err.message || t('profile.account.failed'));
      setIsDeleting(false);
    }
  };

  const handlePress = () => {
    setError('');
    if (!password) return setError(t('profile.account.currentRequired'));
    Alert.alert(t('profile.account.deleteConfirmTitle'), t('profile.account.deleteConfirmText'), [
      { text: t('profile.account.cancel'), style: 'cancel' },
      { text: t('profile.account.deleteConfirm'), style: 'destructive', onPress: runDelete },
    ]);
  };

  return (
    <View>
      <Text style={styles.subTitle}>{t('profile.account.deleteTitle')}</Text>
      <Text style={styles.text}>{t('profile.account.deleteText')}</Text>
      <Field label={t('profile.account.deletePassword')} value={password} onChangeText={setPassword} inputProps={currentPasswordField} />
      {!!error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity
        style={[styles.button, styles.dangerButton, isDeleting && styles.disabled]}
        onPress={handlePress}
        disabled={isDeleting}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityState={{ busy: isDeleting, disabled: isDeleting }}
      >
        {isDeleting ? (
          <ActivityIndicator color={colors.danger} />
        ) : (
          <Text style={styles.dangerText}>{t('profile.account.delete')}</Text>
        )}
      </TouchableOpacity>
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
    sectionTitle: {
      color: c.text,
      fontSize: 18,
      fontWeight: '900',
      marginBottom: 10,
    },
    subTitle: {
      color: c.text,
      fontSize: 15,
      fontWeight: '900',
      marginBottom: 8,
    },
    text: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '600',
      marginBottom: 8,
    },
    field: {
      marginBottom: 10,
    },
    label: {
      color: c.textLabel,
      fontSize: 13,
      fontWeight: '800',
      marginBottom: 4,
    },
    input: {
      backgroundColor: c.surfaceAlt,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      color: c.text,
      fontSize: 15,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    divider: {
      height: 1,
      backgroundColor: c.border,
      marginVertical: 16,
    },
    button: {
      borderRadius: 14,
      paddingVertical: 13,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 4,
    },
    primaryButton: {
      backgroundColor: c.accent,
    },
    dangerButton: {
      backgroundColor: c.dangerSurface,
      borderWidth: 1,
      borderColor: c.danger,
    },
    disabled: {
      opacity: 0.6,
    },
    primaryText: {
      color: c.onAccent,
      fontSize: 15,
      fontWeight: '900',
    },
    dangerText: {
      color: c.dangerText,
      fontSize: 15,
      fontWeight: '900',
    },
    success: {
      color: c.success,
      fontSize: 13,
      fontWeight: '800',
      marginBottom: 8,
    },
    error: {
      color: c.danger,
      fontSize: 13,
      fontWeight: '800',
      marginBottom: 8,
    },
  });
