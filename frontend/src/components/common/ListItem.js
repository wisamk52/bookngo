import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography, radii } from '../../theme';

const ListItem = ({
  title,
  subtitle,
  icon,
  trailing,
  onPress,
  disabled = false,
  tone = 'default',
  hasDivider = true,
  compact = false,
  style,
  contentStyle,
  ...props
}) => {
  const containerStyles = [styles.row, compact && styles.compactRow, style];
  const contentStyles = [styles.content, compact && styles.compactContent, contentStyle];

  const resolvedTone = (() => {
    switch (tone) {
      case 'muted':
        return styles.toneMuted;
      case 'attention':
        return styles.toneAttention;
      default:
        return null;
    }
  })();

  const renderContent = () => (
    <View style={[styles.inner, resolvedTone]}>
      {icon ? <View style={[styles.iconWrapper, compact && styles.compactIconWrapper]}>{icon}</View> : null}
      <View style={contentStyles}>
        <Text style={[styles.title, compact && styles.compactTitle]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, compact && styles.compactSubtitle]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? <View style={[styles.trailing, compact && styles.compactTrailing]}>{trailing}</View> : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          ...containerStyles,
          pressed && !disabled ? styles.pressed : null,
          !hasDivider ? null : styles.withDivider,
        ]}
        onPress={onPress}
        disabled={disabled}
        {...props}
      >
        {renderContent()}
      </Pressable>
    );
  }

  return (
    <View
      style={[
        ...containerStyles,
        disabled ? styles.disabled : null,
        hasDivider ? styles.withDivider : null,
      ]}
      {...props}
    >
      {renderContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    paddingVertical: spacing.md,
  },
  compactRow: {
    paddingVertical: spacing.sm,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    paddingHorizontal: spacing.sm,
  },
  toneMuted: {
    backgroundColor: colors.surfaceMuted,
  },
  toneAttention: {
    backgroundColor: colors.primaryMuted,
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.6,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    marginRight: spacing.md,
  },
  compactIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: spacing.sm,
  },
  content: {
    flex: 1,
  },
  compactContent: {
    justifyContent: 'center',
  },
  title: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text,
  },
  compactTitle: {
    ...typography.body,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 4,
  },
  compactSubtitle: {
    marginTop: 2,
  },
  trailing: {
    marginLeft: spacing.sm,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  compactTrailing: {
    marginLeft: spacing.xs,
  },
  withDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});

export default ListItem;
