import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useStyles } from '../theme/ThemeContext';
import { useI18n } from '../i18n/I18nContext';

export default function BackButton({ onPress, label }) {
  const styles = useStyles(createStyles);
  const { t } = useI18n();
  const text = label || t('common.back');

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={text}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Text style={styles.text}>‹ {text}</Text>
    </TouchableOpacity>
  );
}

const createStyles = c =>
  StyleSheet.create({
    button: {
      alignSelf: 'flex-start',
      paddingVertical: 6,
      marginBottom: 6,
    },
    text: {
      color: c.accentText,
      fontSize: 15,
      fontWeight: '800',
    },
  });
