import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Switch, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Card, Button, Input, LoadingSpinner } from '../../components/common';
import useCustomerPreferences, {
  DEFAULT_LOCATION_PREFS,
} from '../../hooks/useCustomerPreferences';
import { colors, spacing, typography, radii } from '../../theme';
import { Screen, ResponsiveContainer } from '../../components/layout';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';

const buildInitialState = () => ({
  ...DEFAULT_LOCATION_PREFS,
});

const clampRadius = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return DEFAULT_LOCATION_PREFS.search_radius_km;
  }
  return Math.min(Math.max(numeric, 1), 100);
};

const LocationPreferencesScreen = () => {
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

  const [locationPrefs, setLocationPrefs] = useState(buildInitialState);
  const [radiusInput, setRadiusInput] = useState(
    String(DEFAULT_LOCATION_PREFS.search_radius_km)
  );

  useEffect(() => {
    if (preferences?.location_preferences) {
      setLocationPrefs({ ...preferences.location_preferences });
      setRadiusInput(String(preferences.location_preferences.search_radius_km ?? ''));
    }
  }, [preferences.location_preferences]);

  const sanitizedPayload = useMemo(() => {
    const trimmedCity = (locationPrefs.default_city || '').trim();
    const radius = clampRadius(radiusInput);
    return {
      ...locationPrefs,
      default_city: trimmedCity,
      search_radius_km: radius,
    };
  }, [locationPrefs, radiusInput]);

  const handleToggle = (key) => {
    setLocationPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleCityChange = (value) => {
    setLocationPrefs((prev) => ({
      ...prev,
      default_city: value,
    }));
  };

  const handleRadiusChange = (value) => {
    setRadiusInput(value);
  };

  const handleSave = async () => {
    const payload = sanitizedPayload;
    // Update the state to reflect sanitized values
    setLocationPrefs(payload);
    setRadiusInput(String(payload.search_radius_km));

    const result = await updatePreferences({
      location_preferences: payload,
    });

    if (result.success) {
      Alert.alert('Preferences', 'Location preferences updated successfully.');
    }
  };

  const handleReset = () => {
    setLocationPrefs({ ...defaults.location_preferences });
    setRadiusInput(String(defaults.location_preferences.search_radius_km));
  };

  const busy = preferencesEnabled && (saving || (loading && !isInitialized));

  if (!preferencesEnabled) {
    return (
      <Screen backgroundColor={colors.background} contentStyle={styles.flex}>
        <View style={styles.unavailable}>
          <Ionicons name="information-circle-outline" size={32} color={colors.textMuted} />
          <Text style={styles.unavailableTitle}>Preferences unavailable</Text>
          <Text style={styles.unavailableSubtitle}>
            Location preferences can only be updated from a customer account.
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
              <Ionicons name="navigate" size={28} color={colors.textOnPrimary} />
            </View>
            <Text style={styles.heroTitle}>Tailor your search</Text>
            <Text style={styles.heroSubtitle}>
              Control how BookNGo uses your location to surface nearby services and appointments.
            </Text>
          </Card>

          <Card style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Location Settings</Text>

            <SwitchRow
              icon="compass-outline"
              title="Use current location"
              description="Allow BookNGo to use your current location when searching for services."
              value={locationPrefs.use_current_location}
              onValueChange={() => handleToggle('use_current_location')}
              disabled={busy}
            />

            <Input
              label="Default city or neighborhood"
              placeholder="e.g. Downtown, New York"
              value={locationPrefs.default_city}
              onChangeText={handleCityChange}
              autoCapitalize="words"
              autoCorrect={false}
              disabled={busy}
            />

            <Input
              label="Search radius (km)"
              placeholder="Enter distance (1 - 100)"
              value={radiusInput}
              onChangeText={handleRadiusChange}
              keyboardType="numeric"
              helperText="We use this distance to find services near your preferred area."
              disabled={busy}
            />

            <SwitchRow
              icon="share-social-outline"
              title="Share location with providers"
              description="Let businesses see your approximate location when you request services."
              value={locationPrefs.allow_location_sharing}
              onValueChange={() => handleToggle('allow_location_sharing')}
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
      styles.row,
      !showDivider && { borderBottomWidth: 0, paddingBottom: 0 },
    ]}
  >
    <View style={styles.rowInfo}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowInfo: {
    flexDirection: 'row',
    flex: 1,
    marginRight: spacing.md,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  rowDescription: {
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

export default LocationPreferencesScreen;
