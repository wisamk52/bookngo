import React, { useState } from 'react';
import { Platform, View, Text, Pressable, StyleSheet } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';

import { colors, spacing, radii, typography, feedback } from '../../theme';

const normalizeDate = (value) => {
  if (!value) {
    return '';
  }

  const asDate = value instanceof Date ? value : new Date(value);
  if (!Number.isNaN(asDate.getTime())) {
    return asDate.toISOString().slice(0, 10);
  }

  const match = String(value)
    .trim()
    .match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  if (!match) {
    return '';
  }

  const [, year, month, day] = match;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
};

const DatePickerField = ({ value, onChange, label = 'Select Date', accessibilityHint }) => {
  const [isOpen, setIsOpen] = useState(false);
  const isoDate = normalizeDate(value) || normalizeDate(new Date());

  const handleChange = (nextDate) => {
    if (nextDate) {
      onChange(normalizeDate(nextDate));
    }
  };

  if (Platform.OS === 'android' || Platform.OS === 'ios') {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={accessibilityHint || 'Opens date picker'}
          onPress={() => setIsOpen(true)}
          style={({ pressed }) => [
            styles.input,
            pressed && styles.inputPressed,
          ]}
        >
          <View style={styles.iconWrap}>
            <Ionicons name="calendar-outline" size={20} color={colors.textMuted} />
          </View>
          <Text style={styles.inputText}>{isoDate}</Text>
        </Pressable>

        {isOpen && (
          <DateTimePicker
            value={new Date(isoDate)}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              if (Platform.OS !== 'ios') {
                setIsOpen(false);
              }

              if (event.type === 'set') {
                handleChange(selectedDate);
              }
            }}
          />
        )}
      </View>
    );
  }

  // Web fallback: native date input keeps accessibility intact.
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <input
        type="date"
        value={isoDate}
        onChange={(event) => handleChange(event.target.value)}
        style={{
          width: '100%',
          height: 48,
          padding: '0 14px',
          borderRadius: radii.md,
          border: `1px solid ${colors.border}`,
          background: colors.surface,
          fontSize: 16,
          fontFamily: typography.fontFamily,
          color: colors.text,
        }}
        aria-label={label}
        aria-describedby={accessibilityHint}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.xl,
  },
  label: {
    fontFamily: typography.fontFamily,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  input: {
    minHeight: 52,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    flexDirection: 'row',
  },
  iconWrap: {
    marginRight: spacing.sm,
  },
  inputPressed: {
    backgroundColor: colors.surface,
    borderColor: colors.primary,
    ...feedback.focusOutline,
  },
  inputText: {
    fontFamily: typography.fontFamily,
    fontSize: 16,
    color: colors.text,
  },
});

export default DatePickerField;
