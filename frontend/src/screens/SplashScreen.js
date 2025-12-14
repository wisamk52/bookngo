import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LoadingSpinner } from '../components/common';
import { colors, typography } from '../theme';

const SplashScreen = () => (
  <View style={styles.container}>
    <View style={styles.brandBadge}>
      <Text style={styles.brandText}>BookNGo</Text>
    </View>
    <Text style={styles.subtitle}>Effortless bookings, seamless experiences</Text>
    <LoadingSpinner size="large" color={colors.surface} />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  brandBadge: {
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    marginBottom: 20,
  },
  brandText: {
    ...typography.display,
    color: colors.textOnPrimary,
  },
  subtitle: {
    ...typography.subtitle,
    color: colors.surface,
    textAlign: 'center',
    marginBottom: 40,
  },
});

export default SplashScreen;
