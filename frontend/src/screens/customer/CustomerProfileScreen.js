import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import * as ImagePicker from 'expo-image-picker';

import { Card, LoadingSpinner, Button, Input, ListItem } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { customerAPI, handleAPIError } from '../../services/api';
import { Screen } from '../../components/layout';
import { colors, spacing, typography, radii } from '../../theme';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { formatCurrency } from '../../utils/formatters';

const PROFILE_BACKGROUND = colors.background;

const CustomerProfileScreen = ({ navigation }) => {
  const { profile, updateProfile, isLoading } = useAuth();
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [stats, setStats] = useState({
    total_bookings: 0,
    completed_bookings: 0,
    upcoming_appointments: 0,
    total_spent: 0,
    cancelled_bookings: 0,
    pending_bookings: 0,
    confirmed_bookings: 0,
    active_bookings: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const {
    horizontalGutter,
    verticalSpacing,
    contentMaxWidth,
    isCompactPhone,
    isTablet,
    isDesktop,
  } = useResponsiveLayout();
  const isWideLayout = isTablet || isDesktop;

  const scrollContentStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: verticalSpacing,
      paddingBottom: verticalSpacing,
    }),
    [horizontalGutter, verticalSpacing]
  );

  const contentWrapperStyle = useMemo(
    () =>
      contentMaxWidth
        ? { maxWidth: contentMaxWidth }
        : null,
    [contentMaxWidth]
  );

  const loadDashboardStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const response = await customerAPI.getDashboard();
      const payload = response.data?.data?.stats;
      if (payload) {
        setStats({
          total_bookings: payload.total_bookings ?? 0,
          completed_bookings: payload.completed_bookings ?? 0,
          upcoming_appointments: payload.upcoming_appointments ?? 0,
          total_spent: payload.total_spent ?? 0,
          cancelled_bookings: payload.cancelled_bookings ?? 0,
          pending_bookings: payload.pending_bookings ?? 0,
          confirmed_bookings: payload.confirmed_bookings ?? 0,
          active_bookings: payload.active_bookings ?? 0,
        });
      }
    } catch (error) {
      console.error('Error loading customer dashboard stats:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboardStats();
    }, [loadDashboardStats])
  );

  useEffect(() => {
    if (profile) {
      setFormData({
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
      });
      setProfileImage(null);
      setRemoveProfileImage(false);
    }
  }, [profile]);

  const resolveSelectedImageInfo = (asset) => {
    if (!asset?.uri) {
      return null;
    }

    const fallbackName = `profile-image-${Date.now()}`;
    const providedName = asset.fileName || asset.filename || '';
    const uri = asset.uri;
    const sourceName = providedName || uri.split('/').pop() || fallbackName;

    const extensionMatch = sourceName.match(/\.([a-zA-Z0-9]+)$/);
    let extension = extensionMatch ? extensionMatch[1].toLowerCase() : '';
    if (extension === 'jpg') {
      extension = 'jpeg';
    }

    const mimeFromAsset = asset.mimeType || asset.type;
    const allowedExtensions = ['jpeg', 'png', 'webp', 'gif'];
    const inferredExtension = allowedExtensions.includes(extension) ? extension : 'jpeg';
    const mimeType = mimeFromAsset && mimeFromAsset.startsWith('image/')
      ? mimeFromAsset
      : `image/${inferredExtension}`;

    const normalizedName = sourceName.includes('.')
      ? sourceName
      : `${sourceName}.${inferredExtension}`;

    return {
      uri,
      name: normalizedName,
      type: mimeType,
    };
  };

  const resolveMediaTypes = () => {
    const { MediaTypeOptions } = ImagePicker;
    const candidate = MediaTypeOptions?.Images ?? MediaTypeOptions?.images ?? MediaTypeOptions?.All;
    if (Array.isArray(candidate)) {
      return candidate.map((value) => String(value).toLowerCase());
    }
    if (candidate) {
      return [String(candidate).toLowerCase()];
    }
    return ['images'];
  };

  const handlePickProfileImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow photo library access to upload a profile photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: resolveMediaTypes(),
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];
      const fileInfo = resolveSelectedImageInfo(asset);
      if (!fileInfo) {
        Alert.alert('Error', 'Unable to process the selected image. Please choose another.');
        return;
      }

      setProfileImage(fileInfo);
      setRemoveProfileImage(false);
    } catch (error) {
      console.error('Error selecting profile image:', error);
      Alert.alert('Error', 'Unable to select a profile image. Please try again.');
    }
  };

  const handleRemoveProfileImage = () => {
    setProfileImage(null);
    setRemoveProfileImage(true);
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.first_name.trim()) {
      newErrors.first_name = 'First name is required';
    }

    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Last name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const profileData = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        profile_image: profileImage,
      };

      if (removeProfileImage && !profileImage) {
        profileData.remove_profile_image = true;
      }

      const result = await updateProfile(profileData);
      
      if (result.success) {
        Alert.alert('Success', 'Profile updated successfully');
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  const renderProfileImageCard = () => {
    const previewUri = profileImage?.uri || (!removeProfileImage ? profile?.profile_image_url : null);
    const canRemovePhoto =
      Boolean(previewUri) || (!removeProfileImage && Boolean(profile?.profile_image_url));

    return (
      <Card variant="elevated" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Profile photo</Text>
        <View style={styles.avatarPreviewWrapper}>
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person-outline" size={28} color={colors.primary} />
              <Text style={styles.avatarPlaceholderText}>No profile photo yet</Text>
            </View>
          )}
        </View>
        <View style={styles.avatarActions}>
          <Button
            title={previewUri ? 'Change photo' : 'Upload photo'}
            variant="outline"
            onPress={handlePickProfileImage}
            style={styles.avatarButton}
          />
          {canRemovePhoto ? (
            <Button
              title="Remove photo"
              variant="ghost"
              size="small"
              onPress={handleRemoveProfileImage}
              style={styles.removeAvatarButton}
              textStyle={styles.removeAvatarText}
            />
          ) : null}
        </View>
      </Card>
    );
  };

  const renderProfileInfo = () => {
    const infoItems = [
      {
        key: 'name',
        title: 'Name',
        subtitle:
          profile?.first_name && profile?.last_name
            ? `${profile.first_name} ${profile.last_name}`
            : 'Not set',
        icon: 'person-outline',
      },
      {
        key: 'email',
        title: 'Email',
        subtitle: profile?.email || 'Not available',
        icon: 'mail-outline',
      },
      {
        key: 'memberSince',
        title: 'Member since',
        subtitle: profile?.created_at
          ? new Date(profile.created_at).toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })
          : 'Unknown',
        icon: 'calendar-outline',
      },
    ];

    return (
      <Card variant="elevated" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Account details</Text>
        {infoItems.map((item, index) => (
          <ListItem
            key={item.key}
            title={item.title}
            subtitle={item.subtitle}
            icon={<Ionicons name={item.icon} size={20} color={colors.primary} />}
            hasDivider={index !== infoItems.length - 1}
            compact
          />
        ))}
      </Card>
    );
  };

  const renderEditForm = () => (
    <Card variant="elevated" style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>Edit profile</Text>

      <Input
        label="First Name"
        placeholder="Enter your first name"
        value={formData.first_name}
        onChangeText={(value) => updateFormData('first_name', value)}
        error={errors.first_name}
      />

      <Input
        label="Last Name"
        placeholder="Enter your last name"
        value={formData.last_name}
        onChangeText={(value) => updateFormData('last_name', value)}
        error={errors.last_name}
      />

      <Button
        title="Save Changes"
        onPress={handleSave}
        loading={submitting}
        style={styles.saveButton}
      />
    </Card>
  );

  const renderBookingStats = () => {
    if (statsLoading) {
      return (
        <Card variant="elevated" style={styles.sectionCard}>
          <LoadingSpinner size="small" text="Loading booking statistics..." />
        </Card>
      );
    }

    const primaryStats = [
      { key: 'total', label: 'Total bookings', value: stats.total_bookings },
      { key: 'completed', label: 'Completed', value: stats.completed_bookings },
      { key: 'upcoming', label: 'Upcoming', value: stats.upcoming_appointments },
      { key: 'spent', label: 'Total spent', value: formatCurrency(stats.total_spent), highlight: true },
    ];

    const secondaryStats = [
      { key: 'pending', label: 'Pending', value: stats.pending_bookings },
      { key: 'confirmed', label: 'Confirmed', value: stats.confirmed_bookings },
      { key: 'cancelled', label: 'Cancelled', value: stats.cancelled_bookings },
      { key: 'active', label: 'Active bookings', value: stats.active_bookings },
    ];

    const renderStatTile = (item, index, collectionLength, isPrimary) => {
      const shouldSpanFullWidth =
        !isWideLayout && !isCompactPhone && collectionLength % 2 === 1 && index === collectionLength - 1;

      return (
      <View
        key={item.key}
        style={[
          styles.statTile,
          isPrimary ? styles.statTilePrimary : styles.statTileSecondary,
          isWideLayout ? styles.statTileWide : styles.statTilePhone,
          isCompactPhone ? styles.statTileCompact : null,
          shouldSpanFullWidth ? styles.statTileFullWidth : null,
        ]}
      >
        <Text style={styles.statLabel}>{item.label}</Text>
        <Text style={[styles.statValue, item.highlight ? styles.statValueAccent : null]}>
          {item.value}
        </Text>
      </View>
      );
    };

    return (
      <Card variant="elevated" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Booking insights</Text>
        <View style={styles.statsGrid}>
          {primaryStats.map((item, index) =>
            renderStatTile(item, index, primaryStats.length, true)
          )}
        </View>
        <View style={styles.statsGrid}>
          {secondaryStats.map((item, index) =>
            renderStatTile(item, index, secondaryStats.length, false)
          )}
        </View>
      </Card>
    );
  };

  const renderQuickActions = () => {
    const actions = [
      {
        key: 'bookings',
        label: 'My bookings',
        description: 'Manage upcoming and past appointments',
        icon: 'calendar-outline',
        onPress: () => navigation.navigate('BookingsTab'),
      },
      {
        key: 'discover',
        label: 'Find services',
        description: 'Search and explore nearby providers',
        icon: 'search-outline',
        onPress: () => navigation.navigate('SearchTab'),
      },
      {
        key: 'history',
        label: 'Booking history',
        description: 'Review previous reservations and receipts',
        icon: 'time-outline',
        onPress: () => navigation.navigate('BookingHistory'),
      },
      {
        key: 'favorites',
        label: 'Favorite services',
        description: 'Quick access to your saved experiences',
        icon: 'heart-outline',
        onPress: () => navigation.navigate('FavoriteServices'),
      },
      {
        key: 'businesses',
        label: 'Favorite businesses',
        description: 'Stay connected with providers you love',
        icon: 'business-outline',
        onPress: () => navigation.navigate('FavoriteBusinesses'),
      },
      {
        key: 'settings',
        label: 'Settings',
        description: 'Update account preferences and security',
        icon: 'settings-outline',
        onPress: () => navigation.navigate('Settings'),
      },
    ];

    return (
      <Card variant="elevated" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Quick actions</Text>
        {actions.map((item, index) => (
          <ListItem
            key={item.key}
            title={item.label}
            subtitle={item.description}
            icon={<Ionicons name={item.icon} size={20} color={colors.primary} />}
            trailing={<Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
            onPress={item.onPress}
            hasDivider={index !== actions.length - 1}
          />
        ))}
      </Card>
    );
  };

  const renderPreferences = () => {
    const preferenceRoutes = [
      {
        key: 'notifications',
        label: 'Notification preferences',
        description: 'Control reminders and communication channels',
        icon: 'notifications-outline',
        target: 'NotificationPreferences',
      },
      {
        key: 'payments',
        label: 'Payment methods',
        description: 'Securely manage your saved payment options',
        icon: 'card-outline',
        target: 'PaymentPreferences',
      },
      {
        key: 'locations',
        label: 'Location preferences',
        description: 'Choose preferred areas for service discovery',
        icon: 'location-outline',
        target: 'LocationPreferences',
      },
    ];

    return (
      <Card variant="elevated" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        {preferenceRoutes.map((item, index) => (
          <ListItem
            key={item.key}
            title={item.label}
            subtitle={item.description}
            icon={<Ionicons name={item.icon} size={20} color={colors.primary} />}
            trailing={<Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
            onPress={() => navigation.navigate(item.target)}
            hasDivider={index !== preferenceRoutes.length - 1}
          />
        ))}
      </Card>
    );
  };

  if (isLoading) {
    return (
      <Screen contentStyle={styles.loadingState} backgroundColor={PROFILE_BACKGROUND}>
        <LoadingSpinner text="Loading profile..." />
      </Screen>
    );
  }

  return (
    <Screen backgroundColor={PROFILE_BACKGROUND}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <Screen.Scroll
          contentContainerStyle={[styles.scrollContent, scrollContentStyle]}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
        >
          <View style={[styles.contentWrapper, contentWrapperStyle]}>
            {renderProfileImageCard()}
            {renderProfileInfo()}
            {renderEditForm()}
            {renderBookingStats()}
            {renderQuickActions()}
            {renderPreferences()}
          </View>
        </Screen.Scroll>
      </KeyboardAvoidingView>

      {submitting && (
        <LoadingSpinner overlay text="Updating profile..." />
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_BACKGROUND,
  },
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
    paddingBottom: spacing.xxxl,
  },
  contentWrapper: {
    width: '100%',
    alignSelf: 'center',
  },
  sectionCard: {
    marginBottom: spacing.xxl,
  },
  sectionTitle: {
    ...typography.title,
    marginBottom: spacing.md,
  },
  avatarPreviewWrapper: {
    height: 144,
    width: 144,
    borderRadius: 72,
    alignSelf: 'center',
    marginBottom: spacing.lg,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPlaceholderText: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },
  avatarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  avatarButton: {
    flexGrow: 1,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  removeAvatarButton: {
    marginBottom: spacing.sm,
  },
  removeAvatarText: {
    color: colors.danger,
    fontWeight: '600',
  },
  saveButton: {
    marginTop: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.sm,
    justifyContent: 'flex-start',
    marginHorizontal: -spacing.sm,
  },
  statTile: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 160,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },
  statTilePhone: {
    flexBasis: '48%',
    minWidth: 160,
  },
  statTileWide: {
    flexBasis: '30%',
    minWidth: 200,
    maxWidth: 260,
  },
  statTileCompact: {
    flexBasis: '100%',
  },
  statTileFullWidth: {
    flexBasis: '100%',
  },
  statTilePrimary: {
    backgroundColor: colors.primarySoft,
  },
  statTileSecondary: {
    backgroundColor: colors.surfaceMuted,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  statValue: {
    ...typography.title,
    color: colors.text,
  },
  statValueAccent: {
    color: colors.success,
  },
});

export default CustomerProfileScreen;
