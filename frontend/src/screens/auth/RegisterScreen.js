import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { Button, Card, CategorySelect, Input, LoadingSpinner } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography, radii } from '../../theme';
import { Screen } from '../../components/layout';

const initialForm = {
  email: '',
  password: '',
  confirmPassword: '',
  role: 'customer',
  business_name: '',
  category_id: '',
  contact_info: '',
  description: '',
  first_name: '',
  last_name: '',
};

const RegisterScreen = () => {
  const navigation = useNavigation();
  const [formData, setFormData] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();

  const updateField = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: null }));
    }
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!formData.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      nextErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password.trim()) {
      nextErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    if (formData.role === 'business_owner') {
      if (!formData.business_name.trim()) {
        nextErrors.business_name = 'Business name is required';
      }
      if (!formData.category_id) {
        nextErrors.category_id = 'Please select a category';
      }
    } else {
      if (!formData.first_name.trim()) {
        nextErrors.first_name = 'First name is required';
      }
      if (!formData.last_name.trim()) {
        nextErrors.last_name = 'Last name is required';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    const payload = {
      email: formData.email.trim(),
      password: formData.password,
      role: formData.role,
    };

    payload.profile_data =
      formData.role === 'business_owner'
        ? {
            business_name: formData.business_name.trim(),
            category_id: formData.category_id,
            contact_info: formData.contact_info.trim(),
            description: formData.description.trim(),
          }
        : {
            first_name: formData.first_name.trim(),
            last_name: formData.last_name.trim(),
          };

    setSubmitting(true);
    const result = await register(payload);
    setSubmitting(false);

    if (!result.success) {
      Alert.alert('Registration Failed', result.error || 'Something went wrong. Please try again.');
      return;
    }

    Alert.alert('Registration Successful', 'Your account is ready to use!');
  };

  const renderBusinessFields = () => (
    <View style={styles.sectionSpacing}>
      <Input
        label="Business name"
        placeholder="Enter your business name"
        value={formData.business_name}
        onChangeText={(value) => updateField('business_name', value)}
        error={errors.business_name}
        leftIcon={<Ionicons name="business-outline" size={20} color={colors.textMuted} />}
      />
      <CategorySelect
        value={formData.category_id}
        onChange={(value) => updateField('category_id', value)}
        error={errors.category_id}
      />
      <Input
        label="Contact information"
        placeholder="Phone number or website"
        value={formData.contact_info}
        onChangeText={(value) => updateField('contact_info', value)}
        helperText="Customers will use this to reach you"
        leftIcon={<Ionicons name="call-outline" size={20} color={colors.textMuted} />}
      />
      <Input
        label="Business description"
        placeholder="Tell customers about your services"
        value={formData.description}
        onChangeText={(value) => updateField('description', value)}
        multiline
        numberOfLines={3}
      />
    </View>
  );

  const renderCustomerFields = () => (
    <View style={styles.sectionSpacing}>
      <Input
        label="First name"
        placeholder="Enter your first name"
        value={formData.first_name}
        onChangeText={(value) => updateField('first_name', value)}
        error={errors.first_name}
        leftIcon={<Ionicons name="person-outline" size={20} color={colors.textMuted} />}
      />
      <Input
        label="Last name"
        placeholder="Enter your last name"
        value={formData.last_name}
        onChangeText={(value) => updateField('last_name', value)}
        error={errors.last_name}
        leftIcon={<Ionicons name="person-outline" size={20} color={colors.textMuted} />}
      />
    </View>
  );

  return (
    <Screen backgroundColor={colors.background}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <Screen.Scroll
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
        >
          <View style={styles.hero}>
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
              <Text style={styles.heroBadgeText}>BookNGo</Text>
            </View>
            <Text style={styles.overline}>Create your account</Text>
            <Text style={styles.title}>Get started with BookNGo</Text>
            <Text style={styles.subtitle}>
              Choose your role to unlock tailored tools for seamless bookings and business management.
            </Text>
            <View style={styles.heroHighlights}>
              <View style={styles.heroHighlightPill}>
                <Ionicons name="people-outline" size={16} color={colors.primary} />
                <Text style={styles.heroHighlightText}>Built for teams & solopreneurs</Text>
              </View>
              <View style={styles.heroHighlightPill}>
                <Ionicons name="analytics-outline" size={16} color={colors.accent} />
                <Text style={styles.heroHighlightText}>Track performance effortlessly</Text>
              </View>
            </View>
          </View>

          <Card variant="elevated" padding="large" style={styles.formCard}>
            <View style={styles.roleSwitcher}>
              <Text style={styles.roleLabel}>I am joining as</Text>
              <View style={styles.roleButtons}>
                <Button
                  title="Customer"
                  variant={formData.role === 'customer' ? 'primary' : 'outline'}
                  onPress={() => updateField('role', 'customer')}
                  fullWidth
                  style={[styles.roleButton, styles.roleButtonSpacing]}
                />
                <Button
                  title="Business Owner"
                  variant={formData.role === 'business_owner' ? 'primary' : 'outline'}
                  onPress={() => updateField('role', 'business_owner')}
                  fullWidth
                  style={styles.roleButton}
                />
              </View>
            </View>

            <Input
              label="Email"
              placeholder="you@example.com"
              value={formData.email}
              onChangeText={(value) => updateField('email', value)}
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
              leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textMuted} />}
            />

            <Input
              label="Password"
              placeholder="Create a password"
              value={formData.password}
              onChangeText={(value) => updateField('password', value)}
              secureTextEntry
              error={errors.password}
              helperText="Minimum of 6 characters"
              leftIcon={<Ionicons name="lock-closed-outline" size={20} color={colors.textMuted} />}
            />

            <Input
              label="Confirm password"
              placeholder="Re-enter your password"
              value={formData.confirmPassword}
              onChangeText={(value) => updateField('confirmPassword', value)}
              secureTextEntry
              error={errors.confirmPassword}
              leftIcon={<Ionicons name="lock-closed-outline" size={20} color={colors.textMuted} />}
            />

            {formData.role === 'business_owner' ? renderBusinessFields() : renderCustomerFields()}

            <Button
              title="Create account"
              onPress={handleRegister}
              loading={submitting}
              fullWidth
              style={styles.submit}
            />
          </Card>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Already have an account?{' '}
              <Text style={styles.linkText} onPress={() => navigation.navigate('Login')}>
                Sign in
              </Text>
            </Text>
          </View>
        </Screen.Scroll>
      </KeyboardAvoidingView>

      {submitting ? <LoadingSpinner overlay text="Creating account…" /> : null}
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  hero: {
    marginBottom: spacing.xxl,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.xs,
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
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  heroHighlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.lg,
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
  roleSwitcher: {
    marginBottom: spacing.xxl,
  },
  roleLabel: {
    ...typography.bodySmall,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  roleButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  roleButton: {
    flex: 1,
    marginBottom: spacing.sm,
  },
  roleButtonSpacing: {
    marginRight: spacing.sm,
  },
  sectionSpacing: {
    marginTop: spacing.xl,
  },
  submit: {
    marginTop: spacing.lg,
  },
  footer: {
    alignItems: 'center',
    marginTop: 'auto',
    paddingBottom: spacing.xxl,
  },
  footerText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  linkText: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export default RegisterScreen;
