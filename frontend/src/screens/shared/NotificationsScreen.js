import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { Button, Card, EmptyState, LoadingSpinner } from '../../components/common';
import { Screen, TopBar } from '../../components/layout';
import { notificationAPI, handleAPIError } from '../../services/api';
import { colors, spacing, typography, radii } from '../../theme';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';

const getNotificationVisual = (type) => {
  switch (type) {
    case 'booking_confirmation':
    case 'new_booking':
      return {
        icon: 'calendar-outline',
        color: colors.success,
        tint: 'rgba(22, 163, 74, 0.12)',
      };
    case 'booking_cancelled':
      return {
        icon: 'close-circle-outline',
        color: colors.danger,
        tint: 'rgba(220, 38, 38, 0.12)',
      };
    case 'booking_reminder':
      return {
        icon: 'alarm-outline',
        color: colors.warning,
        tint: 'rgba(245, 158, 11, 0.14)',
      };
    case 'payment_received':
      return {
        icon: 'card-outline',
        color: colors.primary,
        tint: 'rgba(37, 99, 235, 0.12)',
      };
    default:
      return {
        icon: 'notifications-outline',
        color: colors.info,
        tint: 'rgba(14, 165, 233, 0.14)',
      };
  }
};

const NotificationsScreen = ({ navigation }) => {
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  const {
    horizontalGutter,
    verticalSpacing,
    contentMaxWidth,
  } = useResponsiveLayout();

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

  const loadNotifications = useCallback(async () => {
    try {
      const response = await notificationAPI.getAll({ limit: 50 });
      setNotifications(Array.isArray(response.data?.data) ? response.data.data : []);
    } catch (error) {
      console.error('Error loading notifications:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, [loadNotifications]);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const markAsRead = useCallback(async (notificationId) => {
    try {
      await notificationAPI.markAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((notification) =>
          notification.notification_id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      setMarkingAllRead(true);
      await notificationAPI.markAllAsRead();
      setNotifications((prev) =>
        prev.map((notification) => ({ ...notification, is_read: true }))
      );
    } catch (error) {
      console.error('Error marking all as read:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setMarkingAllRead(false);
    }
  }, []);

  const deleteNotification = useCallback(async (notificationId) => {
    try {
      await notificationAPI.delete(notificationId);
      setNotifications((prev) =>
        prev.filter((notification) => notification.notification_id !== notificationId)
      );
    } catch (error) {
      console.error('Error deleting notification:', error);
      Alert.alert('Error', handleAPIError(error));
    }
  }, []);

  const handleDelete = useCallback(
    (notification) => {
      Alert.alert(
        'Delete Notification',
        'Are you sure you want to delete this notification?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deleteNotification(notification.notification_id),
          },
        ]
      );
    },
    [deleteNotification]
  );

  const formatDate = useCallback((dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - date) / (1000 * 60));
      return diffInMinutes <= 1 ? 'Just now' : `${diffInMinutes}m ago`;
    }
    if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    }
    if (diffInHours < 48) {
      return 'Yesterday';
    }
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.is_read).length,
    [notifications]
  );

  const renderNotificationCard = useCallback(
    (notification) => {
      const { icon, color, tint } = getNotificationVisual(notification.type);
      const isUnread = !notification.is_read;

      return (
        <Card
          variant="elevated"
          key={notification.notification_id}
          onPress={
            isUnread ? () => markAsRead(notification.notification_id) : undefined
          }
          style={[
            styles.notificationCard,
            isUnread && styles.notificationCardUnread,
          ]}
        >
          <View style={styles.notificationRow}>
            <View style={[styles.iconContainer, { backgroundColor: tint }]}>
              <Ionicons name={icon} size={20} color={color} />
            </View>
            <View style={styles.notificationContent}>
              <Text
                style={[
                  styles.notificationMessage,
                  isUnread && styles.notificationMessageUnread,
                ]}
              >
                {notification.message}
              </Text>
              <View style={styles.notificationMeta}>
                <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                <Text style={styles.notificationTime}>
                  {formatDate(notification.created_at)}
                </Text>
              </View>
            </View>
            <Pressable
              style={styles.deleteButton}
              onPress={(event) => {
                event.stopPropagation();
                handleDelete(notification);
              }}
              hitSlop={spacing.xs}
            >
              <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
            </Pressable>
          </View>
          {isUnread ? (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>New</Text>
            </View>
          ) : null}
        </Card>
      );
    },
    [formatDate, handleDelete, markAsRead]
  );

  return (
    <Screen backgroundColor={colors.background}>
      <TopBar
        title="Notifications"
        subtitle={unreadCount ? `${unreadCount} unread` : 'You are all caught up'}
        onBackPress={() => navigation.goBack()}
        rightAction={
          unreadCount
            ? (
              <Button
                title="Mark all read"
                size="small"
                variant="ghost"
                onPress={markAllAsRead}
                loading={markingAllRead}
              />
            )
            : null
        }
      />

      {isLoading ? (
        <View style={styles.loadingState}>
          <LoadingSpinner text="Loading notifications..." />
        </View>
      ) : (
        <Screen.Scroll
          contentContainerStyle={[styles.scrollContent, scrollContentStyle]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
        >
          <View style={[styles.contentWrapper, contentWrapperStyle]}>
            {notifications.length ? (
              notifications.map(renderNotificationCard)
            ) : (
              <EmptyState
                icon="notifications-outline"
                title="No Notifications"
                description="You're all caught up! New notifications will land here."
              />
            )}
          </View>
        </Screen.Scroll>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    width: '100%',
  },
  contentWrapper: {
    width: '100%',
    alignSelf: 'center',
  },
  notificationCard: {
    marginBottom: spacing.lg,
  },
  notificationCardUnread: {
    borderWidth: 1,
    borderColor: colors.primaryMuted,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  notificationContent: {
    flex: 1,
  },
  notificationMessage: {
    ...typography.body,
    fontWeight: '500',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  notificationMessageUnread: {
    color: colors.text,
    fontWeight: '600',
  },
  notificationMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationTime: {
    ...typography.caption,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  deleteButton: {
    padding: spacing.xs,
    marginLeft: spacing.sm,
  },
  unreadBadge: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 1.5,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryMuted,
  },
  unreadBadgeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
});

export default NotificationsScreen;
