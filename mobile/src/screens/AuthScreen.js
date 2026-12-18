import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  login,
  register,
  requestPasswordReset,
  resetPassword,
} from '../services/authService';
import { ThemedStatusBar, useStyles, useTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import {
  MIN_PASSWORD_LENGTH,
  currentPasswordField,
  emailField,
  nameField,
  newPasswordField,
} from '../utils/credentialFields';

const tabs = ['login', 'register'];

export default function AuthScreen({ onAuthSuccess }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [activeTab, setActiveTab] = useState('login');
  const [showReset, setShowReset] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isRegister = activeTab === 'register';

  const submitLabel = isRegister ? t('auth.createAccount') : t('auth.login');

  useEffect(() => {
    setName('');
    setEmail('');
    setPassword('');
    setPasswordConfirm('');
    setError('');
    setNotice('');
  }, [activeTab]);

  const handleSubmit = async () => {
    setError('');
    setNotice('');

    if (isRegister && password.length < MIN_PASSWORD_LENGTH) {
      setError(t('auth.passwordTooShort', { count: MIN_PASSWORD_LENGTH }));
      return;
    }

    if (isRegister && password !== passwordConfirm) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setIsLoading(true);

    try {
      const result = isRegister
        ? await register({ name, email, password })
        : await login({ email, password });

      onAuthSuccess?.({
        user: result.user,
        token: result.token,
        recommendation: result.recommendation || null,
      });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetDone = (resetEmail, message) => {
    setShowReset(false);
    setEmail(resetEmail);
    setPassword('');
    setError('');
    setNotice(message);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedStatusBar />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logo}>
            <LogoMark />
          </View>

          <Text style={styles.title}>{t('auth.title')}</Text>
          <Text style={styles.subtitle}>{t('auth.subtitle')}</Text>

          {showReset ? (
            <PasswordResetForm
              initialEmail={email}
              onDone={handleResetDone}
              onCancel={() => setShowReset(false)}
            />
          ) : (
            <>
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
                      {t(`auth.tabs.${tab}`)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.card}>
                {isRegister && (
                  <LabeledInput
                    key={`name-${activeTab}`}
                    label={t('auth.name')}
                    value={name}
                    onChangeText={setName}
                    {...nameField}
                  />
                )}

                <LabeledInput
                  key={`email-${activeTab}`}
                  label={t('auth.email')}
                  value={email}
                  onChangeText={setEmail}
                  {...emailField}
                />

                <LabeledInput
                  key={`password-${activeTab}`}
                  label={t('auth.password')}
                  value={password}
                  onChangeText={setPassword}
                  {...(isRegister ? newPasswordField : currentPasswordField)}
                />

                {isRegister ? (
                  <LabeledInput
                    key={`password-confirm-${activeTab}`}
                    label={t('auth.passwordConfirm')}
                    value={passwordConfirm}
                    onChangeText={setPasswordConfirm}
                    {...newPasswordField}
                  />
                ) : (
                  <TouchableOpacity
                    style={styles.forgotLink}
                    onPress={() => setShowReset(true)}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                  >
                    <Text style={styles.forgotLinkText}>{t('auth.forgotPassword')}</Text>
                  </TouchableOpacity>
                )}

                {!!notice && <Text style={styles.noticeText}>{notice}</Text>}

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    isLoading && styles.primaryButtonDisabled,
                  ]}
                  onPress={handleSubmit}
                  disabled={isLoading}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ busy: isLoading, disabled: isLoading }}
                >
                  {isLoading ? (
                    <ActivityIndicator color={colors.onAccent} />
                  ) : (
                    <Text style={styles.primaryButtonText}>{submitLabel}</Text>
                  )}
                </TouchableOpacity>

                {!!error && <Text style={styles.errorText}>{error}</Text>}

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() =>
                    setActiveTab(isRegister ? 'login' : 'register')
                  }
                  activeOpacity={0.85}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryButtonText}>
                    {isRegister ? t('auth.haveAccount') : t('auth.noAccount')}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function LabeledInput({ label, ...inputProps }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const nativeID = `label-${label}`;

  return (
    <View>
      <Text style={styles.label} nativeID={nativeID}>
        {label}
      </Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        accessibilityLabelledBy={nativeID}
        placeholderTextColor={colors.placeholder}
        style={styles.input}
      />
    </View>
  );
}

function PasswordResetForm({ initialEmail, onDone, onCancel }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState(initialEmail || '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleRequest = async () => {
    setError('');
    setNotice('');
    setIsLoading(true);

    try {
      const result = await requestPasswordReset(email.trim());
      setNotice(result.message);
      setStep('confirm');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async () => {
    setError('');

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t('auth.passwordTooShort', { count: MIN_PASSWORD_LENGTH }));
      return;
    }

    if (password !== passwordConfirm) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setIsLoading(true);

    try {
      const result = await resetPassword({ email: email.trim(), code: code.trim(), password });
      onDone(email.trim(), result.message);
    } catch (confirmError) {
      setError(confirmError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const isRequestStep = step === 'request';

  return (
    <View style={styles.card}>
      <Text style={styles.resetTitle}>{t('auth.reset.title')}</Text>
      <Text style={styles.resetText}>
        {isRequestStep
          ? t('auth.reset.requestText')
          : t('auth.reset.confirmText')}
      </Text>

      {isRequestStep ? (
        <LabeledInput
          label={t('auth.email')}
          value={email}
          onChangeText={setEmail}
          {...emailField}
        />
      ) : (
        <>
          {!!notice && <Text style={styles.noticeText}>{notice}</Text>}
          <LabeledInput
            label={t('auth.reset.code')}
            value={code}
            onChangeText={setCode}
            placeholder={t('auth.reset.codePlaceholder')}
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
          />
          <LabeledInput
            label={t('auth.reset.newPassword')}
            value={password}
            onChangeText={setPassword}
            {...newPasswordField}
          />
          <LabeledInput
            label={t('auth.reset.newPasswordConfirm')}
            value={passwordConfirm}
            onChangeText={setPasswordConfirm}
            {...newPasswordField}
          />
        </>
      )}

      <TouchableOpacity
        style={[styles.primaryButton, isLoading && styles.primaryButtonDisabled]}
        onPress={isRequestStep ? handleRequest : handleConfirm}
        disabled={isLoading}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityState={{ busy: isLoading, disabled: isLoading }}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.onAccent} />
        ) : (
          <Text style={styles.primaryButtonText}>
            {isRequestStep ? t('auth.reset.sendCode') : t('auth.reset.changePassword')}
          </Text>
        )}
      </TouchableOpacity>

      {!!error && <Text style={styles.errorText}>{error}</Text>}

      {!isRequestStep && (
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => {
            setStep('request');
            setCode('');
            setError('');
            setNotice('');
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryButtonText}>{t('auth.reset.newCode')}</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={onCancel}
        activeOpacity={0.85}
        accessibilityRole="button"
      >
        <Text style={styles.secondaryButtonText}>{t('auth.reset.backToLogin')}</Text>
      </TouchableOpacity>
    </View>
  );
}

function LogoMark() {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.logoMark}>
      <View style={styles.logoPlate} />
      <View style={styles.logoBar} />
      <View style={styles.logoPlate} />
    </View>
  );
}

const createStyles = c =>
  StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: c.background,
  },
  keyboard: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: c.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  logo: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: c.accent,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 18,
  },
  logoMark: {
    width: 42,
    height: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-18deg' }],
  },
  logoPlate: {
    width: 10,
    height: 22,
    borderRadius: 4,
    backgroundColor: c.onAccent,
  },
  logoBar: {
    width: 24,
    height: 6,
    borderRadius: 3,
    backgroundColor: c.onAccent,
  },
  title: {
    color: c.text,
    fontSize: 34,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: c.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 22,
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
    minHeight: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: c.accent,
  },
  tabText: {
    color: c.textSecondary,
    fontSize: 13,
    fontWeight: '900',
  },
  tabTextActive: {
    color: c.onAccent,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
  },
  label: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 7,
    marginLeft: 3,
  },
  input: {
    minHeight: 48,
    backgroundColor: c.surfaceAlt,
    borderRadius: 15,
    color: c.text,
    fontSize: 15,
    fontWeight: '700',
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: c.accent,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 15,
    marginTop: 4,
  },
  primaryButtonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: c.onAccent,
    fontSize: 16,
    fontWeight: '900',
  },
  errorText: {
    color: c.danger,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: 12,
    textAlign: 'center',
  },
  secondaryButton: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
    marginTop: -4,
    marginBottom: 10,
  },
  forgotLinkText: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '800',
  },
  noticeText: {
    color: c.success,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
    marginBottom: 12,
  },
  resetTitle: {
    color: c.text,
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 6,
  },
  resetText: {
    color: c.textSecondary,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 14,
  },
  secondaryButtonText: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '900',
  },
});
