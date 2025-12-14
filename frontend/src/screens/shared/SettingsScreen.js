import React, { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button, Card, Input, ListItem, LoadingSpinner } from '../../components/common';
import { Screen, TopBar } from '../../components/layout';
import { useAuth } from '../../context/AuthContext';
import useCustomerPreferences, { DEFAULT_NOTIFICATION_PREFS } from '../../hooks/useCustomerPreferences';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { colors, spacing, typography } from '../../theme';

const SettingsScreen = ({ navigation }) => {
  const { user, logout, changePassword } = useAuth();
  const isCustomer = user?.role === 'customer';
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [changingPassword, setChangingPassword] = useState(false);
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  
  const {
    preferences,
    loading: preferencesLoading,
    saving: savingPreferences,
    updatePreferences,
    isInitialized: preferencesInitialized,
    isEnabled: preferencesEnabled,
  } = useCustomerPreferences({ alertOnError: true, enabled: isCustomer });

  const [notificationSettings, setNotificationSettings] = useState(() => ({
    ...DEFAULT_NOTIFICATION_PREFS,
  }));
  const {
    horizontalGutter,
    verticalSpacing,
    sectionSpacing,
    contentMaxWidth,
    isCompactPhone,
    isTablet,
    isDesktop,
  } = useResponsiveLayout();

  useEffect(() => {
    if (isCustomer && preferences?.notification_preferences) {
      setNotificationSettings({ ...preferences.notification_preferences });
    }
  }, [isCustomer, preferences.notification_preferences]);

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: logout,
        },
      ]
    );
  };

  const validatePasswordForm = () => {
    const errors = {};

    if (!passwordData.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }

    if (!passwordData.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 6) {
      errors.newPassword = 'Password must be at least 6 characters';
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChangePassword = async () => {
    if (!validatePasswordForm()) return;

    setChangingPassword(true);
    try {
      const result = await changePassword(
        passwordData.currentPassword,
        passwordData.newPassword
      );

      if (result.success) {
        Alert.alert('Success', 'Password changed successfully');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        setShowPasswordSection(false);
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      console.error('Error changing password:', error);
      Alert.alert('Error', 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  const updatePasswordData = (field, value) => {
    setPasswordData(prev => ({ ...prev, [field]: value }));
    if (passwordErrors[field]) {
      setPasswordErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const toggleNotificationSetting = (setting) => {
    if (!isCustomer || !preferencesEnabled) {
      Alert.alert('Preferences', 'Notification preferences are only available for customer accounts.');
      return;
    }

    const previous = { ...notificationSettings };
    const next = {
      ...notificationSettings,
      [setting]: !notificationSettings[setting],
    };
    setNotificationSettings(next);

    updatePreferences({ notification_preferences: next }).then((result) => {
      if (!result.success) {
        setNotificationSettings(previous);
      }
    });
  };

  const isPreferencesReady =
    preferencesEnabled && (preferencesInitialized || !preferencesLoading);

  const renderAccountSection = () => (
    <Card variant="elevated" style={[styles.sectionCard, sectionSpacingStyle]}>
      <Text style={styles.sectionTitle}>Account</Text>
      <ListItem
        title="Email"
        subtitle={user?.email}
        icon={<Ionicons name="mail-outline" size={20} color={colors.primary} />}
        hasDivider={false}
        tone="muted"
      />
      <View style={styles.separator} />
      <ListItem
        title="Change Password"
        icon={<Ionicons name="lock-closed-outline" size={20} color={colors.primary} />}
        trailing={
          <Ionicons
            name={showPasswordSection ? 'chevron-up' : 'chevron-forward'}
            size={20}
            color={colors.textMuted}
          />
        }
        onPress={() => setShowPasswordSection((prev) => !prev)}
        hasDivider={false}
      />
      {showPasswordSection ? (
        <View style={styles.passwordSection}>
          <Input
            label="Current Password"
            placeholder="Enter current password"
            value={passwordData.currentPassword}
            onChangeText={(value) => updatePasswordData('currentPassword', value)}
            secureTextEntry
            error={passwordErrors.currentPassword}
          />
          <Input
            label="New Password"
            placeholder="Enter new password"
            value={passwordData.newPassword}
            onChangeText={(value) => updatePasswordData('newPassword', value)}
            secureTextEntry
            error={passwordErrors.newPassword}
          />
          <Input
            label="Confirm New Password"
            placeholder="Confirm new password"
            value={passwordData.confirmPassword}
            onChangeText={(value) => updatePasswordData('confirmPassword', value)}
            secureTextEntry
            error={passwordErrors.confirmPassword}
          />
          <View style={styles.passwordActions}>
            <Button
              title="Cancel"
              variant="outline"
              size="small"
              onPress={() => {
                setShowPasswordSection(false);
                setPasswordData({
                  currentPassword: '',
                  newPassword: '',
                  confirmPassword: '',
                });
                setPasswordErrors({});
              }}
              style={[styles.passwordButton, isCompactPhone && styles.passwordButtonCompact]}
            />
            <Button
              title="Change Password"
              size="small"
              onPress={handleChangePassword}
              loading={changingPassword}
              style={[styles.passwordButton, isCompactPhone && styles.passwordButtonCompact]}
            />
          </View>
        </View>
      ) : null}
    </Card>
  );

  const renderNotificationSection = () => (
    <Card variant="elevated" style={[styles.sectionCard, sectionSpacingStyle]}>
      <Text style={styles.sectionTitle}>Notifications</Text>
      {isPreferencesReady ? (
        <>
          {renderNotificationItem({
            key: 'push_notifications',
            label: 'Push Notifications',
            description: 'Stay informed when appointments are updated or confirmed.',
            icon: 'notifications-outline',
          })}
          <View style={styles.separator} />
          {renderNotificationItem({
            key: 'email_notifications',
            label: 'Email Notifications',
            description: 'Get booking updates, receipts, and inbox summaries via email.',
            icon: 'mail-outline',
          })}
          <View style={styles.separator} />
          {renderNotificationItem({
            key: 'booking_reminders',
            label: 'Booking Reminders',
            description: 'Receive reminders ahead of your upcoming appointments.',
            icon: 'alarm-outline',
          })}
          <View style={styles.separator} />
          {renderNotificationItem({
            key: 'promotional_emails',
            label: 'Promotions & Tips',
            description: 'Hear about special offers and new businesses in your area.',
            icon: 'megaphone-outline',
          })}
        </>
      ) : (
        <LoadingSpinner text="Loading preferences..." />
      )}
    </Card>
  );

  const renderNotificationItem = ({ key, label, description, icon }) => (
    <ListItem
      key={key}
      title={label}
      subtitle={description}
      icon={<Ionicons name={icon} size={20} color={colors.primary} />}
      trailing={
        <Switch
          value={notificationSettings[key]}
          onValueChange={() => toggleNotificationSetting(key)}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor={notificationSettings[key] ? colors.textOnPrimary : colors.surface}
          ios_backgroundColor={colors.border}
          disabled={savingPreferences}
        />
      }
      hasDivider={false}
    />
  );

  const renderPreferencesUnavailable = () => (
    <Card variant="elevated" style={[styles.sectionCard, sectionSpacingStyle]}>
      <Text style={styles.sectionTitle}>Preferences</Text>
      <Text style={styles.disabledMessage}>
        Notification preferences are available only for customer accounts.
      </Text>
    </Card>
  );

  const renderSupportSection = () => {
    const supportItems = [
      {
        key: 'help',
        label: 'Help Center',
        description: 'Browse FAQs and step-by-step guides.',
        icon: 'help-circle-outline',
        onPress: () => Alert.alert('Help Center', 'Contact support@bookngo.com for assistance.'),
      },
      {
        key: 'contact',
        label: 'Contact Support',
        description: 'Start a conversation with our support team.',
        icon: 'chatbubble-outline',
        onPress: () => Alert.alert('Contact Support', 'Email us at support@bookngo.com'),
      },
      {
        key: 'terms',
        label: 'Terms of Service',
        description: 'Review how we keep BookNGo fair for everyone.',
        icon: 'document-text-outline',
        onPress: () => Alert.alert('Terms of Service', 'View the latest terms on bookngo.com/terms'),
      },
      {
        key: 'privacy',
        label: 'Privacy Policy',
        description: 'Understand how we protect your data.',
        icon: 'shield-outline',
        onPress: () => Alert.alert('Privacy Policy', 'Read more at bookngo.com/privacy'),
      },
    ];

    return (
      <Card variant="elevated" style={[styles.sectionCard, sectionSpacingStyle]}>
        <Text style={styles.sectionTitle}>Support</Text>
        {supportItems.map((item, index) => (
          <React.Fragment key={item.key}>
            <ListItem
              title={item.label}
              subtitle={item.description}
              icon={<Ionicons name={item.icon} size={20} color={colors.primary} />}
              trailing={<Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
              onPress={item.onPress}
              hasDivider={false}
            />
            {index < supportItems.length - 1 ? <View style={styles.separator} /> : null}
          </React.Fragment>
        ))}
      </Card>
    );
  };

  const renderDangerSection = () => (
    <Card variant="outlined" style={[styles.sectionCard, sectionSpacingStyle]}>
      <Button
        title="Sign Out"
        variant="outline"
        onPress={handleLogout}
        style={styles.dangerButton}
        textStyle={{ color: colors.danger }}
      />
    </Card>
  );

  const scrollContentStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: verticalSpacing,
      paddingBottom: verticalSpacing,
    }),
    [horizontalGutter, verticalSpacing]
  );

  const sectionSpacingStyle = useMemo(
    () => ({
      marginBottom: sectionSpacing,
    }),
    [sectionSpacing]
  );

  const contentWrapperStyle = useMemo(
    () =>
      contentMaxWidth
        ? { maxWidth: contentMaxWidth }
        : null,
    [contentMaxWidth]
  );

  return (
    <Screen backgroundColor={colors.background}>
      <TopBar title="Settings" onBackPress={() => navigation.goBack()} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <Screen.Scroll
          contentContainerStyle={[styles.scrollContent, scrollContentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.contentWrapper, contentWrapperStyle]}>
            {renderAccountSection()}
            {isCustomer ? renderNotificationSection() : renderPreferencesUnavailable()}
            {renderSupportSection()}
            {renderDangerSection()}
          </View>
        </Screen.Scroll>
      </KeyboardAvoidingView>
      {(changingPassword || (isCustomer && savingPreferences)) && (
        <LoadingSpinner
          overlay
          text={changingPassword ? 'Changing password...' : 'Saving preferences...'}
        />
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
  },
  contentWrapper: {
    width: '100%',
    alignSelf: 'center',
  },
  sectionCard: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.title,
    marginBottom: spacing.md,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginHorizontal: spacing.sm,
  },
  passwordSection: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  passwordActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    marginTop: spacing.md,
  },
  passwordButton: {
    marginLeft: spacing.sm,
    marginTop: spacing.sm,
  },
  passwordButtonCompact: {
    flexGrow: 1,
  },
  dangerButton: {
    borderColor: colors.danger,
  },
  disabledMessage: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
});

export default SettingsScreen;
