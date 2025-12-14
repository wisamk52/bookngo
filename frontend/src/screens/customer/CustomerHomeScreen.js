import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  FlatList,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { Card, LoadingSpinner, SectionHeader, EmptyState, Button, Input, Avatar } from '../../components/common';
import { Screen, ResponsiveContainer } from '../../components/layout';
import { useAuth } from '../../context/AuthContext';
import { 
  customerAPI, 
  categoryAPI, 
  businessOwnerAPI, 
  serviceAPI, 
  notificationAPI,
  handleAPIError 
} from '../../services/api';
import { colors, spacing, typography, radii, elevation } from '../../theme';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

const CustomerHomeScreen = () => {
  const navigation = useNavigation();
  const [dashboardData, setDashboardData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [featuredServices, setFeaturedServices] = useState([]);
  const [nearbyBusinesses, setNearbyBusinesses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [favoriteBusinessIds, setFavoriteBusinessIds] = useState(new Set());
  const [quickSearch, setQuickSearch] = useState('');
  
  const { user, profile } = useAuth();
  const isCustomer = user?.role === 'customer';
  const {
    isSmallPhone,
    isCompactPhone,
    isTablet,
    isDesktop,
  } = useResponsiveLayout();
  const isWideLayout = isTablet || isDesktop;

  const loadDashboard = useCallback(async () => {
    if (!isCustomer) {
      setDashboardData(null);
      return;
    }
    try {
      const response = await customerAPI.getDashboard();
      setDashboardData(response.data.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    }
  }, [isCustomer]);

  const loadCategories = useCallback(async () => {
    try {
      const response = await categoryAPI.getWithStats();
      setCategories(response.data.data.slice(0, 6)); // Show top 6 categories
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  }, []);

  const loadFeaturedServices = useCallback(async () => {
    try {
      const response = await serviceAPI.search({ limit: 10 });
      setFeaturedServices(response.data.data);
    } catch (error) {
      console.error('Error loading featured services:', error);
    }
  }, []);

  const loadNearbyBusinesses = useCallback(async () => {
    try {
      const response = await businessOwnerAPI.search({ limit: 5 });
      setNearbyBusinesses(response.data.data);
    } catch (error) {
      console.error('Error loading nearby businesses:', error);
    }
  }, []);

  const loadFavoriteBusinesses = useCallback(async () => {
    if (!isCustomer) {
      setFavoriteBusinessIds(new Set());
      return;
    }
    try {
      const response = await customerAPI.getFavoriteBusinesses();
      const ids = new Set((response.data.data || []).map((fav) => fav.business_owner_id));
      setFavoriteBusinessIds(ids);
    } catch (error) {
      if (error.response?.status !== 403) {
        console.error('Error loading favorite businesses:', error);
      } else {
        setFavoriteBusinessIds(new Set());
      }
    }
  }, [isCustomer]);

  const loadUnreadNotifications = useCallback(async () => {
    try {
      const response = await notificationAPI.getUnreadCount();
      setUnreadCount(response.data?.data?.unread_count || 0);
    } catch (error) {
      console.error('Error loading notification count:', error);
      setUnreadCount(0);
    }
  }, []);

  const loadHomeData = useCallback(async () => {
    try {
      const tasks = [
        loadCategories(),
        loadFeaturedServices(),
        loadNearbyBusinesses(),
        loadUnreadNotifications(),
      ];

      if (isCustomer) {
        tasks.push(loadDashboard());
        tasks.push(loadFavoriteBusinesses());
      } else {
        setDashboardData(null);
        setFavoriteBusinessIds(new Set());
      }

      await Promise.all(tasks);
    } catch (error) {
      console.error('Error loading home data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [
    isCustomer,
    loadCategories,
    loadDashboard,
    loadFavoriteBusinesses,
    loadFeaturedServices,
    loadNearbyBusinesses,
    loadUnreadNotifications,
  ]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadHomeData();
    setRefreshing(false);
  }, [loadHomeData]);

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [loadHomeData])
  );

  const handleQuickSearch = () => {
    const query = quickSearch.trim();
    const params = query ? { initialQuery: query } : undefined;

    navigation.navigate('SearchTab', {
      screen: 'Search',
      params,
    });
  };

  const renderHeader = () => {
    const displayName = profile?.first_name
      ? `${profile.first_name} ${profile.last_name || ''}`.trim()
      : null;
    const avatarUri = profile?.profile_image_url;

    const quickActions = [
      {
        key: 'bookings',
        label: 'Bookings',
        icon: 'calendar-outline',
        tint: 'rgba(37, 99, 235, 0.12)',
        iconColor: colors.primary,
        onPress: () => navigation.navigate('BookingsTab'),
      },
      {
        key: 'favorites',
        label: 'Favorites',
        icon: 'heart-outline',
        tint: 'rgba(220, 38, 38, 0.12)',
        iconColor: colors.danger,
        onPress: () =>
          navigation.navigate('ProfileTab', {
            screen: 'FavoriteServices',
          }),
      },
      {
        key: 'messages',
        label: 'Messages',
        icon: 'chatbubble-ellipses-outline',
        tint: 'rgba(14, 165, 233, 0.12)',
        iconColor: colors.info,
        onPress: () => navigation.navigate('MessagesTab'),
      },
      {
        key: 'settings',
        label: 'Settings',
        icon: 'settings-outline',
        tint: 'rgba(30, 58, 138, 0.12)',
        iconColor: colors.primaryDark,
        onPress: () =>
          navigation.navigate('ProfileTab', {
            screen: 'Settings',
          }),
      },
    ];

    return (
      <View
        style={[
          styles.hero,
          isWideLayout && styles.heroWide,
          isSmallPhone && styles.heroCompact,
        ]}
      >
        <View
          style={[
            styles.heroTopRow,
            isCompactPhone && styles.heroTopRowCompact,
          ]}
        >
          <View style={[styles.heroCopy, isCompactPhone && styles.heroCopyCompact]}>
            <View style={styles.heroIdentityRow}>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('ProfileTab', {
                    screen: 'CustomerProfile',
                  })
                }
                style={styles.heroAvatarWrapper}
                accessibilityRole="button"
                accessibilityLabel="Open your profile"
              >
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.heroAvatar} />
                ) : (
                  <View style={styles.heroAvatarPlaceholder}>
                    <Ionicons name="person-outline" size={22} color={colors.primary} />
                  </View>
                )}
              </TouchableOpacity>
              <View>
                <Text style={styles.greeting}>
                  {displayName ? `Hi ${profile?.first_name}` : 'Welcome'}
                </Text>
                <Text
                  style={[
                    styles.heroNameText,
                    isWideLayout && styles.heroNameTextCentered,
                  ]}
                >
                  {displayName || profile?.email || 'Ready for your next experience?'}
                </Text>
              </View>
            </View>
            <Text
              style={[
                styles.heroHeadline,
                isWideLayout && styles.heroHeadlineCentered,
                isSmallPhone && styles.heroHeadlineCompact,
              ]}
            >
              {displayName
                ? 'Ready for your next experience?'
                : "Let's find something great near you"}
            </Text>
            <Text
              style={[
                styles.heroSubtitle,
                isWideLayout && styles.heroSubtitleCentered,
                isSmallPhone && styles.heroSubtitleCompact,
              ]}
            >
              Discover trusted services nearby, manage bookings, and keep favorites in one place.
            </Text>
          </View>

          <View style={[styles.heroActions, isCompactPhone && styles.heroActionsCompact]}>
            <TouchableOpacity
              onPress={() => navigation.navigate('Notifications')}
              style={styles.heroCircleButton}
              accessibilityRole="button"
              accessibilityLabel="Open notifications"
            >
              <Ionicons name="notifications-outline" size={20} color={colors.primary} />
              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <Input
          style={styles.heroSearch}
          inputStyle={styles.heroSearchInput}
          placeholder="Search services, businesses, or categories"
          value={quickSearch}
          onChangeText={setQuickSearch}
          leftIcon={<Ionicons name="search-outline" size={18} color={colors.textMuted} />}
          rightIcon={
            <Ionicons
              name="arrow-forward-circle"
              size={22}
              color={quickSearch.trim() ? colors.primary : colors.textMuted}
            />
          }
          onRightIconPress={handleQuickSearch}
          onSubmitEditing={handleQuickSearch}
          returnKeyType="search"
          autoCapitalize="none"
          blurOnSubmit
        />

        <View
          style={[
            styles.quickActions,
            isWideLayout ? styles.quickActionsWide : styles.quickActionsBalanced,
            isCompactPhone && styles.quickActionsCompact,
          ]}
        >
          {quickActions.map((action, index) => (
            <TouchableOpacity
              key={action.key}
              style={[
                styles.quickActionCard,
                isWideLayout && styles.quickActionCardWide,
                !isWideLayout && styles.quickActionCardStandard,
                isCompactPhone && styles.quickActionCardCompact,
              ]}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: action.tint }]}>
                <Ionicons name={action.icon} size={18} color={action.iconColor} />
              </View>
              <Text style={styles.quickActionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const renderQuickStats = () => {
    if (!dashboardData?.stats) return null;

    const { stats } = dashboardData;

    const statItems = [
      {
        label: 'Upcoming',
        value: stats.upcoming_appointments,
        icon: 'calendar-outline',
        iconBackground: 'rgba(37, 99, 235, 0.12)',
        iconColor: colors.primary,
      },
      {
        label: 'Total',
        value: stats.total_appointments,
        icon: 'layers-outline',
        iconBackground: 'rgba(124, 58, 237, 0.12)',
        iconColor: colors.secondary,
      },
      {
        label: 'Spent',
        value: formatCurrency(stats.total_spent),
        icon: 'card-outline',
        iconBackground: 'rgba(22, 163, 74, 0.12)',
        iconColor: colors.success,
        highlight: true,
      },
    ];

    return (
      <Card style={styles.statsCard} variant="elevated">
        <SectionHeader
          icon="bar-chart-outline"
          title="Your bookings at a glance"
          subtitle="Track performance in real time"
          actionLabel="See history"
          onActionPress={() => navigation.navigate('BookingsTab')}
        />
        <View style={styles.statsGrid}>
          {statItems.map((item, index) => {
            const shouldSpanFullWidth = !isWideLayout && statItems.length % 2 === 1 && index === statItems.length - 1;
            return (
              <View
                key={item.label}
                style={[
                  styles.statItem,
                  isWideLayout ? styles.statItemWide : styles.statItemPhone,
                  isCompactPhone && styles.statItemCompact,
                  shouldSpanFullWidth ? styles.statItemFullWidth : null,
                ]}
              >
              <View style={[styles.statIcon, { backgroundColor: item.iconBackground }]}>
                <Ionicons name={item.icon} size={18} color={item.iconColor} />
              </View>
              <Text style={[styles.statNumber, item.highlight && styles.spentNumber]}>
                {item.value}
              </Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </View>
            );
          })}
        </View>
      </Card>
    );
  };

  const renderUpcomingBookings = () => {
    if (!dashboardData?.upcoming_appointments?.length) return null;

    return (
      <View style={styles.section}>
        <SectionHeader
          icon="calendar-outline"
          title="Upcoming bookings"
          subtitle="Stay on top of your next visits"
          actionLabel="View all"
          onActionPress={() => navigation.navigate('BookingsTab')}
        />

        {dashboardData.upcoming_appointments.slice(0, 2).map((appointment) => (
          <Card key={appointment.appointment_id} style={styles.bookingCard} variant="elevated">
            <View style={styles.bookingMain}>
              <Avatar
                uri={appointment.business_image}
                label={appointment.business_name}
                size={48}
                style={styles.bookingAvatar}
              />
              <View style={styles.bookingInfo}>
                <Text style={styles.bookingService}>{appointment.service_name}</Text>
                <Text style={styles.bookingBusiness}>{appointment.business_name}</Text>
                <View style={styles.bookingDetails}>
                  <Ionicons name="time-outline" size={16} color={colors.textMuted} />
                  <Text style={styles.bookingTime}>
                    {formatDateTime(appointment.start_time, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.bookingMeta}>
              <Text style={styles.bookingPrice}>
                {formatCurrency(appointment.price)}
              </Text>
              <View style={[
                styles.statusBadge,
                styles[`status${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}`]
              ]}>
                <Text
                  style={[
                    styles.statusText,
                    styles[`status${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}Text`],
                  ]}
                >
                  {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                </Text>
              </View>
            </View>
          </Card>
        ))}
      </View>
    );
  };

  const renderCategories = () => (
    <View style={styles.section}>
      <SectionHeader
        icon="grid-outline"
        title="Browse categories"
        subtitle="Explore by interests and needs"
        actionLabel="See all"
        onActionPress={() => navigation.navigate('SearchTab')}
      />
      
      {categories.length === 0 ? (
        <EmptyState
          icon="grid-outline"
          title="Categories are on the way"
          description="We are curating experiences for you. In the meantime, search to discover services."
        >
          <Button
            title="Start exploring"
            variant="outline"
            icon={<Ionicons name="search-outline" size={18} color={colors.primary} />}
            onPress={() => navigation.navigate('SearchTab')}
          />
        </EmptyState>
      ) : (
        <View
          style={[
            styles.categoriesGrid,
            isCompactPhone && styles.categoriesGridCompact,
          ]}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category.category_id}
              style={[
                styles.categoryCard,
                isWideLayout && styles.categoryCardWide,
                isCompactPhone && styles.categoryCardCompact,
              ]}
              onPress={() => navigation.navigate('SearchTab', { categoryId: category.category_id })}
            >
              <View style={styles.categoryIcon}>
                <Ionicons name="folder-outline" size={24} color={colors.primary} />
              </View>
              <Text style={styles.categoryName}>{category.name}</Text>
              <Text style={styles.categoryCount}>
                {category.business_count || 0} businesses
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  const renderFeaturedServices = () => (
    <View style={styles.section}>
      <SectionHeader
        icon="sparkles-outline"
        title="Featured services"
        subtitle="Handpicked experiences from our partners"
        actionLabel="More"
        onActionPress={() => navigation.navigate('SearchTab')}
      />

      <FlatList
        data={featuredServices.slice(0, 5)}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.service_id}
        contentContainerStyle={styles.featuredList}
        renderItem={({ item: service }) => (
          <TouchableOpacity
            style={styles.featuredServiceCard}
            onPress={() => navigation.navigate('SearchTab', { serviceId: service.service_id })}
          >
            {service.image_url ? (
              <Image source={{ uri: service.image_url }} style={styles.featuredServiceImage} />
            ) : (
              <View style={styles.featuredServicePlaceholder}>
                <Ionicons name="image-outline" size={28} color={colors.textMuted} />
              </View>
            )}
            <View style={styles.featuredServiceBody}>
              <Text style={styles.serviceName} numberOfLines={1}>
                {service.name}
              </Text>
              <Text style={styles.serviceBusinessName} numberOfLines={1}>
                {service.business_name}
              </Text>
                <View style={styles.featuredServiceFooter}>
                <Text style={styles.servicePrice}>{formatCurrency(service.price)}</Text>
                <View style={styles.serviceRating}>
                  <Ionicons name="star" size={16} color={colors.warning} />
                  <Text style={styles.ratingText}>
                    {typeof service.rating === 'number' ? service.rating.toFixed(1) : '5.0'}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  const renderNearbyBusinesses = () => (
    <View style={styles.section}>
      <SectionHeader
        icon="navigate-outline"
        title="Nearby businesses"
        subtitle="Trusted providers around your location"
        actionLabel="See map"
        onActionPress={() => navigation.navigate('SearchTab')}
      />

      {nearbyBusinesses.length === 0 ? (
        <EmptyState
          icon="business-outline"
          title="No businesses nearby yet"
          description="Pull to refresh or explore categories to discover providers in your area."
        >
          <Button
            title="Explore providers"
            variant="secondary"
            icon={<Ionicons name="compass-outline" size={18} color={colors.textOnPrimary} />}
            onPress={() => navigation.navigate('SearchTab')}
          />
        </EmptyState>
      ) : (
        nearbyBusinesses.map((business) => (
          <Card
            key={business.business_owner_id}
            style={[
              styles.businessCard,
              isCompactPhone && styles.businessCardCompact,
            ]}
            variant="elevated"
          >
            <View style={[styles.businessInfo, isCompactPhone && styles.businessInfoCompact]}>
              <View
                style={[
                  styles.businessTitleRow,
                  isCompactPhone && styles.businessTitleRowCompact,
                ]}
              >
                <Avatar
                  uri={business.profile_image_url}
                  label={business.business_name}
                  size={48}
                  style={styles.businessAvatar}
                />
                <View style={styles.businessTextGroup}>
                  <Text
                    style={[
                      styles.businessName,
                      isWideLayout && styles.businessNameLarge,
                    ]}
                    numberOfLines={1}
                  >
                    {business.business_name}
                  </Text>
                  <Text style={styles.businessCategory} numberOfLines={1}>
                    {business.category_name}
                  </Text>
                </View>
              </View>
              {business.description && (
                <Text style={styles.businessDescription} numberOfLines={2}>
                  {business.description}
                </Text>
              )}
              <View style={styles.businessChips}>
                <View style={styles.metaChip}>
                  <Ionicons name="location-outline" size={14} color={colors.primary} />
                  <Text style={styles.metaChipText}>Nearby</Text>
                </View>
                <View style={styles.metaChip}>
                  <Ionicons name="time-outline" size={14} color={colors.primary} />
                  <Text style={styles.metaChipText}>Fast response</Text>
                </View>
              </View>
            </View>
            <View style={[styles.businessMeta, isCompactPhone && styles.businessMetaCompact]}>
              <View style={[styles.businessRating, isCompactPhone && styles.businessRatingCompact]}>
                <Ionicons name="star" size={16} color={colors.warning} />
                <Text style={styles.ratingText}>
                  {typeof business.rating === 'number' ? business.rating.toFixed(1) : '5.0'}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.favoriteButton, isCompactPhone && styles.favoriteButtonCompact]}
                onPress={() => toggleFavoriteBusiness(business.business_owner_id)}
              >
                <Ionicons
                  name={favoriteBusinessIds.has(business.business_owner_id) ? 'heart' : 'heart-outline'}
                  size={20}
                  color={favoriteBusinessIds.has(business.business_owner_id) ? colors.danger : colors.textMuted}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.viewButton, isCompactPhone && styles.viewButtonCompact]}
                onPress={() => navigation.navigate('SearchTab', { businessId: business.business_owner_id })}
              >
                <Text style={styles.viewButtonText}>View</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))
      )}
    </View>
  );

  const toggleFavoriteBusiness = async (businessOwnerId) => {
    if (!isCustomer) {
      console.warn('Favorite businesses are only available for customer accounts.');
      return;
    }
    const isFavorite = favoriteBusinessIds.has(businessOwnerId);

    try {
      if (isFavorite) {
        await customerAPI.removeFavoriteBusiness(businessOwnerId);
        setFavoriteBusinessIds((prev) => {
          const next = new Set(prev);
          next.delete(businessOwnerId);
          return next;
        });
      } else {
        await customerAPI.addFavoriteBusiness(businessOwnerId);
        setFavoriteBusinessIds((prev) => {
          const next = new Set(prev);
          next.add(businessOwnerId);
          return next;
        });
      }
    } catch (error) {
      console.error('Error updating favorite business:', error);
    }
  };

  if (isLoading) {
    return (
      <Screen contentStyle={styles.loaderContent}>
        <LoadingSpinner text="Loading..." />
      </Screen>
    );
  }

  return (
    <Screen>
      <Screen.Scroll
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        <ResponsiveContainer>
          <View style={styles.contentWrapper}>
            {renderHeader()}
            <View style={styles.bodyContent}>
              {renderQuickStats()}
              {renderUpcomingBookings()}
              {renderCategories()}
              {renderFeaturedServices()}
              {renderNearbyBusinesses()}
            </View>
          </View>
        </ResponsiveContainer>
      </Screen.Scroll>
    </Screen>
  );
};

const styles = StyleSheet.create({
  loaderContent: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    width: '100%',
    paddingBottom: spacing.xxxl,
  },
  contentWrapper: {
    width: '100%',
  },
  bodyContent: {
    marginTop: spacing.xl,
  },
  hero: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    ...elevation.medium,
  },
  heroWide: {
    paddingHorizontal: spacing.xxxl,
    paddingTop: spacing.xxxl,
  },
  heroCompact: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  heroTopRowCompact: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    width: '100%',
  },
  heroCopy: {
    flex: 1,
    marginRight: spacing.md,
  },
  heroCopyCompact: {
    marginRight: 0,
    width: '100%',
  },
  heroIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  heroAvatarWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: spacing.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroAvatar: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroAvatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  heroNameText: {
    ...typography.title,
    color: colors.text,
    fontWeight: '700',
  },
  heroNameTextCentered: {
    textAlign: 'center',
  },
  greeting: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  heroHeadline: {
    ...typography.display,
    fontSize: 28,
    lineHeight: 34,
    color: colors.text,
    marginTop: spacing.xs,
  },
  heroHeadlineCentered: {
    textAlign: 'center',
  },
  heroHeadlineCompact: {
    fontSize: 24,
    lineHeight: 30,
  },
  heroSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  heroSubtitleCentered: {
    textAlign: 'center',
    maxWidth: 520,
    alignSelf: 'center',
  },
  heroSubtitleCompact: {
    fontSize: 14,
    lineHeight: 20,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroActionsCompact: {
    marginTop: spacing.sm,
  },
  heroCircleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textOnPrimary,
  },
  heroSearch: {
    marginBottom: spacing.lg,
  },
  heroSearchInput: {
    fontSize: 16,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    marginHorizontal: -spacing.sm,
  },
  quickActionsWide: {
    justifyContent: 'space-between',
  },
  quickActionsBalanced: {
    justifyContent: 'flex-start',
  },
  quickActionsCompact: {
    marginTop: spacing.md,
  },
  quickActionCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 0,
    flexShrink: 0,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.sm,
  },
  quickActionCardWide: {
    width: '30%',
    minWidth: 150,
    maxWidth: 220,
  },
  quickActionCardStandard: {
    width: '30%',
    minWidth: 110,
    maxWidth: 200,
  },
  quickActionCardCompact: {
    width: '47%',
    minWidth: 140,
    maxWidth: 200,
  },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  quickActionLabel: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '600',
    textAlign: 'center',
  },
  statsCard: {
    marginBottom: spacing.xxl,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.lg,
    justifyContent: 'flex-start',
    marginHorizontal: -spacing.sm,
  },
  statItem: {
    flexGrow: 1,
    flexShrink: 1,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  statItemPhone: {
    flexBasis: '48%',
    minWidth: 160,
  },
  statItemWide: {
    flexBasis: '30%',
    minWidth: 200,
    maxWidth: 260,
  },
  statItemCompact: {
    flexBasis: '100%',
  },
  statItemFullWidth: {
    flexBasis: '100%',
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  spentNumber: {
    color: colors.success,
  },
  statLabel: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  section: {
    marginBottom: spacing.xxl,
  },
  bookingCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bookingMain: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  bookingAvatar: {
    marginRight: spacing.md,
  },
  bookingInfo: {
    flex: 1,
    paddingRight: spacing.md,
  },
  bookingService: {
    ...typography.title,
    fontSize: 18,
  },
  bookingBusiness: {
    ...typography.bodySmall,
    marginTop: 2,
  },
  bookingDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  bookingTime: {
    ...typography.bodySmall,
    marginLeft: spacing.xs,
  },
  bookingMeta: {
    alignItems: 'flex-end',
  },
  bookingPrice: {
    ...typography.title,
    fontSize: 16,
    color: colors.success,
    marginBottom: spacing.sm,
  },
  statusBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  statusPendingText: {
    color: colors.warning,
  },
  statusConfirmed: {
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    borderColor: 'rgba(22, 163, 74, 0.3)',
  },
  statusConfirmedText: {
    color: colors.success,
  },
  statusCompleted: {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  statusCompletedText: {
    color: colors.secondary,
  },
  statusCancelled: {
    backgroundColor: 'rgba(220, 38, 38, 0.12)',
    borderColor: 'rgba(220, 38, 38, 0.3)',
  },
  statusCancelledText: {
    color: colors.danger,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    marginHorizontal: -spacing.sm,
  },
  categoriesGridCompact: {
    marginHorizontal: 0,
  },
  categoryCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    flexBasis: '30%',
    minWidth: 160,
    flexGrow: 1,
    flexShrink: 1,
    ...elevation.subtle,
  },
  categoryCardWide: {
    flexBasis: '22%',
    minWidth: 200,
    maxWidth: 240,
  },
  categoryCardCompact: {
    flexBasis: '100%',
    minWidth: '100%',
    marginHorizontal: 0,
    backgroundColor: colors.surface,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  categoryName: {
    ...typography.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  categoryCount: {
    ...typography.caption,
    textAlign: 'center',
  },
  featuredList: {
    paddingRight: spacing.xl,
  },
  featuredServiceCard: {
    width: 240,
    marginRight: spacing.md,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...elevation.subtle,
  },
  featuredServiceImage: {
    width: '100%',
    height: 140,
  },
  featuredServicePlaceholder: {
    width: '100%',
    height: 140,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredServiceBody: {
    padding: spacing.lg,
  },
  featuredServiceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  serviceName: {
    ...typography.title,
    fontSize: 16,
  },
  serviceBusinessName: {
    ...typography.bodySmall,
    marginTop: 2,
  },
  servicePrice: {
    ...typography.title,
    fontSize: 16,
    color: colors.success,
  },
  serviceRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    marginLeft: spacing.xs,
    ...typography.bodySmall,
    color: colors.text,
  },
  businessCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.subtle,
  },
  businessCardCompact: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  businessInfo: {
    flex: 1,
    paddingRight: spacing.md,
  },
  businessInfoCompact: {
    width: '100%',
    paddingRight: 0,
  },
  businessTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  businessAvatar: {
    marginRight: spacing.md,
  },
  businessTitleRowCompact: {
    width: '100%',
  },
  businessTextGroup: {
    flex: 1,
  },
  businessName: {
    ...typography.title,
    fontSize: 18,
  },
  businessNameLarge: {
    fontSize: 20,
  },
  businessCategory: {
    ...typography.bodySmall,
    marginTop: 2,
  },
  businessDescription: {
    ...typography.bodySmall,
    marginTop: spacing.sm,
    color: colors.textSecondary,
  },
  businessChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.sm,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    marginRight: spacing.sm,
  },
  metaChipText: {
    ...typography.caption,
    color: colors.primary,
    marginLeft: spacing.xs,
  },
  businessMeta: {
    alignItems: 'flex-end',
    marginLeft: spacing.lg,
  },
  businessMetaCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginLeft: 0,
    marginTop: spacing.md,
  },
  businessRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  businessRatingCompact: {
    marginBottom: 0,
  },
  favoriteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  favoriteButtonCompact: {
    marginBottom: 0,
  },
  viewButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  viewButtonCompact: {
    flex: 1,
    marginLeft: spacing.sm,
    paddingVertical: spacing.sm,
  },
  viewButtonText: {
    color: colors.textOnPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
});

export default CustomerHomeScreen;
