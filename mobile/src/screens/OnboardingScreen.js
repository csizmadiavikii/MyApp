import React, { useState } from 'react';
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
import { saveProfile } from '../services/authService';
import { ThemedStatusBar, useStyles, useTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import { validateProfileInput } from '../utils/profileValidation';
import { PROFILE_OPTIONS, profileValueLabel } from '../data/profileOptions';

const onboardingSteps = ['basics', 'fitness', 'cycle'];

export default function OnboardingScreen({ session, onCompleted }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const styles = useStyles(createStyles);

  const [profile, setProfile] = useState({
    weight: '',
    height: '',
    age: '',
    goal: '',
    trainingDays: '',
    experience: '',
    equipment: '',
    lastPeriodStart: '',
    cycleLength: '',
  });
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const isLastStep = step === onboardingSteps.length - 1;

  const updateField = (field, value) => {
    setProfile(current => ({ ...current, [field]: value }));
  };

  const STEP_FIELDS = [['age', 'height', 'weight'], ['trainingDays'], ['lastPeriodStart', 'cycleLength']];
  const FIELD_LABELS = {
    age: t('onboarding.age'),
    height: t('onboarding.height'),
    weight: t('onboarding.weight'),
    trainingDays: t('onboarding.trainingDays'),
    lastPeriodStart: t('onboarding.lastPeriodStart'),
    cycleLength: t('onboarding.cycleLength'),
  };
  const checkFields = fields => {
    const values = Object.fromEntries(fields.map(field => [field, profile[field]]));
    const problem = validateProfileInput(values, FIELD_LABELS);
    setError(problem ? t(problem.key, problem.params) : '');
    return !problem;
  };

  const handleNext = () => {
    if (checkFields(STEP_FIELDS[step])) setStep(current => current + 1);
  };

  const handleSave = async () => {
    setError('');
    if (!checkFields(STEP_FIELDS.flat())) return;
    setIsSaving(true);

    try {
      const result = await saveProfile(session.token, profile);
      onCompleted?.({
        user: result.user,
        token: session.token,
        recommendation: result.recommendation,
      });
    } catch (saveError) {
      setError(saveError.message || t('onboarding.saveFailed'));
    } finally {
      setIsSaving(false);
    }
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
          <Text style={styles.eyebrow}>{t('onboarding.eyebrow')}</Text>
          <Text style={styles.title}>{t('onboarding.title')}</Text>
          <Text style={styles.subtitle}>{t('onboarding.subtitle')}</Text>

          <View style={styles.stepRow}>
            {onboardingSteps.map((item, index) => (
              <View
                key={item}
                style={[styles.stepPill, step === index && styles.stepPillActive]}
              >
                <Text
                  style={[
                    styles.stepPillText,
                    step === index && styles.stepPillTextActive,
                  ]}
                >
                  {t(`onboarding.steps.${item}`)}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            {step === 0 && (
              <>
                <Text style={styles.stepTitle}>{t('onboarding.steps.basics')}</Text>
                <Text style={styles.stepText}>{t('onboarding.basicsText')}</Text>
                <View style={styles.inputRow}>
                  <Field
                    label={t('onboarding.age')}
                    value={profile.age}
                    onChangeText={value => updateField('age', value)}
                  />
                  <Field
                    label={t('onboarding.height')}
                    value={profile.height}
                    onChangeText={value => updateField('height', value)}
                    suffix={t('common.units.cm')}
                  />
                  <Field
                    label={t('onboarding.weight')}
                    value={profile.weight}
                    onChangeText={value => updateField('weight', value)}
                    suffix={t('common.units.kg')}
                  />
                </View>
              </>
            )}

            {step === 1 && (
              <>
                <Text style={styles.stepTitle}>{t('onboarding.steps.fitness')}</Text>
                <Text style={styles.stepText}>{t('onboarding.fitnessText')}</Text>
                <ChoiceGroup
                  label={t('onboarding.goal')}
                  group="goal"
                  value={profile.goal}
                  onChange={value => updateField('goal', value)}
                />
                <ChoiceGroup
                  label={t('onboarding.experience')}
                  group="experience"
                  value={profile.experience}
                  onChange={value => updateField('experience', value)}
                />
                <ChoiceGroup
                  label={t('onboarding.equipment')}
                  group="equipment"
                  value={profile.equipment}
                  onChange={value => updateField('equipment', value)}
                />
                <Field
                  label={t('onboarding.trainingDays')}
                  value={profile.trainingDays}
                  onChangeText={value => updateField('trainingDays', value)}
                />
              </>
            )}

            {step === 2 && (
              <>
                <Text style={styles.stepTitle}>{t('onboarding.steps.cycle')}</Text>
                <Text style={styles.stepText}>{t('onboarding.cycleText')}</Text>
                <Field
                  label={t('onboarding.lastPeriodStart')}
                  value={profile.lastPeriodStart}
                  onChangeText={value => updateField('lastPeriodStart', value)}
                  placeholder={t('onboarding.datePlaceholder')}
                  isDate
                />
                <Field
                  label={t('onboarding.cycleLength')}
                  value={profile.cycleLength}
                  onChangeText={value => updateField('cycleLength', value)}
                  suffix={t('onboarding.daysSuffix')}
                />
              </>
            )}
          </View>

          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <View style={styles.actionRow}>
            {step > 0 && (
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => setStep(current => current - 1)}
                activeOpacity={0.85}
                accessibilityRole="button"
              >
                <Text style={styles.backButtonText}>{t('onboarding.back')}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.saveButton,
                step > 0 && styles.saveButtonFlex,
                isSaving && styles.saveButtonDisabled,
              ]}
              onPress={isLastStep ? handleSave : handleNext}
              disabled={isSaving}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              {isSaving ? (
                <ActivityIndicator color={colors.onAccent} />
              ) : (
                <Text style={styles.saveButtonText}>
                  {isLastStep ? t('onboarding.finish') : t('onboarding.next')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, value, onChangeText, suffix, placeholder = '—', isDate = false }) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.fieldInputWrap}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType={isDate ? 'default' : 'numeric'}
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          style={styles.fieldInput}
        />
        {!!suffix && <Text style={styles.suffix}>{suffix}</Text>}
      </View>
    </View>
  );
}

function ChoiceGroup({ label, group, value, onChange }) {
  const { t } = useI18n();
  const styles = useStyles(createStyles);
  return (
    <View style={styles.choiceGroup}>
      <Text style={styles.groupLabel}>{label}</Text>
      <View style={styles.chipRow}>
        {PROFILE_OPTIONS[group].map(option => (
          <TouchableOpacity
            key={option}
            style={[styles.chip, value === option && styles.chipActive]}
            onPress={() => onChange(option)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ selected: value === option }}
          >
            <Text
              style={[
                styles.chipText,
                value === option && styles.chipTextActive,
              ]}
            >
              {profileValueLabel(t, group, option)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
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
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 34,
  },
  eyebrow: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  title: {
    color: c.text,
    fontSize: 30,
    fontWeight: '900',
  },
  subtitle: {
    color: c.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 18,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  stepPill: {
    flex: 1,
    minHeight: 38,
    borderRadius: 13,
    backgroundColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPillActive: {
    backgroundColor: c.accent,
  },
  stepPillText: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '900',
  },
  stepPillTextActive: {
    color: c.onAccent,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
  },
  stepTitle: {
    color: c.text,
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
  },
  stepText: {
    color: c.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
    marginBottom: 14,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  field: {
    flex: 1,
  },
  label: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 7,
  },
  fieldInputWrap: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    borderRadius: 15,
    paddingHorizontal: 12,
  },
  fieldInput: {
    flex: 1,
    color: c.text,
    fontSize: 16,
    fontWeight: '900',
    paddingVertical: 0,
  },
  suffix: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '900',
  },
  choiceGroup: {
    marginBottom: 14,
  },
  groupLabel: {
    color: c.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 9,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 38,
    borderRadius: 13,
    backgroundColor: c.surfaceAlt,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  chipActive: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
  },
  chipText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '900',
  },
  chipTextActive: {
    color: c.accentText,
  },
  errorText: {
    color: c.danger,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: 12,
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  backButton: {
    flex: 1,
    borderRadius: 18,
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: c.surface,
  },
  backButtonText: {
    color: c.textSecondary,
    fontSize: 16,
    fontWeight: '900',
  },
  saveButton: {
    flex: 1,
    backgroundColor: c.accent,
    borderRadius: 18,
    alignItems: 'center',
    paddingVertical: 16,
  },
  saveButtonFlex: {
    flex: 1.5,
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    color: c.onAccent,
    fontSize: 16,
    fontWeight: '900',
  },
});
