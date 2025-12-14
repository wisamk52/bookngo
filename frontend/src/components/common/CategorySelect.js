import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Ionicons } from '@expo/vector-icons';

import { categoryAPI, handleAPIError } from '../../services/api';
import { colors, spacing, radii, typography } from '../../theme';

const CategorySelect = ({
  value,
  onChange,
  label = 'Category',
  error,
  helperText,
  containerStyle,
  placeholder = 'Select a category…',
}) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const response = await categoryAPI.getAll();
      setCategories(response.data.data || []);
    } catch (err) {
      const message = handleAPIError(err);
      setLoadError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.feedbackRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.feedbackText}>Loading categories…</Text>
        </View>
      );
    }

    if (loadError) {
      return (
        <TouchableOpacity
          style={styles.feedbackRow}
          onPress={loadCategories}
          accessibilityRole="button"
        >
          <Ionicons name="warning-outline" size={16} color={colors.danger} />
          <Text style={[styles.feedbackText, styles.errorText]}>Tap to retry loading categories.</Text>
        </TouchableOpacity>
      );
    }

    return (
      <Picker
        selectedValue={value}
        onValueChange={onChange}
        style={styles.picker}
        dropdownIconColor={colors.text}
        mode="dropdown"
      >
        <Picker.Item label={placeholder} value="" color={colors.textMuted} />
        {categories.map((category) => (
          <Picker.Item
            key={category.category_id}
            label={category.name}
            value={category.category_id}
            color={colors.text}
          />
        ))}
      </Picker>
    );
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.wrapper, error && styles.wrapperError]}>
        {renderContent()}
      </View>
      {error ? (
        <Text style={styles.validationError}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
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
  wrapper: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  wrapperError: {
    borderColor: colors.danger,
    backgroundColor: colors.surface,
  },
  picker: {
    width: '100%',
    color: colors.text,
    ...Platform.select({
      ios: {
        paddingVertical: spacing.sm,
      },
      android: {
        height: 52,
      },
    }),
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
  },
  feedbackText: {
    fontFamily: typography.fontFamily,
    color: colors.textSecondary,
    fontSize: 14,
    marginLeft: spacing.xs,
  },
  errorText: {
    color: colors.danger,
  },
  validationError: {
    fontFamily: typography.fontFamily,
    color: colors.danger,
    marginTop: spacing.xs,
    fontSize: typography.caption.fontSize,
  },
  helperText: {
    fontFamily: typography.fontFamily,
    color: colors.textMuted,
    marginTop: spacing.xs,
    fontSize: typography.caption.fontSize,
  },
});

export default CategorySelect;
