import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { Card, LoadingSpinner, Avatar } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { businessOwnerAPI, notificationAPI, handleAPIError } from '../../services/api';
import { colors, spacing, typography, radii } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Screen, ResponsiveContainer } from '../../components/layout';

const BusinessDashboardScreen = () => {
  const navigation = useNavigation();
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const { user, profile } = useAuth();

  const loadUnreadNotifications = useCallback(async () => {
    try {
      const response = await notificationAPI.getUnreadCount();
      setUnreadCount(response.data?.data?.unread_count || 0);
    } catch (error) {
      console.error('Error loading notification count:', error);
      setUnreadCount(0);
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    try {
      const response = await businessOwnerAPI.getDashboard();
      setDashboardData(response.data.data);
      await loadUnreadNotifications();
    } catch (error) {
      console.error('Error loading dashboard:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, [loadUnreadNotifications]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  }, [loadDashboardData]);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const renderStatsCard = () => {
    if (!dashboardData?.stats) return null;

    const { stats } = dashboardData;

    const activeBookings = (stats.pending_bookings || 0) + (stats.confirmed_bookings || 0);

    return (
      <Card style={styles.statsCard} variant="elevated">
        <Text style={styles.cardTitle}>Booking Overview</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.total_bookings}</Text>
            <Text style={styles.statLabel}>Total Bookings</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.completed_bookings}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{activeBookings}</Text>
            <Text style={styles.statLabel}>Active (Pending/Confirmed)</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.cancelled_bookings}</Text>
            <Text style={styles.statLabel}>Cancelled</Text>
          </View>
        </View>
        <View style={styles.statsGridSecondary}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.today_appointments}</Text>
            <Text style={styles.statLabel}>Today&apos;s Bookings</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.upcoming_appointments}</Text>
            <Text style={styles.statLabel}>Upcoming</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, styles.revenueNumber]}>
              {formatCurrency(stats.today_revenue)}
            </Text>
            <Text style={styles.statLabel}>Today&apos;s Revenue</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, styles.revenueNumber]}>
              {formatCurrency(stats.total_revenue)}
            </Text>
            <Text style={styles.statLabel}>Lifetime Revenue</Text>
          </View>
        </View>
      </Card>
    );
  };

  const renderUpcomingAppointments = () => {
    if (!dashboardData?.upcoming_appointments?.length) {
      return (
        <Card style={styles.appointmentsCard}>
          <Text style={styles.cardTitle}>Upcoming Appointments</Text>
          <Text style={styles.emptyText}>No upcoming appointments</Text>
        </Card>
      );
    }

    return (
      <Card style={styles.appointmentsCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Upcoming Appointments</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Appointments')}
            style={styles.viewAllButton}
          >
            <Text style={styles.viewAllText}>View All</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
          </TouchableOpacity>
        </View>
        
        {dashboardData.upcoming_appointments.slice(0, 3).map((appointment) => (
          <View key={appointment.appointment_id} style={styles.appointmentItem}>
            <View style={styles.appointmentMain}>
              <Avatar
                uri={appointment.customer_image}
                label={`${appointment.first_name || ''} ${appointment.last_name || ''}`.trim()}
                size={48}
                style={styles.appointmentAvatar}
              />
              <View style={styles.appointmentInfo}>
                <Text style={styles.appointmentService}>
                  {appointment.service_name}
                </Text>
                <Text style={styles.appointmentCustomer}>
                  {appointment.first_name} {appointment.last_name}
                </Text>
                <Text style={styles.appointmentTime}>
                  {formatDateTime(appointment.start_time, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </Text>
              </View>
            </View>
            <View style={styles.appointmentPrice}>
              <Text style={styles.priceText}>
                {formatCurrency(appointment.price)}
              </Text>
              <View style={[
                styles.statusBadge,
                styles[`status${appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}`]
              ]}>
                <Text style={styles.statusText}>
                  {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </Card>
    );
  };

  const renderQuickActions = () => (
    <Card style={styles.actionsCard}>
      <Text style={styles.cardTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('ServicesTab')}
        >
          <Ionicons name="add-circle" size={32} color={colors.primary} />
          <Text style={styles.actionText}>Add Service</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('AppointmentsTab')}
        >
          <Ionicons name="calendar" size={32} color={colors.primary} />
          <Text style={styles.actionText}>View Calendar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('ProfileTab')}
        >
          <Ionicons name="settings" size={32} color={colors.primary} />
          <Text style={styles.actionText}>Settings</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Notifications')}
        >
          <View style={styles.actionIconWrapper}>
            <Ionicons name="notifications" size={32} color={colors.primary} />
            {unreadCount > 0 && (
              <View style={styles.actionBadge}>
                <Text style={styles.actionBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.actionText}>Notifications</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  if (isLoading) {
    return (
      <Screen backgroundColor={colors.background} contentStyle={styles.loadingState}>
        <LoadingSpinner text="Loading dashboard..." />
      </Screen>
    );
  }

  const renderHeader = () => (
    <View style={styles.headerCard}>
      <View style={styles.headerLeft}>
        <TouchableOpacity
          onPress={() => navigation.navigate('ProfileTab')}
          style={styles.logoWrapper}
        >
          {profile?.profile_image_url ? (
            <Image source={{ uri: profile.profile_image_url }} style={styles.logoImage} />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Ionicons name="business-outline" size={22} color={colors.primary} />
            </View>
          )}
        </TouchableOpacity>
        <View>
          <Text style={styles.greeting}>Good day!</Text>
          <Text style={styles.businessName}>
            {profile?.business_name || 'Your Business'}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        onPress={() => navigation.navigate('Notifications')}
        style={styles.notificationButton}
      >
        <Ionicons name="notifications-outline" size={24} color={colors.text} />
        {unreadCount > 0 && (
          <View style={styles.notificationBadge}>
            <Text style={styles.notificationBadgeText}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <Screen backgroundColor={colors.background}>
      <Screen.Scroll
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        <ResponsiveContainer>
          <View style={styles.contentStack}>
            {renderHeader()}
            {renderStatsCard()}
            {renderUpcomingAppointments()}
            {renderQuickActions()}
          </View>
        </ResponsiveContainer>
      </Screen.Scroll>
    </Screen>
  );
};

const styles = StyleSheet.create({
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    width: '100%',
  },
  contentStack: {
    width: '100%',
    gap: spacing.lg,
  },
  headerCard: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoWrapper: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginRight: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  logoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  greeting: {
    fontSize: 16,
    color: colors.textMuted,
  },
  businessName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  notificationButton: {
    padding: 8,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: colors.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: colors.surface,
    fontSize: 10,
    fontWeight: '700',
  },
  statsCard: {
    width: '100%',
  },
  cardTitle: {
    fontFamily: typography.fontFamily,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    marginHorizontal: -spacing.sm,
  },
  statsGridSecondary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    marginTop: spacing.lg,
    marginHorizontal: -spacing.sm,
  },
  statItem: {
    flexBasis: '48%',
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 160,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  statNumber: {
    fontFamily: typography.fontFamily,
    fontSize: 26,
    fontWeight: '700',
    color: colors.primary,
  },
  revenueNumber: {
    color: colors.success,
  },
  statLabel: {
    fontFamily: typography.fontFamily,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  appointmentsCard: {
    width: '100%',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 16,
    color: colors.primary,
    marginRight: spacing.xs,
  },
  appointmentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  appointmentMain: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  appointmentAvatar: {
    marginRight: spacing.md,
  },
  appointmentInfo: {
    flex: 1,
  },
  appointmentService: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  appointmentCustomer: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 2,
  },
  appointmentTime: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 2,
  },
  appointmentPrice: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.success,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  statusPending: {
    backgroundColor: colors.warning,
  },
  statusConfirmed: {
    backgroundColor: colors.success,
  },
  statusCancelled: {
    backgroundColor: colors.danger,
  },
  statusCompleted: {
    backgroundColor: colors.textMuted,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.surface,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  actionsCard: {
    width: '100%',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    marginBottom: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  actionIconWrapper: {
    position: 'relative',
  },
  actionBadge: {
    position: 'absolute',
    top: -6,
    right: -10,
    backgroundColor: colors.danger,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  actionBadgeText: {
    color: colors.surface,
    fontSize: 10,
    fontWeight: '700',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.sm,
  },
});

export default BusinessDashboardScreen;
