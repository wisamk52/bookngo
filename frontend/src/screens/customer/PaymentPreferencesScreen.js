import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Card, Button, LoadingSpinner } from '../../components/common';
import useCustomerPreferences, {
  ALLOWED_PAYMENT_METHODS,
  DEFAULT_PAYMENT_PREFS,
} from '../../hooks/useCustomerPreferences';
import { colors, spacing, typography, radii } from '../../theme';
import { Screen, ResponsiveContainer } from '../../components/layout';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';

const paymentMethodMeta = {
  card: {
    icon: 'card-outline',
    title: 'Card on file',
    description: 'Securely store cards for faster checkout at your next booking.',
  },
  cash: {
    icon: 'cash-outline',
    title: 'Cash',
    description: 'Pay providers in person with cash after your appointment.',
  },
  wallet: {
    icon: 'phone-portrait-outline',
    title: 'Digital wallet',
    description: 'Use Apple Pay, Google Pay, or similar wallet for contactless payments.',
  },
};

const buildInitialState = () => ({
  ...DEFAULT_PAYMENT_PREFS,
});

const PaymentPreferencesScreen = () => {
  const {
    preferences,
    loading,
    saving,
    updatePreferences,
    isInitialized,
    defaults,
    isEnabled: preferencesEnabled,
  } = useCustomerPreferences({ alertOnError: true });
  const { horizontalGutter, sectionSpacing } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const [paymentPrefs, setPaymentPrefs] = useState(buildInitialState);

  useEffect(() => {
    if (preferences?.payment_preferences) {
      setPaymentPrefs({ ...preferences.payment_preferences });
    }
  }, [preferences.payment_preferences]);

  const handleSelectMethod = (method) => {
    setPaymentPrefs((prev) => ({
      ...prev,
      default_payment_method: method,
    }));
  };

  const handleToggle = (key) => {
    setPaymentPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = async () => {
    const sanitizedMethod = ALLOWED_PAYMENT_METHODS.includes(
      paymentPrefs.default_payment_method
    )
      ? paymentPrefs.default_payment_method
      : DEFAULT_PAYMENT_PREFS.default_payment_method;

    const payload = {
      ...paymentPrefs,
      default_payment_method: sanitizedMethod,
    };

    setPaymentPrefs(payload);

    const result = await updatePreferences({
      payment_preferences: payload,
    });

    if (result.success) {
      Alert.alert('Preferences', 'Payment preferences updated successfully.');
    }
  };

  const handleReset = () => {
    setPaymentPrefs({ ...defaults.payment_preferences });
  };

  const busy = preferencesEnabled && (saving || (loading && !isInitialized));

  const paymentOptions = useMemo(
    () =>
      ALLOWED_PAYMENT_METHODS.map((method) => ({
        key: method,
        ...paymentMethodMeta[method],
      })),
    []
  );

  if (!preferencesEnabled) {
    return (
      <Screen backgroundColor={colors.background} contentStyle={styles.flex}>
        <View style={styles.unavailable}>
          <Ionicons name="information-circle-outline" size={32} color={colors.textMuted} />
          <Text style={styles.unavailableTitle}>Preferences unavailable</Text>
          <Text style={styles.unavailableSubtitle}>
            Payment preferences can only be updated from a customer account.
          </Text>
        </View>
      </Screen>
    );
  }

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
              <Ionicons name="wallet" size={28} color={colors.textOnPrimary} />
            </View>
            <Text style={styles.heroTitle}>Streamline payments</Text>
            <Text style={styles.heroSubtitle}>
              Decide how you want to pay for services and whether to store payment methods securely.
            </Text>
          </Card>

          <Card style={[styles.sectionCard, cardSpacingStyle]}>
            <Text style={styles.sectionTitle}>Preferred method</Text>

            {paymentOptions.map((option, index) => {
              const isSelected = paymentPrefs.default_payment_method === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.methodRow,
                    index === paymentOptions.length - 1 && styles.methodRowLast,
                    isSelected && styles.methodRowActive,
                  ]}
                  onPress={() => handleSelectMethod(option.key)}
                  disabled={busy}
                >
                  <View style={styles.methodInfo}>
                    <View style={styles.methodIcon}>
                      <Ionicons
                        name={option.icon}
                        size={18}
                        color={isSelected ? colors.textOnPrimary : colors.primary}
                      />
                    </View>
                    <View style={styles.methodText}>
                      <Text style={styles.methodTitle}>{option.title}</Text>
                      <Text style={styles.methodDescription}>{option.description}</Text>
                    </View>
                  </View>
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={22}
                    color={isSelected ? colors.primary : colors.textMuted}
                  />
                </TouchableOpacity>
              );
            })}
          </Card>

          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Payment options</Text>

            <SwitchRow
              icon="lock-closed-outline"
              title="Save payment methods"
              description="Store cards using encrypted tokenization for quick checkout later."
              value={paymentPrefs.save_payment_methods}
              onValueChange={() => handleToggle('save_payment_methods')}
              disabled={busy}
            />

            <SwitchRow
              icon="flash-outline"
              title="Enable quick checkout"
              description="Skip confirmation screens for familiar services and providers."
              value={paymentPrefs.enable_quick_checkout}
              onValueChange={() => handleToggle('enable_quick_checkout')}
              disabled={busy}
            />

            <SwitchRow
              icon="cash-outline"
              title="Allow cash payments"
              description="Keep cash as a backup payment method when digital options fail."
              value={paymentPrefs.accept_cash}
              onValueChange={() => handleToggle('accept_cash')}
              disabled={busy}
              showDivider={false}
            />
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

const SwitchRow = ({
  icon,
  title,
  description,
  value,
  onValueChange,
  disabled,
  showDivider = true,
}) => (
  <View
    style={[
      styles.switchRow,
      !showDivider && { borderBottomWidth: 0, paddingBottom: 0 },
    ]}
  >
    <View style={styles.switchInfo}>
      <View style={styles.switchIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.switchText}>
        <Text style={styles.switchTitle}>{title}</Text>
        <Text style={styles.switchDescription}>{description}</Text>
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
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  methodRowLast: {
    borderBottomWidth: 0,
  },
  methodRowActive: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
  },
  methodInfo: {
    flexDirection: 'row',
    flex: 1,
    marginRight: spacing.md,
    alignItems: 'center',
  },
  methodIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  methodText: {
    flex: 1,
  },
  methodTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  methodDescription: {
    ...typography.caption,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  switchInfo: {
    flexDirection: 'row',
    flex: 1,
    marginRight: spacing.md,
  },
  switchIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  switchText: {
    flex: 1,
  },
  switchTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  switchDescription: {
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

export default PaymentPreferencesScreen;
