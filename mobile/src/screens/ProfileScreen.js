import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getWorkouts, saveProfile } from '../services/authService';
import { buildWorkoutsCsv } from '../utils/exportCsv';
import ProfileAvatar from '../components/ProfileAvatar';
import { ThemedStatusBar, useStyles, useTheme } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';
import { PROFILE_OPTIONS, profileValueLabel } from '../data/profileOptions';
import { changedFields, createProfileForm, mergeExternalChanges } from '../utils/profileForm';
import { validateProfileInput } from '../utils/profileValidation';
import AccountSection from '../components/AccountSection';

const tabs = ['profile', 'settings'];
const themeOptions = ['system', 'light', 'dark'];

const languageOptions = [
  { value: 'hu', label: 'Magyar' },
  { value: 'en', label: 'English' },
];
const dataTabs = ['basics', 'fitness', 'cycle'];
export default function ProfileScreen({
  user,
  token,
  onUserUpdate,
  onRecommendationUpdate,
  onLogout,
}) {
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState('profile');
  const displayName = user?.name?.trim() || t('profile.defaultName');

  return (
    <SafeAreaView style={styles.safeArea}>
      <ThemedStatusBar />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerCard}>
          <ProfileAvatar
            user={user}
            token={token}
            onUserUpdate={onUserUpdate}
            styles={styles}
          />

          <View style={styles.headerInfo}>
            <Text style={styles.name}>{displayName}</Text>
            {!!user?.email && (
              <Text style={styles.identity} numberOfLines={1}>
                {user.email}
              </Text>
            )}
          </View>
        </View>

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
                {t(`profile.tabs.${tab}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'profile' && <ProfileTab user={user} />}
        {activeTab === 'settings' && (
          <SettingsTab
            user={user}
            token={token}
            onUserUpdate={onUserUpdate}
            onRecommendationUpdate={onRecommendationUpdate}
            onLogout={onLogout}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileTab({ user }) {
  const styles = useStyles(createStyles);
  const { t, locale } = useI18n();
  const profile = user?.profile || {};
  const createdAt = user?.createdAt ? new Date(user.createdAt) : null;
  const registrationDate = createdAt
    ? createdAt.toLocaleDateString(locale, { year: 'numeric', month: 'long' })
    : '-';
  const profileStats = [
    { key: 'weight', value: profile.weight ? `${profile.weight} ${t('common.units.kg')}` : '-' },
    { key: 'height', value: profile.height ? `${profile.height} ${t('common.units.cm')}` : '-' },
    { key: 'age', value: profile.age ? String(profile.age) : '-' },
    { key: 'goal', value: profileValueLabel(t, 'goal', profile.goal) || '-' },
    {
      key: 'trainingDays',
      value: profile.trainingDays
        ? t('profile.info.trainingDaysValue', { count: profile.trainingDays })
        : '-',
    },
    { key: 'equipment', value: profileValueLabel(t, 'equipment', profile.equipment) || '-' },
    { key: 'registered', value: registrationDate },
  ];

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('profile.info.title')}</Text>
        {profileStats.map(item => (
          <View key={item.key} style={styles.infoRow}>
            <Text style={styles.infoLabel}>{t(`profile.info.${item.key}`)}</Text>
            <Text style={styles.infoValue}>{item.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function SettingsTab({
  user,
  token,
  onUserUpdate,
  onRecommendationUpdate,
  onLogout,
}) {
  const { colors, preference, setPreference } = useTheme();
  const { t, language, setLanguage } = useI18n();
  const styles = useStyles(createStyles);
  const [form, setForm] = useState(() => createProfileForm(user));
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeDataTab, setActiveDataTab] = useState('basics');
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const handleExport = async () => {
    setExportError('');
    setIsExporting(true);

    try {
      const { workouts = [] } = await getWorkouts(token);
      if (workouts.length === 0) {
        setExportError(t('profile.settings.exportEmpty'));
        return;
      }

      await Share.share({
        title: t('profile.settings.exportTitle'),
        message: buildWorkoutsCsv(workouts),
      });
    } catch (shareError) {
      setExportError(shareError.message || t('profile.settings.exportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const baselineRef = useRef(form);
  const userIdRef = useRef(user?.id);
  useEffect(() => {
    const next = createProfileForm(user);
    const previous = baselineRef.current;
    const sameUser = userIdRef.current === user?.id;
    baselineRef.current = next;
    userIdRef.current = user?.id;
    setForm(current => (sameUser ? mergeExternalChanges(current, previous, next) : next));
  }, [user]);

  const updateForm = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
  };

  const handleSaveProfile = async () => {
    setMessage('');
    setError('');
    const changes = changedFields(form, baselineRef.current);
    if (Object.keys(changes).length === 0) {
      setMessage(t('profile.edit.noChanges'));
      return;
    }

    const problem = validateProfileInput(changes, {
      weight: t('profile.edit.weight'),
      height: t('profile.edit.height'),
      age: t('profile.edit.age'),
      trainingDays: t('profile.edit.trainingDays'),
      preferredDuration: t('profile.edit.duration'),
      sleepHours: t('profile.edit.sleep'),
      cycleLength: t('profile.edit.cycleLength'),
      periodLength: t('profile.edit.periodLength'),
      lastPeriodStart: t('profile.edit.periodStart'),
      lastPeriodEnd: t('profile.edit.periodEnd'),
    });
    if (problem) {
      setError(t(problem.key, problem.params));
      return;
    }
    setIsSaving(true);

    try {
      const result = await saveProfile(token, changes);
      const saved = createProfileForm(result.user);
      baselineRef.current = saved;
      setForm(saved);
      onUserUpdate?.(result.user);
      onRecommendationUpdate?.(result.recommendation);
      setMessage(t('profile.edit.saved'));
    } catch (saveError) {
      setError(saveError.message || t('profile.edit.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('profile.edit.title')}</Text>
        <View style={styles.dataTabRow}>
          {dataTabs.map(tab => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.dataTab,
                activeDataTab === tab && styles.dataTabActive,
              ]}
              onPress={() => setActiveDataTab(tab)}
              activeOpacity={0.85}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeDataTab === tab }}
            >
              <Text
                style={[
                  styles.dataTabText,
                  activeDataTab === tab && styles.dataTabTextActive,
                ]}
              >
                {t(`profile.edit.tabs.${tab}`)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeDataTab === 'basics' && (
          <View style={styles.editSection}>
            <Text style={styles.editSectionText}>
              {t('profile.edit.basicsHint')}
            </Text>
            <View style={styles.editGrid}>
              <EditField
                label={t('profile.edit.name')}
                value={form.name}
                onChangeText={value => updateForm('name', value)}
                keyboardType="default"
              />
              <EditField
                label={t('profile.edit.age')}
                value={form.age}
                onChangeText={value => updateForm('age', value)}
              />
              <EditField
                label={t('profile.edit.height')}
                value={form.height}
                onChangeText={value => updateForm('height', value)}
                suffix={t('common.units.cm')}
              />
              <EditField
                label={t('profile.edit.weight')}
                value={form.weight}
                onChangeText={value => updateForm('weight', value)}
                suffix={t('common.units.kg')}
              />
            </View>
          </View>
        )}

        {activeDataTab === 'fitness' && (
          <View style={styles.editSection}>
            <Text style={styles.editSectionText}>
              {t('profile.edit.fitnessHint')}
            </Text>
            <View style={styles.editGrid}>
              <EditField
                label={t('profile.edit.trainingDays')}
                value={form.trainingDays}
                onChangeText={value => updateForm('trainingDays', value)}
                suffix={t('profile.edit.timesSuffix')}
              />
              <EditField
                label={t('profile.edit.duration')}
                value={form.preferredDuration}
                onChangeText={value => updateForm('preferredDuration', value)}
                suffix={t('profile.edit.minutesSuffix')}
              />
              <EditField
                label={t('profile.edit.sleep')}
                value={form.sleepHours}
                onChangeText={value => updateForm('sleepHours', value)}
                suffix={t('profile.edit.hoursSuffix')}
              />
            </View>
            <ChoiceEditor
              label={t('profile.edit.goal')}
              group="goal"
              value={form.goal}
              onChange={value => updateForm('goal', value)}
            />
            <ChoiceEditor
              label={t('profile.edit.experience')}
              group="experience"
              value={form.experience}
              onChange={value => updateForm('experience', value)}
            />
            <ChoiceEditor
              label={t('profile.edit.equipment')}
              group="equipment"
              value={form.equipment}
              onChange={value => updateForm('equipment', value)}
            />
            <Text style={styles.editLabel}>{t('profile.edit.soreness')}</Text>
            <TextInput
              value={form.soreness}
              onChangeText={value => updateForm('soreness', value)}
              placeholder={t('profile.edit.sorenessPlaceholder')}
              placeholderTextColor={colors.placeholder}
              accessibilityLabel={t('profile.edit.soreness')}
              style={styles.editInput}
            />
            <TextInput
              value={form.limitations}
              onChangeText={value => updateForm('limitations', value)}
              placeholder={t('profile.edit.limitationsPlaceholder')}
              placeholderTextColor={colors.placeholder}
              accessibilityLabel={t('profile.edit.limitationsPlaceholder')}
              style={[styles.editInput, styles.editNoteInput]}
              multiline
            />
          </View>
        )}

        {activeDataTab === 'cycle' && (
          <View style={styles.editSection}>
            <Text style={styles.editSectionText}>
              {t('profile.edit.cycleHint')}
            </Text>
            <View style={styles.editGrid}>
              <EditField
                label={t('profile.edit.periodStart')}
                value={form.lastPeriodStart}
                onChangeText={value => updateForm('lastPeriodStart', value)}
                placeholder={t('profile.edit.datePlaceholder')}
                isDate
              />
              <EditField
                label={t('profile.edit.cycleLength')}
                value={form.cycleLength}
                onChangeText={value => updateForm('cycleLength', value)}
                suffix={t('profile.edit.daysSuffix')}
              />
            </View>
            <Text style={styles.optionalTitle}>{t('profile.edit.optionalTitle')}</Text>
            <View style={styles.editGrid}>
              <EditField
                label={t('profile.edit.periodEnd')}
                value={form.lastPeriodEnd}
                onChangeText={value => updateForm('lastPeriodEnd', value)}
                placeholder={t('profile.edit.datePlaceholder')}
                isDate
              />
              <EditField
                label={t('profile.edit.periodLength')}
                value={form.periodLength}
                onChangeText={value => updateForm('periodLength', value)}
                suffix={t('profile.edit.daysSuffix')}
              />
            </View>
          </View>
        )}

        {!!message && <Text style={styles.successText}>{message}</Text>}
        {!!error && <Text style={styles.errorText}>{error}</Text>}

        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={handleSaveProfile}
          disabled={isSaving}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          {isSaving ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <Text style={styles.saveButtonText}>{t('profile.edit.save')}</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.themeBlock}>
          <Text style={styles.settingLabel}>{t('profile.settings.appearance')}</Text>
          <View style={styles.themeSegment}>
            {themeOptions.map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.themeOption,
                  preference === option && styles.tabActive,
                ]}
                onPress={() => setPreference(option)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityState={{ selected: preference === option }}
              >
                <Text
                  style={[
                    styles.tabText,
                    preference === option && styles.tabTextActive,
                  ]}
                >
                  {t(`profile.settings.theme.${option}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={styles.themeBlock}>
          <Text style={styles.settingLabel}>{t('common.language')}</Text>
          <View style={styles.themeSegment}>
            {languageOptions.map(option => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.themeOption,
                  language === option.value && styles.tabActive,
                ]}
                onPress={() => setLanguage(option.value)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={option.label}
                accessibilityState={{ selected: language === option.value }}
              >
                <Text
                  style={[
                    styles.tabText,
                    language === option.value && styles.tabTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <SettingRow
          label={t('profile.settings.units')}
          value={t('profile.settings.unitsValue')}
          muted
        />
        <TouchableOpacity
          onPress={handleExport}
          disabled={isExporting}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <SettingRow
            label={t('profile.settings.export')}
            value={isExporting ? t('profile.settings.exporting') : t('profile.settings.exportAction')}
          />
        </TouchableOpacity>
        {!!exportError && <Text style={styles.errorText}>{exportError}</Text>}
      </View>

      <AccountSection user={user} token={token} onUserUpdate={onUserUpdate} onLogout={onLogout} />

      <View style={styles.card}>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={onLogout}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.logoutText}>{t('profile.settings.logout')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function EditField({
  label,
  value,
  onChangeText,
  suffix,
  placeholder = '—',
  keyboardType,
  isDate = false,
}) {
  const { colors } = useTheme();
  const styles = useStyles(createStyles);
  return (
    <View style={styles.editField}>
      <Text style={styles.editLabel}>{label}</Text>
      <View style={styles.editInputWrap}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType={
            keyboardType || (isDate ? 'default' : 'numeric')
          }
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          style={styles.editInlineInput}
        />
        {!!suffix && <Text style={styles.editSuffix}>{suffix}</Text>}
      </View>
    </View>
  );
}

function ChoiceEditor({ label, group, value, onChange }) {
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  return (
    <View style={styles.choiceEditor}>
      <Text style={styles.editLabel}>{label}</Text>
      <View style={styles.choiceRow}>
        {PROFILE_OPTIONS[group].map(option => (
          <TouchableOpacity
            key={option}
            style={[styles.choiceChip, value === option && styles.choiceChipActive]}
            onPress={() => onChange(option)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityState={{ selected: value === option }}
          >
            <Text
              style={[
                styles.choiceChipText,
                value === option && styles.choiceChipTextActive,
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

function SettingRow({ label, value, muted = false }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Text style={[styles.settingValue, muted && styles.settingValueMuted]}>
        {value}
      </Text>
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
  headerCard: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: c.accentSoft,
    borderWidth: 2,
    borderColor: c.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: {
    color: c.accentText,
    fontSize: 34,
    fontWeight: '900',
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.accent,
    borderWidth: 2,
    borderColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBadgeText: {
    color: c.onAccent,
    fontSize: 12,
    fontWeight: '900',
  },
  avatarError: {
    color: c.danger,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 6,
    maxWidth: 110,
  },
  headerInfo: {
    flex: 1,
  },
  name: {
    color: c.text,
    fontSize: 28,
    fontWeight: '900',
  },
  identity: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 3,
    marginBottom: 10,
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
    fontSize: 12,
    fontWeight: '900',
  },
  tabTextActive: {
    color: c.accentText,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
  },
  sectionTitle: {
    color: c.text,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 12,
  },
  infoRow: {
    minHeight: 44,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  infoLabel: {
    color: c.textMuted,
    fontSize: 13,
    fontWeight: '800',
  },
  infoValue: {
    color: c.text,
    fontSize: 14,
    fontWeight: '900',
  },
  stack: {
    gap: 12,
  },
  themeBlock: {
    paddingBottom: 12,
  },
  themeSegment: {
    flexDirection: 'row',
    backgroundColor: c.surfaceAlt,
    borderRadius: 14,
    padding: 4,
    marginTop: 8,
  },
  themeOption: {
    flex: 1,
    minHeight: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingRow: {
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  settingLabel: {
    color: c.text,
    fontSize: 14,
    fontWeight: '900',
  },
  settingValue: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '900',
  },
  settingValueMuted: {
    color: c.textMuted,
    fontWeight: '700',
  },
  dataTabRow: {
    flexDirection: 'row',
    backgroundColor: c.surfaceAlt,
    borderRadius: 15,
    padding: 4,
    marginTop: 12,
    marginBottom: 14,
  },
  dataTab: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dataTabActive: {
    backgroundColor: c.accent,
  },
  dataTabText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '900',
  },
  dataTabTextActive: {
    color: c.onAccent,
  },
  editSection: {
    marginTop: 2,
  },
  editSectionText: {
    color: c.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
    marginBottom: 14,
  },
  optionalTitle: {
    color: c.text,
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 10,
  },
  editGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  editField: {
    width: '48%',
  },
  editLabel: {
    color: c.textMuted,
    fontSize: 12,
    fontWeight: '900',
    marginBottom: 7,
  },
  editInputWrap: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  editInlineInput: {
    flex: 1,
    color: c.text,
    fontSize: 15,
    fontWeight: '900',
    paddingVertical: 0,
  },
  editSuffix: {
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '900',
  },
  choiceEditor: {
    marginBottom: 14,
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceChip: {
    minHeight: 36,
    borderRadius: 13,
    backgroundColor: c.surfaceAlt,
    justifyContent: 'center',
    paddingHorizontal: 11,
  },
  choiceChipActive: {
    backgroundColor: c.accentSoft,
    borderWidth: 1,
    borderColor: c.accent,
  },
  choiceChipText: {
    color: c.textSecondary,
    fontSize: 12,
    fontWeight: '900',
  },
  choiceChipTextActive: {
    color: c.accentText,
  },
  editInput: {
    minHeight: 46,
    backgroundColor: c.surfaceAlt,
    borderRadius: 14,
    color: c.text,
    fontSize: 14,
    fontWeight: '800',
    paddingHorizontal: 13,
    marginBottom: 12,
  },
  editNoteInput: {
    minHeight: 82,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  successText: {
    color: c.accentText,
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 10,
    textAlign: 'center',
  },
  errorText: {
    color: c.danger,
    fontSize: 13,
    fontWeight: '900',
    lineHeight: 18,
    marginBottom: 10,
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: c.accent,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    color: c.onAccent,
    fontSize: 15,
    fontWeight: '900',
  },
  logoutButton: {
    backgroundColor: c.accent,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  logoutText: {
    color: c.onAccent,
    fontSize: 15,
    fontWeight: '900',
  },
});
