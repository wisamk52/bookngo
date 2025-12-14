import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors, spacing, radii, typography, elevation, feedback } from '../../theme';

const variantStyles = {
  primary: 'primary',
  secondary: 'secondary',
  outline: 'outline',
  ghost: 'ghost',
};

const Button = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
  iconPosition = 'left',
  iconSpacing = spacing.xs,
  fullWidth = false,
  accessibilityLabel,
  ...props
}) => {
  const buttonVariant = variantStyles[variant] || variantStyles.primary;

  const renderIcon = (position) => {
    if (!icon) return null;

    const marginStyle =
      position === 'left'
        ? { marginRight: iconSpacing }
        : { marginLeft: iconSpacing };

    return (
      <View style={[styles.iconWrapper, marginStyle]}>
        {icon}
      </View>
    );
  };

  const indicatorColor =
    buttonVariant === 'primary' ? colors.textOnPrimary : colors.primary;

  const textVariantStyle = styles[`${buttonVariant}Text`] || styles.primaryText;

  const pressableStyle = ({ pressed }) => [
    styles.button,
    styles[`size${capitalize(size)}`] || styles.sizeMedium,
    styles[buttonVariant],
    disabled && styles.disabled,
    fullWidth && styles.fullWidth,
    pressed && !disabled ? feedback.pressed : null,
    style,
  ];

  const content = (
    <View style={styles.content}>
      {icon && iconPosition === 'left' ? renderIcon('left') : null}
      <Text
        style={[
          styles.text,
          styles[`size${capitalize(size)}Text`] || styles.sizeMediumText,
          textVariantStyle,
          disabled && styles.disabledText,
          textStyle,
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>
      {icon && iconPosition === 'right' ? renderIcon('right') : null}
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      accessibilityLabel={accessibilityLabel || title}
      android_ripple={{ color: colors.primaryMuted, borderless: false }}
      style={pressableStyle}
      onPress={onPress}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={indicatorColor} />
      ) : (
        content
      )}
    </Pressable>
  );
};

const capitalize = (value = '') =>
  value.charAt(0).toUpperCase() + value.slice(1);

const styles = StyleSheet.create({
  button: {
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    overflow: 'hidden',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Size variants
  sizeSmall: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  sizeMedium: {
    minHeight: 48,
  },
  sizeLarge: {
    minHeight: 56,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  sizeSmallText: {
    fontSize: 14,
  },
  sizeMediumText: {
    fontSize: 16,
  },
  sizeLargeText: {
    fontSize: 18,
  },

  // Variants
  primary: {
    backgroundColor: colors.primary,
    ...elevation.subtle,
  },
  primaryText: {
    color: colors.textOnPrimary,
  },
  secondary: {
    backgroundColor: colors.secondary,
    ...elevation.subtle,
  },
  secondaryText: {
    color: colors.textOnPrimary,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  outlineText: {
    color: colors.primary,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostText: {
    color: colors.primary,
  },

  // Base text
  text: {
    fontFamily: typography.fontFamily,
    fontWeight: '600',
    textAlign: 'center',
    color: colors.textOnPrimary,
  },

  disabled: {
    opacity: 0.55,
  },
  disabledText: {
    color: colors.textMuted,
  },
});

export default Button;
