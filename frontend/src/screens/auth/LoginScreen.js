import React, { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button, Input, LoadingSpinner, Card } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography, radii } from '../../theme';
import { Screen, ResponsiveContainer } from '../../components/layout';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const {
    isSmallPhone,
    isTablet,
    isDesktop,
  } = useResponsiveLayout();
  const isWideLayout = isTablet || isDesktop;

  const validateForm = () => {
    const nextErrors = {};

    if (!email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (!password.trim()) {
      nextErrors.password = 'Password is required';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    const result = await login(email.trim(), password);
    setIsSubmitting(false);

    if (!result.success) {
      Alert.alert('Login Failed', result.error);
    }
  };

  const handleDemoLogin = (userType) => {
    if (userType === 'business') {
      setEmail('salon@example.com');
      setPassword('password123');
    } else {
      setEmail('john@example.com');
      setPassword('password123');
    }

    requestAnimationFrame(() => {
      passwordInputRef.current?.focus();
    });
  };

  return (
    <Screen backgroundColor={colors.background}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <Screen.Scroll contentContainerStyle={styles.scrollContent}>
          <ResponsiveContainer maxWidth="narrow">
            <View style={styles.contentWrapper}>
              <View style={[styles.heroSection, isWideLayout && styles.heroSectionCentered]}>
              <View style={[styles.heroBadgeRow, isWideLayout && styles.heroBadgeRowCentered]}>
                <View style={styles.heroBadge}>
                  <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
                  <Text style={styles.heroBadgeText}>BookNGo</Text>
                </View>
                <Text style={[styles.overline, isWideLayout && styles.textCentered]}>
                  Welcome back
                </Text>
              </View>
              <Text
                style={[
                  styles.title,
                  isSmallPhone && styles.titleCompact,
                  isWideLayout && styles.textCentered,
                ]}
              >
                Sign in to BookNGo
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  isWideLayout && styles.subtitleCentered,
                  isSmallPhone && styles.subtitleCompact,
                ]}
              >
              Manage your bookings, discover new services, and stay connected with your favourite businesses.
            </Text>
            <View style={[styles.heroHighlights, isWideLayout && styles.heroHighlightsCentered]}>
              <View style={styles.heroHighlightPill}>
                <Ionicons name="shield-checkmark-outline" size={16} color={colors.primary} />
                <Text style={styles.heroHighlightText}>Secure booking experience</Text>
              </View>
              <View style={styles.heroHighlightPill}>
                <Ionicons name="flash-outline" size={16} color={colors.accent} />
                <Text style={styles.heroHighlightText}>Instant confirmation</Text>
              </View>
            </View>
            </View>

            <Card variant="elevated" padding="large" style={[styles.formCard, styles.cardFullWidth]}>
              <Input
                label="Email"
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                error={errors.email}
                leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textMuted} />}
                ref={emailInputRef}
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                disabled={isSubmitting}
              />

              <Input
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                error={errors.password}
                leftIcon={<Ionicons name="lock-closed-outline" size={20} color={colors.textMuted} />}
                ref={passwordInputRef}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                disabled={isSubmitting}
              />

              <Button
                title="Sign In"
                onPress={handleLogin}
                loading={isSubmitting}
                disabled={isSubmitting}
                fullWidth
                style={styles.primaryAction}
                icon={<Ionicons name="log-in-outline" size={18} color={colors.textOnPrimary} />}
              />

              <Button
                title="Forgot password?"
                variant="ghost"
                onPress={() => navigation.navigate('ForgotPassword')}
                fullWidth
                disabled={isSubmitting}
                icon={<Ionicons name="help-circle-outline" size={18} color={colors.primary} />}
              />
            </Card>

            <Card variant="muted" padding="large" style={[styles.demoCard, styles.cardFullWidth]}>
              <Text style={[styles.demoTitle, isWideLayout && styles.textCentered]}>Try a demo account</Text>
              <View
                style={[
                  styles.demoButtons,
                  isWideLayout && styles.demoButtonsWide,
                ]}
              >
                <Button
                  title="Demo Customer"
                  variant="secondary"
                  onPress={() => handleDemoLogin('customer')}
                  fullWidth={!isWideLayout}
                  style={[
                    styles.demoButton,
                    isWideLayout && styles.demoButtonWideFirst,
                  ]}
                  disabled={isSubmitting}
                  icon={<Ionicons name="person-circle-outline" size={18} color={colors.textOnPrimary} />}
                />
                <Button
                  title="Demo Business Owner"
                  variant="outline"
                  onPress={() => handleDemoLogin('business')}
                  fullWidth={!isWideLayout}
                  style={[
                    styles.demoButton,
                    isWideLayout && styles.demoButtonWideLast,
                  ]}
                  disabled={isSubmitting}
                  icon={<Ionicons name="briefcase-outline" size={18} color={colors.primary} />}
                />
              </View>
            </Card>

            <View style={[styles.footer, isWideLayout && styles.footerWide]}>
              <Text style={[styles.footerText, isWideLayout && styles.textCentered]}>
                New to BookNGo?{' '}
                <Text
                  style={styles.linkText}
                  onPress={() => navigation.navigate('Register')}
                >
                  Create an account
                </Text>
              </Text>
            </View>
          </View>
          </ResponsiveContainer>
        </Screen.Scroll>
      </KeyboardAvoidingView>

      {isSubmitting ? <LoadingSpinner overlay text="Signing in…" /> : null}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  contentWrapper: {
    width: '100%',
  },
  heroSection: {
    marginBottom: spacing.xxl,
  },
  heroSectionCentered: {
    alignItems: 'center',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  heroBadgeRowCentered: {
    justifyContent: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginRight: spacing.sm,
  },
  heroBadgeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  overline: {
    ...typography.overline,
    color: colors.primary,
  },
  title: {
    ...typography.display,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  titleCompact: {
    fontSize: 28,
    lineHeight: 34,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  subtitleCentered: {
    textAlign: 'center',
    maxWidth: 440,
  },
  subtitleCompact: {
    fontSize: 14,
    lineHeight: 20,
  },
  heroHighlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
  },
  heroHighlightsCentered: {
    justifyContent: 'center',
  },
  heroHighlightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginRight: spacing.sm,
    marginTop: spacing.sm,
  },
  heroHighlightText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  formCard: {
    marginBottom: spacing.xxl,
  },
  cardFullWidth: {
    width: '100%',
  },
  primaryAction: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  demoCard: {
    marginBottom: spacing.xxl,
  },
  demoTitle: {
    ...typography.title,
    marginBottom: spacing.md,
  },
  demoButtons: {
    width: '100%',
  },
  demoButtonsWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
  },
  demoButton: {
    marginBottom: spacing.sm,
  },
  demoButtonWideFirst: {
    flex: 1,
    marginBottom: 0,
    marginRight: spacing.sm,
  },
  demoButtonWideLast: {
    flex: 1,
    marginBottom: 0,
    marginLeft: spacing.sm,
  },
  footer: {
    alignItems: 'center',
    marginTop: 'auto',
    paddingBottom: spacing.xxl,
  },
  footerWide: {
    paddingBottom: spacing.xxxl,
  },
  footerText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  linkText: {
    color: colors.primary,
    fontWeight: '600',
  },
  textCentered: {
    textAlign: 'center',
  },
});

export default LoginScreen;
