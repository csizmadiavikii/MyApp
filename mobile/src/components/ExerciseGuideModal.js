import React from 'react';
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getExercise } from '../data/exerciseCatalog';
import { getExerciseGuide } from '../data/exerciseGuides';
import { exerciseName } from '../i18n/catalogText';
import { useI18n } from '../i18n/I18nContext';
import { useStyles } from '../theme/ThemeContext';

export default function ExerciseGuideModal({ exerciseId, onClose }) {
  const styles = useStyles(createStyles);
  const { t, tList } = useI18n();
  const exercise = exerciseId ? getExercise(exerciseId) : null;
  const guide = exerciseId ? getExerciseGuide(exerciseId) : null;
  const textKey = `exerciseGuide.exercises.${exerciseId}`;
  const steps = tList(`${textKey}.steps`);
  const mistakes = tList(`${textKey}.mistakes`);
  const safety = tList(`${textKey}.safety`);
  const easier = tList(`${textKey}.easier`);
  const hasText = steps.length > 0;
  const name = exercise ? exerciseName(exercise.name) : '';
  const photoPhase = guide?.photoPhase ? t(`exerciseGuide.phases.${guide.photoPhase}`) : '';

  return (
    <Modal visible={Boolean(exercise)} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.eyebrow}>{t('exerciseGuide.eyebrow')}</Text>
              <Text style={styles.title} accessibilityRole="header">{name}</Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('exerciseGuide.close')}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          {exercise && (
            <ScrollView showsVerticalScrollIndicator={false}>
              {exercise.image && !!photoPhase && (
                <Image
                  source={exercise.image}
                  style={styles.photo}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                  accessibilityLabel={t('exerciseGuide.photoA11y', { exercise: name, phase: photoPhase })}
                />
              )}

              <Text style={styles.label}>{t('exerciseGuide.muscles')}</Text>
              <Text style={styles.body}>{t(`catalog.library.${exercise.id}.muscles`)}</Text>

              {guide && (
                <>
                  <Text style={styles.label}>{t('exerciseGuide.equipment')}</Text>
                  <View style={styles.chipRow}>
                    {guide.equipment.map(item => (
                      <View key={item} style={styles.chip}>
                        <Text style={styles.chipText}>{t(`exerciseGuide.equipmentItems.${item}`)}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {!(guide && hasText) && (
                <Text style={styles.missingGuide}>{t('exerciseGuide.noGuide')}</Text>
              )}

              {hasText && (
                <>
                  <Text style={styles.sectionTitle}>{t('exerciseGuide.sections.steps')}</Text>
                  {steps.map((step, index) => (
                    <View key={step} style={styles.row}>
                      <Text style={styles.stepNumber}>{index + 1}</Text>
                      <Text style={styles.rowText}>{step}</Text>
                    </View>
                  ))}

                  <Text style={styles.sectionTitle}>{t('exerciseGuide.sections.posture')}</Text>
                  <Text style={styles.body}>{t(`${textKey}.posture`)}</Text>

                  <Text style={styles.sectionTitle}>{t('exerciseGuide.sections.breathing')}</Text>
                  <Text style={styles.body}>{t(`${textKey}.breathing`)}</Text>

                  <Text style={styles.sectionTitle}>{t('exerciseGuide.sections.mistakes')}</Text>
                  {mistakes.map(item => (
                    <View key={item.mistake} style={styles.mistakeCard}>
                      <Text style={styles.mistakeText}>{item.mistake}</Text>
                      <Text style={styles.fixLabel}>{t('exerciseGuide.sections.fix')}</Text>
                      <Text style={styles.body}>{item.fix}</Text>
                    </View>
                  ))}

                  <Text style={styles.sectionTitle}>{t('exerciseGuide.sections.safety')}</Text>
                  {safety.map(item => (
                    <View key={item} style={styles.row}>
                      <Text style={styles.bullet}>•</Text>
                      <Text style={styles.rowText}>{item}</Text>
                    </View>
                  ))}

                  <Text style={styles.sectionTitle}>{t('exerciseGuide.sections.easier')}</Text>
                  {easier.map(item => (
                    <View key={item} style={styles.row}>
                      <Text style={styles.bullet}>•</Text>
                      <Text style={styles.rowText}>{item}</Text>
                    </View>
                  ))}
                </>
              )}

              <TouchableOpacity
                style={styles.backButton}
                onPress={onClose}
                activeOpacity={0.85}
                accessibilityRole="button"
              >
                <Text style={styles.backButtonText}>{t('exerciseGuide.back')}</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const createStyles = c =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: c.scrim,
    },
    sheet: {
      maxHeight: '92%',
      backgroundColor: c.background,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      padding: 18,
      paddingBottom: 28,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
      marginBottom: 12,
    },
    headerText: {
      flex: 1,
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
      width: 44,
      height: 44,
      borderRadius: 22,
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
    photo: {
      width: '100%',
      height: 210,
      borderRadius: 18,
      backgroundColor: c.surfaceAlt,
    },
    label: {
      color: c.textMuted,
      fontSize: 12,
      fontWeight: '900',
      textTransform: 'uppercase',
      marginTop: 10,
      marginBottom: 5,
    },
    body: {
      color: c.textSecondary,
      fontSize: 15,
      lineHeight: 22,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      backgroundColor: c.accentSoft,
      borderWidth: 1,
      borderColor: c.borderAccent,
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    chipText: {
      color: c.accentText,
      fontSize: 13,
      fontWeight: '800',
    },
    missingGuide: {
      color: c.textSecondary,
      fontSize: 15,
      lineHeight: 22,
      marginTop: 14,
    },
    sectionTitle: {
      color: c.text,
      fontSize: 18,
      fontWeight: '900',
      marginTop: 20,
      marginBottom: 8,
    },
    row: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 8,
    },
    stepNumber: {
      width: 24,
      height: 24,
      borderRadius: 12,
      overflow: 'hidden',
      backgroundColor: c.accent,
      color: c.onAccent,
      fontSize: 13,
      fontWeight: '900',
      textAlign: 'center',
      lineHeight: 24,
    },
    bullet: {
      color: c.accentText,
      fontSize: 15,
      fontWeight: '900',
      lineHeight: 22,
    },
    rowText: {
      flex: 1,
      color: c.textSecondary,
      fontSize: 15,
      lineHeight: 22,
    },
    mistakeCard: {
      backgroundColor: c.surface,
      borderRadius: 16,
      padding: 12,
      marginBottom: 8,
    },
    mistakeText: {
      color: c.text,
      fontSize: 15,
      fontWeight: '800',
      marginBottom: 4,
    },
    fixLabel: {
      color: c.accentText,
      fontSize: 13,
      fontWeight: '800',
      marginBottom: 2,
    },
    backButton: {
      backgroundColor: c.accent,
      borderRadius: 16,
      alignItems: 'center',
      paddingVertical: 14,
      marginTop: 22,
    },
    backButtonText: {
      color: c.onAccent,
      fontSize: 15,
      fontWeight: '900',
    },
  });
