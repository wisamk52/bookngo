import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, spacing, typography, radii, elevation } from '../../theme';

const TopBar = ({
  title,
  subtitle,
  onBackPress,
  rightAction,
  backgroundColor = colors.surface,
  border = true,
  safeAreaSpacing = true,
}) => {
  return (
    <View
      style={[
        styles.container,
        { backgroundColor },
        border ? styles.withBorder : null,
        safeAreaSpacing ? styles.withSafeSpacing : null,
        Platform.OS === 'ios' ? styles.iosPadding : null,
      ]}
    >
      <View style={styles.content}>
        <View style={styles.leftSection}>
          {onBackPress ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={spacing.sm}
              style={styles.backButton}
              onPress={onBackPress}
            >
              <Ionicons name="chevron-back" size={24} color={colors.primary} />
            </Pressable>
          ) : null}
          <View style={styles.titleWrapper}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {rightAction ? <View style={styles.rightSection}>{rightAction}</View> : <View style={styles.rightPlaceholder} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.xl,
    ...elevation.subtle,
  },
  withSafeSpacing: {
    paddingTop: spacing.lg,
  },
  iosPadding: {
    paddingTop: spacing.xl,
  },
  withBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  titleWrapper: {
    flex: 1,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rightSection: {
    marginLeft: spacing.md,
  },
  rightPlaceholder: {
    width: 40,
  },
});

export default TopBar;
