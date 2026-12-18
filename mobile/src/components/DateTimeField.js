import React, { useState } from 'react';
import { Platform, Text, TouchableOpacity, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function DateTimeField({
  label,
  mode,
  value,
  onChange,
  minimumDate,
  maximumDate,
  locale,
  scheme,
  styles,
}) {
  const [open, setOpen] = useState(false);
  const text =
    mode === 'date'
      ? value.toLocaleDateString(locale)
      : value.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

  if (Platform.OS === 'ios') {
    return (
      <View style={styles.pickerField}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <DateTimePicker
          value={value}
          mode={mode}
          display="compact"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          locale={locale}
          themeVariant={scheme}
          accessibilityLabel={`${label}: ${text}`}
          onValueChange={(_event, selected) => {
            if (selected) onChange(selected);
          }}
          style={styles.nativePicker}
        />
      </View>
    );
  }

  return (
    <View style={styles.pickerField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TouchableOpacity
        style={styles.input}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text}`}
      >
        <Text style={styles.inputText}>{text}</Text>
      </TouchableOpacity>
      {open && (
        <DateTimePicker
          value={value}
          mode={mode}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onValueChange={(_event, selected) => {
            setOpen(false);
            if (selected) onChange(selected);
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </View>
  );
}
