import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Modal,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { Card, LoadingSpinner, Button, Input } from '../../components/common';
import { Screen } from '../../components/layout';
import { customerAPI, businessRatingAPI, handleAPIError } from '../../services/api';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

const categorizeAppointments = (appointments = []) => {
  const toTimestamp = (value) => {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
  };

  const now = Date.now();
  const all = [...appointments].sort(
    (a, b) => toTimestamp(b.start_time) - toTimestamp(a.start_time)
  );

  const upcoming = [];
  const past = [];
  const cancelled = [];

  all.forEach((appointment) => {
    const appointmentStart = toTimestamp(appointment.start_time);
    if (appointment.status === 'cancelled') {
      cancelled.push(appointment);
      return;
    }

    if (appointmentStart >= now && appointment.status !== 'completed') {
      upcoming.push(appointment);
    } else {
      past.push(appointment);
    }
  });

  upcoming.sort((a, b) => toTimestamp(a.start_time) - toTimestamp(b.start_time));
  past.sort((a, b) => toTimestamp(b.start_time) - toTimestamp(a.start_time));
  cancelled.sort((a, b) => toTimestamp(b.start_time) - toTimestamp(a.start_time));

  return {
    all,
    upcoming,
    past,
    cancelled,
  };
};

const BookingsScreen = () => {
  const navigation = useNavigation();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('upcoming');
  const [cancellingId, setCancellingId] = useState(null);
  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [ratingTarget, setRatingTarget] = useState(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);

  const filters = [
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'past', label: 'Past' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: 'all', label: 'All' },
  ];

  const loadAppointments = useCallback(async ({ showLoader = true } = {}) => {
    if (showLoader) {
      setIsLoading(true);
    }

    try {
      const response = await customerAPI.getAppointments({ limit: 100 });
      setAppointments(response.data?.data ?? []);
    } catch (error) {
      console.error('Error loading appointments:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
    }, [loadAppointments])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAppointments({ showLoader: false });
    setRefreshing(false);
  };

  const handleCancelAppointment = (appointment) => {
    Alert.alert(
      'Cancel Appointment',
      `Are you sure you want to cancel your appointment for ${appointment.service_name}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => cancelAppointment(appointment.appointment_id),
        },
      ]
    );
  };

  const cancelAppointment = async (appointmentId) => {
    try {
      setCancellingId(appointmentId);
      await customerAPI.cancelAppointment(appointmentId);
      
      // Update local state
      setAppointments(prev =>
        prev.map(apt =>
          apt.appointment_id === appointmentId
            ? { ...apt, status: 'cancelled' }
            : apt
        )
      );

      Alert.alert('Success', 'Appointment cancelled successfully');
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setCancellingId(null);
    }
  };

  const openRatingModal = (appointment) => {
    const parsedRating = appointment.user_rating ? Number(appointment.user_rating) : 0;

    setRatingTarget({
      businessOwnerId: appointment.business_owner_id,
      appointmentId: appointment.appointment_id,
      businessName: appointment.business_name,
    });
    setRatingValue(parsedRating > 0 ? parsedRating : 5);
    setRatingComment(appointment.user_rating_comment || '');
    setRatingModalVisible(true);
  };

  const closeRatingModal = () => {
    setRatingModalVisible(false);
    setRatingTarget(null);
    setRatingSubmitting(false);
  };

  const submitRating = async () => {
    if (!ratingTarget?.businessOwnerId) {
      return;
    }

    if (!ratingValue || ratingValue < 1) {
      Alert.alert('Rating required', 'Please select at least 1 star.');
      return;
    }

    try {
      setRatingSubmitting(true);

      const payload = {
        rating: ratingValue,
        comment: ratingComment?.trim() || undefined,
      };

      const response = await businessRatingAPI.submit(ratingTarget.businessOwnerId, payload);
      const summary = response.data?.data;

      setAppointments((prev) => prev.map((appointment) =>
        appointment.appointment_id === ratingTarget.appointmentId
          ? {
              ...appointment,
              user_rating: summary?.user_rating ?? ratingValue,
              user_rating_comment: payload.comment || null,
              user_rating_updated_at: new Date().toISOString(),
            }
          : appointment
      ));

      Alert.alert('Thank you!', 'Your rating has been saved.');
      closeRatingModal();
    } catch (error) {
      console.error('Error submitting rating:', error);
      Alert.alert('Error', handleAPIError(error));
      setRatingSubmitting(false);
    }
  };

  const categorizedAppointments = useMemo(
    () => categorizeAppointments(appointments),
    [appointments]
  );

  const currentAppointments = categorizedAppointments[selectedFilter] ?? [];

  const {
    horizontalGutter,
    contentMaxWidth,
    isTablet,
    isDesktop,
    sectionSpacing,
  } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const boundedContentStyle = useMemo(
    () => [
      styles.boundedContent,
      contentMaxWidth ? { maxWidth: contentMaxWidth } : null,
    ],
    [contentMaxWidth]
  );

  const filterSpacingStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: isTablet || isDesktop ? sectionSpacing : spacing.xl,
    }),
    [horizontalGutter, isDesktop, isTablet, sectionSpacing]
  );

  const listContentStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxxl + insets.bottom,
      alignItems: contentMaxWidth ? 'center' : 'stretch',
      flexGrow: currentAppointments.length === 0 ? 1 : undefined,
    }),
    [horizontalGutter, insets.bottom, contentMaxWidth, currentAppointments.length]
  );

  const cardWrapperStyle = useMemo(
    () => [
      styles.cardWrapper,
      contentMaxWidth ? { maxWidth: contentMaxWidth } : null,
    ],
    [contentMaxWidth]
  );

  const emptyStateWrapperStyle = useMemo(
    () => [
      styles.emptyState,
      contentMaxWidth ? { maxWidth: contentMaxWidth } : null,
    ],
    [contentMaxWidth]
  );

  const formatDate = (value) => formatDateTime(value, { dateStyle: 'full' });

  const formatTime = (value) => formatDateTime(value, { timeStyle: 'short' });

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#FF9500';
      case 'confirmed': return '#34C759';
      case 'completed': return '#8E8E93';
      case 'cancelled': return '#FF3B30';
      default: return '#8E8E93';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return 'time-outline';
      case 'confirmed': return 'checkmark-circle-outline';
      case 'completed': return 'checkmark-done-outline';
      case 'cancelled': return 'close-circle-outline';
      default: return 'help-circle-outline';
    }
  };

  const isUpcoming = (appointment) => {
    const appointmentDate = new Date(appointment.start_time);
    const now = new Date();
    return appointmentDate > now && (appointment.status === 'confirmed' || appointment.status === 'pending');
  };

  const canCancel = (appointment) => {
    return isUpcoming(appointment) && appointment.status !== 'cancelled';
  };

  const renderFilterTabs = () => (
    <View style={[styles.filterSurface, filterSpacingStyle]}>
      <View style={boundedContentStyle}>
        <View style={styles.filterTabsRow}>
          {filters.map((filter) => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterTab,
                selectedFilter === filter.key && styles.filterTabActive,
              ]}
              onPress={() => setSelectedFilter(filter.key)}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedFilter === filter.key && styles.filterTextActive,
                ]}
              >
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );

  const renderAppointmentCard = ({ item: appointment }) => {
    const isCancelling = cancellingId === appointment.appointment_id;
    const showCancel = canCancel(appointment);
    const userRating = appointment.user_rating ? Number(appointment.user_rating) : 0;
    const hasUserRating = userRating > 0;

    return (
      <View style={cardWrapperStyle}>
        <Card style={styles.appointmentCard}>
          <View style={styles.appointmentHeader}>
            <View style={styles.appointmentInfo}>
              <Text style={styles.serviceName}>{appointment.service_name}</Text>
              <Text style={styles.businessName}>{appointment.business_name}</Text>
              <View style={styles.appointmentDetails}>
                <View style={styles.detailRow}>
                  <Ionicons name="calendar-outline" size={16} color="#8E8E93" />
                  <Text style={styles.detailText}>
                    {formatDate(appointment.start_time)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Ionicons name="time-outline" size={16} color="#8E8E93" />
                  <Text style={styles.detailText}>
                    {formatTime(appointment.start_time)} - {formatTime(appointment.end_time)}
                  </Text>
                </View>

                {appointment.location && (
                  <View style={styles.detailRow}>
                    <Ionicons name="location-outline" size={16} color="#8E8E93" />
                    <Text style={styles.detailText} numberOfLines={1}>
                      {appointment.location.address || 'Location provided by business'}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.appointmentMeta}>
              <Text style={styles.priceText}>
                {formatCurrency(appointment.price)}
              </Text>

              <View style={styles.statusContainer}>
                <Ionicons
                  name={getStatusIcon(appointment.status)}
                  size={16}
                  color={getStatusColor(appointment.status)}
                />
                <Text
                  style={[
                    styles.statusText,
                    { color: getStatusColor(appointment.status) },
                  ]}
                >
                  {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                </Text>
              </View>
            </View>
          </View>

          {appointment.contact_info && (
            <View style={styles.contactInfo}>
              <Ionicons name="call-outline" size={16} color="#8E8E93" />
              <Text style={styles.contactText}>{appointment.contact_info}</Text>
            </View>
          )}

          {hasUserRating && (
            <View style={styles.ratingSummary}>
              <Ionicons name="star" size={16} color="#FFD700" />
              <Text style={styles.ratingSummaryText}>
                {userRating.toFixed(1)} • Your rating
              </Text>
            </View>
          )}

          {(showCancel || appointment.business_owner_user_id) && (
            <View style={styles.actionsContainer}>
              {appointment.business_owner_user_id && (
                <Button
                  title="Message Provider"
                  size="small"
                  onPress={() =>
                    navigation.navigate('Chat', {
                      otherUser: {
                        user_id: appointment.business_owner_user_id,
                        name: appointment.business_name,
                      },
                    })
                  }
                  style={styles.messageButton}
                />
              )}
              {showCancel && (
                <Button
                  title="Cancel Appointment"
                  variant="outline"
                  size="small"
                  onPress={() => handleCancelAppointment(appointment)}
                  loading={isCancelling}
                  disabled={isCancelling}
                  style={[styles.cancelButton, { borderColor: '#FF3B30' }]}
                  textStyle={{ color: '#FF3B30' }}
                />
              )}
            </View>
          )}

          {appointment.status === 'completed' && (
            <View style={styles.actionsContainer}>
              <Button
                title={hasUserRating ? 'Update Rating' : 'Rate Business'}
                variant="outline"
                size="small"
                onPress={() => openRatingModal(appointment)}
                style={styles.reviewButton}
              />
            </View>
          )}
        </Card>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={emptyStateWrapperStyle}>
      <Ionicons name="calendar-outline" size={64} color="#8E8E93" />
      <Text style={styles.emptyTitle}>No Appointments</Text>
      <Text style={styles.emptyText}>
        {selectedFilter === 'upcoming'
          ? "You don't have any upcoming appointments"
          : selectedFilter === 'past'
          ? "You don't have any past appointments"
          : selectedFilter === 'cancelled'
          ? "You don't have any cancelled appointments"
          : "You don't have any appointments yet"
        }
      </Text>
      {selectedFilter === 'upcoming' && (
        <Button
          title="Find Services"
          onPress={() => navigation.navigate('SearchTab')}
          style={styles.emptyButton}
        />
      )}
    </View>
  );

  const renderRatingModal = () => (
    <Modal
      visible={ratingModalVisible}
      animationType="fade"
      transparent
      onRequestClose={closeRatingModal}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.ratingModalCard}>
          <ScrollView
            contentContainerStyle={styles.ratingModalContent}
            keyboardShouldPersistTaps="always"
            keyboardDismissMode="none"
          >
            <View style={styles.ratingModalHeader}>
              <Text style={styles.ratingModalTitle}>
                {ratingTarget?.businessName || 'Rate Business'}
              </Text>
              <TouchableOpacity onPress={closeRatingModal}>
                <Ionicons name="close" size={24} color="#8E8E93" />
              </TouchableOpacity>
            </View>

            <Text style={styles.ratingModalSubtitle}>Tap to select your rating</Text>

            <View style={styles.ratingStarsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  style={styles.ratingStarButton}
                  onPress={() => setRatingValue(star)}
                >
                  <Ionicons
                    name={ratingValue >= star ? 'star' : 'star-outline'}
                    size={32}
                    color="#FFD700"
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Optional feedback"
              placeholder="Share any additional comments"
              value={ratingComment}
              onChangeText={setRatingComment}
              multiline
              numberOfLines={4}
              autoCapitalize="sentences"
            />

            <View style={styles.ratingModalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={closeRatingModal}
                style={styles.ratingModalButton}
              />
              <Button
                title={ratingSubmitting ? 'Saving...' : 'Submit Rating'}
                onPress={submitRating}
                loading={ratingSubmitting}
                disabled={ratingSubmitting}
                style={styles.ratingModalButton}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  if (isLoading) {
    return (
      <Screen backgroundColor="#F2F2F7" contentStyle={styles.loadingState}>
        <LoadingSpinner text="Loading appointments..." />
      </Screen>
    );
  }

  return (
    <Screen backgroundColor="#F2F2F7">
      {renderFilterTabs()}

      <FlatList
        data={currentAppointments}
        renderItem={renderAppointmentCard}
        keyExtractor={(item) => item.appointment_id}
        contentContainerStyle={[styles.listContainer, listContentStyle]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />

      {renderRatingModal()}
    </Screen>
  );
};

const styles = StyleSheet.create({
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boundedContent: {
    width: '100%',
    alignSelf: 'center',
  },
  filterSurface: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  filterTabsRow: {
    flexDirection: 'row',
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 4,
    backgroundColor: '#F2F2F7',
  },
  filterTabActive: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  listContainer: {
    width: '100%',
  },
  cardWrapper: {
    width: '100%',
    alignSelf: 'center',
  },
  appointmentCard: {
    marginBottom: 16,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  appointmentInfo: {
    flex: 1,
    marginRight: 12,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  businessName: {
    fontSize: 16,
    color: '#8E8E93',
    marginBottom: 12,
  },
  appointmentDetails: {
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 14,
    color: '#8E8E93',
    marginLeft: 8,
    flex: 1,
  },
  appointmentMeta: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#34C759',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  contactText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 8,
  },
  ratingSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  ratingSummaryText: {
    fontSize: 14,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  messageButton: {
    marginRight: 8,
  },
  cancelButton: {
    paddingHorizontal: 16,
  },
  reviewButton: {
    paddingHorizontal: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  ratingModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  ratingModalContent: {
    paddingBottom: 4,
  },
  ratingModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  ratingModalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  ratingModalSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 12,
  },
  ratingStarsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  ratingStarButton: {
    paddingHorizontal: 6,
  },
  ratingModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
  },
  ratingModalButton: {
    minWidth: 140,
    marginLeft: 12,
  },
  emptyState: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1C1C1E',
    marginTop: 20,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  emptyButton: {
    paddingHorizontal: 32,
  },
});

export default BookingsScreen;
