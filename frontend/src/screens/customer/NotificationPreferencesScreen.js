import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Switch, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Card, Button, LoadingSpinner } from '../../components/common';
import useCustomerPreferences, {
  DEFAULT_NOTIFICATION_PREFS,
} from '../../hooks/useCustomerPreferences';
import { colors, spacing, typography, radii } from '../../theme';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { Screen, ResponsiveContainer } from '../../components/layout';

const buildInitialState = () => ({
  ...DEFAULT_NOTIFICATION_PREFS,
});

const NotificationPreferencesScreen = () => {
  const {
    preferences,
    loading,
    saving,
    updatePreferences,
    isInitialized,
    defaults,
    isEnabled: preferencesEnabled,
  } = useCustomerPreferences({ alertOnError: true });
  const {
    isCompactPhone,
    isTablet,
    isDesktop,
    horizontalGutter,
    sectionSpacing,
  } = useResponsiveLayout();
  const isWideLayout = isTablet || isDesktop;
  const insets = useSafeAreaInsets();

  const [notificationPrefs, setNotificationPrefs] = useState(buildInitialState);

  useEffect(() => {
    if (preferences?.notification_preferences) {
      setNotificationPrefs({ ...preferences.notification_preferences });
    }
  }, [preferences.notification_preferences]);

  const handleToggle = (key) => {
    setNotificationPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = async () => {
    const result = await updatePreferences({
      notification_preferences: notificationPrefs,
    });

    if (result.success) {
      Alert.alert('Preferences', 'Notification preferences updated successfully.');
    }
  };

  const handleReset = () => {
    setNotificationPrefs({ ...defaults.notification_preferences });
  };

  const busy = preferencesEnabled && (saving || (loading && !isInitialized));

  if (!preferencesEnabled) {
    return (
      <Screen backgroundColor={colors.background} contentStyle={styles.flex}>
        <View style={styles.unavailable}>
          <Ionicons name="information-circle-outline" size={32} color={colors.textMuted} />
          <Text style={styles.unavailableTitle}>Preferences unavailable</Text>
          <Text style={styles.unavailableSubtitle}>
            Notification preferences can only be updated from a customer account.
          </Text>
        </View>
      </Screen>
    );
  }

  const preferenceTileLayout = useMemo(() => {
    if (isCompactPhone) {
      return styles.preferenceRowFull;
    }
    if (isWideLayout) {
      return styles.preferenceRowThird;
    }
    return styles.preferenceRowHalf;
  }, [isCompactPhone, isWideLayout]);

  const cardSpacingStyle = useMemo(
    () => ({
      marginBottom: sectionSpacing,
    }),
    [sectionSpacing]
  );

  const footerSpacingStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: spacing.lg,
      paddingBottom: spacing.lg + insets.bottom,
    }),
    [horizontalGutter, insets.bottom]
  );

  const scrollContentStyle = useMemo(
    () => ({
      paddingBottom: sectionSpacing,
    }),
    [sectionSpacing]
  );

  return (
    <Screen backgroundColor={colors.background} contentStyle={styles.flex}>
      <Screen.Scroll contentContainerStyle={scrollContentStyle}>
        <ResponsiveContainer maxWidth="narrow" includeBottomSpacing={false}>
          <Card style={[styles.heroCard, cardSpacingStyle]}>
            <View style={styles.heroIcon}>
              <Ionicons name="notifications" size={28} color={colors.textOnPrimary} />
            </View>
            <Text style={styles.heroTitle}>Stay in the loop</Text>
            <Text style={styles.heroSubtitle}>
              Choose how you want to hear from BookNGo about bookings, reminders, and promotions.
            </Text>
          </Card>

          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Notification Types</Text>
            <View style={styles.preferencesGrid}>
              <PreferenceRow
                icon="notifications-outline"
                title="Push Notifications"
                description="Get instant updates on your device for bookings and reminders."
                value={notificationPrefs.push_notifications}
                onValueChange={() => handleToggle('push_notifications')}
                disabled={busy}
                layoutStyle={preferenceTileLayout}
              />

              <PreferenceRow
                icon="mail-outline"
                title="Email Updates"
                description="Receive booking confirmations and updates via email."
                value={notificationPrefs.email_notifications}
                onValueChange={() => handleToggle('email_notifications')}
                disabled={busy}
                layoutStyle={preferenceTileLayout}
              />

              <PreferenceRow
                icon="alarm-outline"
                title="Booking Reminders"
                description="Get reminders ahead of your scheduled appointments."
                value={notificationPrefs.booking_reminders}
                onValueChange={() => handleToggle('booking_reminders')}
                disabled={busy}
                layoutStyle={preferenceTileLayout}
              />

              <PreferenceRow
                icon="megaphone-outline"
                title="Promotional Messages"
                description="Hear about exclusive offers from your favorite providers."
                value={notificationPrefs.promotional_emails}
                onValueChange={() => handleToggle('promotional_emails')}
                disabled={busy}
                layoutStyle={preferenceTileLayout}
              />
            </View>
          </Card>
        </ResponsiveContainer>
      </Screen.Scroll>

      <View style={[styles.footer, footerSpacingStyle]}>
        <Button
          title="Reset"
          variant="outline"
          onPress={handleReset}
          style={[styles.footerButton, styles.footerButtonSpacer]}
          disabled={busy}
        />
        <Button
          title="Save Changes"
          onPress={handleSave}
          style={styles.footerButton}
          loading={saving}
          disabled={busy}
        />
      </View>

      {busy && (
        <LoadingSpinner
          overlay
          text={saving ? 'Saving preferences...' : 'Loading preferences...'}
        />
      )}
    </Screen>
  );
};

const PreferenceRow = ({
  icon,
  title,
  description,
  value,
  onValueChange,
  disabled,
  layoutStyle,
}) => (
  <View style={[styles.preferenceRow, layoutStyle]}>
    <View style={styles.preferenceInfo}>
      <View style={styles.preferenceIconWrapper}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.preferenceText}>
        <Text style={styles.preferenceTitle}>{title}</Text>
        <Text style={styles.preferenceDescription}>{description}</Text>
      </View>
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: colors.border, true: colors.primary }}
      thumbColor={colors.surface}
    />
  </View>
);

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  heroCard: {
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  heroTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  heroSubtitle: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  sectionCard: {
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  sectionTitle: {
    ...typography.subtitle,
    marginBottom: spacing.md,
  },
  preferencesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    marginHorizontal: -spacing.sm,
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  preferenceRowThird: {
    flexBasis: '30%',
    minWidth: 180,
    flexGrow: 1,
    flexShrink: 1,
  },
  preferenceRowHalf: {
    flexBasis: '48%',
    minWidth: 180,
    flexGrow: 1,
    flexShrink: 1,
  },
  preferenceRowFull: {
    flexBasis: '100%',
    minWidth: '100%',
    flexGrow: 1,
  },
  preferenceInfo: {
    flexDirection: 'row',
    flex: 1,
    marginRight: spacing.sm,
  },
  preferenceIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  preferenceText: {
    flex: 1,
  },
  preferenceTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  preferenceDescription: {
    ...typography.caption,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerButton: {
    flex: 1,
  },
  footerButtonSpacer: {
    marginRight: spacing.md,
  },
  unavailable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  unavailableTitle: {
    ...typography.subtitle,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  unavailableSubtitle: {
    ...typography.bodySmall,
    color: colors.textMuted,
    textAlign: 'center',
  },
});

export default NotificationPreferencesScreen;
