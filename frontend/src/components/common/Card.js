import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing, radii, elevation, feedback } from '../../theme';

const variantMap = {
  default: 'default',
  elevated: 'elevated',
  outlined: 'outlined',
  muted: 'muted',
};

const paddingMap = {
  none: 'none',
  small: 'small',
  medium: 'medium',
  large: 'large',
};

const Card = ({
  children,
  style,
  onPress,
  disabled = false,
  variant = 'default',
  padding = 'medium',
  ...props
}) => {
  const cardVariant = variantMap[variant] || variantMap.default;
  const paddingVariant = paddingMap[padding] || paddingMap.medium;

  const containerStyle = [
    styles.card,
    styles[cardVariant],
    styles[`padding${capitalize(paddingVariant)}`],
    disabled && styles.disabled,
    style,
  ];

  if (onPress) {
    const pressableStyle = ({ pressed }) => [
      ...containerStyle,
      pressed && !disabled ? feedback.pressed : null,
    ];

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        android_ripple={{ color: colors.primaryMuted }}
        style={pressableStyle}
        onPress={onPress}
        disabled={disabled}
        {...props}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={containerStyle} {...props}>
      {children}
    </View>
  );
};

const capitalize = (value = '') =>
  value.charAt(0).toUpperCase() + value.slice(1);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    marginBottom: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  paddingNone: {
    padding: 0,
  },
  paddingSmall: {
    padding: spacing.sm,
  },
  paddingMedium: {
    padding: spacing.lg,
  },
  paddingLarge: {
    padding: spacing.xxl,
  },
  default: {
    backgroundColor: colors.surface,
  },
  elevated: {
    backgroundColor: colors.surface,
    ...elevation.subtle,
  },
  outlined: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.borderStrong,
    borderWidth: 1,
  },
  muted: {
    backgroundColor: colors.surfaceMuted,
  },
  disabled: {
    opacity: 0.6,
  },
});

export default Card;
