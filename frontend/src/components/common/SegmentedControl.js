import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, spacing, radii, typography, elevation, feedback } from '../../theme';

const SIZE_PRESETS = {
  small: {
    fontSize: 13,
    iconSize: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    minHeight: 36,
  },
  medium: {
    fontSize: 15,
    iconSize: 16,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 42,
  },
  large: {
    fontSize: 17,
    iconSize: 18,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    minHeight: 48,
  },
};

const getIconRenderer = (segment, preset, isActive) => {
  if (!segment.icon && !segment.activeIcon) {
    return null;
  }

  const tintColor = isActive ? colors.primary : colors.textMuted;
  const iconSize = segment.iconSize || preset.iconSize;
  const iconName = isActive ? segment.activeIcon || segment.icon : segment.icon;

  if (typeof iconName === 'function') {
    return (
      <View style={styles.iconWrapper}>
        {iconName({ isActive, color: tintColor, size: iconSize })}
      </View>
    );
  }

  if (React.isValidElement(iconName)) {
    return (
      <View style={styles.iconWrapper}>
        {React.cloneElement(iconName, {
          color: tintColor,
          size: iconSize,
        })}
      </View>
    );
  }

  const resolvedIconName = typeof iconName === 'string' ? iconName : segment.icon;

  if (!resolvedIconName) {
    return null;
  }

  return (
    <Ionicons
      name={resolvedIconName}
      size={iconSize}
      color={tintColor}
      style={styles.iconWrapper}
    />
  );
};

const SegmentedControl = ({
  segments = [],
  value,
  onChange,
  size = 'medium',
  fullWidth = false,
  allowToggleOff = false,
  style,
  segmentStyle,
  activeSegmentStyle,
  inactiveSegmentStyle,
  testID,
}) => {
  const preset = SIZE_PRESETS[size] || SIZE_PRESETS.medium;

  const handleValueChange = (segmentValue, disabled) => {
    if (disabled || typeof onChange !== 'function') {
      return;
    }

    if (segmentValue === value) {
      if (allowToggleOff) {
        onChange(null);
      }
      return;
    }

    onChange(segmentValue);
  };

  return (
    <View style={[styles.container, style]} testID={testID}>
      {segments.map((segment) => {
        const isActive = segment.value === value;
        const handlePress = () => handleValueChange(segment.value, segment.disabled);

        const pressableStyles = ({ pressed }) => [
          styles.segment,
          {
            paddingHorizontal: preset.paddingHorizontal,
            paddingVertical: preset.paddingVertical,
            minHeight: preset.minHeight,
          },
          fullWidth && styles.segmentFullWidth,
          segmentStyle,
          pressed && !segment.disabled ? feedback.pressed : null,
          isActive ? styles.segmentActive : styles.segmentInactive,
          isActive ? activeSegmentStyle : inactiveSegmentStyle,
          segment.disabled ? styles.segmentDisabled : null,
        ];

        const icon = getIconRenderer(segment, preset, isActive);

        return (
          <Pressable
            key={segment.value}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive, disabled: segment.disabled }}
            style={pressableStyles}
            onPress={handlePress}
            disabled={segment.disabled}
            android_ripple={{ color: colors.primaryMuted, borderless: false }}
          >
            {icon}
            <Text
              style={[
                styles.segmentLabel,
                { fontSize: preset.fontSize },
                isActive ? styles.segmentLabelActive : styles.segmentLabelInactive,
                segment.disabled ? styles.segmentLabelDisabled : null,
              ]}
              numberOfLines={1}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

SegmentedControl.displayName = 'SegmentedControl';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    padding: 2,
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    marginRight: 4,
  },
  segmentFullWidth: {
    flex: 1,
  },
  segmentActive: {
    backgroundColor: colors.surface,
    ...elevation.subtle,
  },
  segmentInactive: {
    backgroundColor: 'transparent',
  },
  segmentDisabled: {
    opacity: 0.5,
  },
  segmentLabel: {
    fontFamily: typography.fontFamily,
    fontWeight: '600',
    color: colors.text,
  },
  segmentLabelActive: {
    color: colors.text,
  },
  segmentLabelInactive: {
    color: colors.textMuted,
  },
  segmentLabelDisabled: {
    color: colors.textMuted,
  },
  iconWrapper: {
    marginRight: spacing.xs,
  },
});

export default SegmentedControl;
