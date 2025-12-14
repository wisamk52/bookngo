import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { Card, LoadingSpinner, Button, Avatar } from '../../components/common';
import { businessOwnerAPI, handleAPIError } from '../../services/api';
import { formatCurrency, formatDateTime, formatDuration } from '../../utils/formatters';
import { Screen, ResponsiveContainer } from '../../components/layout';

const AppointmentsScreen = () => {
  const navigation = useNavigation();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [updatingStatus, setUpdatingStatus] = useState(null);

  const filters = [
    { key: 'all', label: 'All', status: null },
    { key: 'pending', label: 'Pending', status: 'pending' },
    { key: 'confirmed', label: 'Confirmed', status: 'confirmed' },
    { key: 'completed', label: 'Completed', status: 'completed' },
    { key: 'cancelled', label: 'Cancelled', status: 'cancelled' },
  ];

  const loadAppointments = useCallback(async () => {
    try {
      const params = {};
      const filter = filters.find(f => f.key === selectedFilter);
      if (filter?.status) {
        params.status = filter.status;
      }

      const response = await businessOwnerAPI.getAppointments(params);
      setAppointments(response.data.data);
    } catch (error) {
      console.error('Error loading appointments:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, [selectedFilter]);

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
    }, [loadAppointments])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAppointments();
    setRefreshing(false);
  }, [loadAppointments]);

  const updateAppointmentStatus = async (appointmentId, newStatus) => {
    try {
      setUpdatingStatus(appointmentId);
      await businessOwnerAPI.updateAppointmentStatus(appointmentId, newStatus);
      
      // Update local state
      setAppointments(prev => 
        prev.map(apt => 
          apt.appointment_id === appointmentId 
            ? { ...apt, status: newStatus }
            : apt
        )
      );

      Alert.alert('Success', `Appointment ${newStatus} successfully`);
    } catch (error) {
      console.error('Error updating appointment:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleStatusChange = (appointment, newStatus) => {
    const statusMessages = {
      confirmed: 'confirm this appointment',
      completed: 'mark this appointment as completed',
      cancelled: 'cancel this appointment',
    };

    Alert.alert(
      'Update Appointment',
      `Are you sure you want to ${statusMessages[newStatus]}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => updateAppointmentStatus(appointment.appointment_id, newStatus),
        },
      ]
    );
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#FF9500';
      case 'confirmed': return '#34C759';
      case 'completed': return '#8E8E93';
      case 'cancelled': return '#FF3B30';
      default: return '#8E8E93';
    }
  };

  const getAvailableActions = (status) => {
    switch (status) {
      case 'pending':
        return [
          { key: 'confirmed', label: 'Confirm', color: '#34C759' },
          { key: 'cancelled', label: 'Cancel', color: '#FF3B30' },
        ];
      case 'confirmed':
        return [
          { key: 'completed', label: 'Complete', color: '#8E8E93' },
          { key: 'cancelled', label: 'Cancel', color: '#FF3B30' },
        ];
      default:
        return [];
    }
  };

  const renderFilterTabs = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.filterContainer}
      contentContainerStyle={styles.filterContent}
    >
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
    </ScrollView>
  );

  const renderAppointmentCard = ({ item: appointment }) => {
    const actions = getAvailableActions(appointment.status);
    const isUpdating = updatingStatus === appointment.appointment_id;

    return (
      <Card style={styles.appointmentCard}>
        <View style={styles.appointmentHeader}>
          <View style={styles.headerLeft}>
            <Avatar
              uri={appointment.customer_image}
              label={`${appointment.first_name || ''} ${appointment.last_name || ''}`.trim()}
              size={48}
              style={styles.appointmentAvatar}
            />
            <View style={styles.appointmentInfo}>
              <Text style={styles.serviceName}>{appointment.service_name}</Text>
              <Text style={styles.customerName}>
                {appointment.first_name} {appointment.last_name}
              </Text>
              <View style={styles.timeInfo}>
                <Ionicons name="calendar-outline" size={16} color="#8E8E93" />
                <Text style={styles.timeText}>
                  {formatDateTime(appointment.start_time, { dateStyle: 'medium' })}{' '}
                  at {formatDateTime(appointment.start_time, { timeStyle: 'short' })}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.appointmentMeta}>
            <Text style={styles.priceText}>
              {formatCurrency(appointment.price)}
            </Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(appointment.status) },
              ]}
            >
              <Text style={styles.statusText}>
                {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
              </Text>
            </View>
          </View>
        </View>

        {appointment.duration_minutes && (
          <View style={styles.durationInfo}>
            <Ionicons name="time-outline" size={16} color="#8E8E93" />
            <Text style={styles.durationText}>
              {formatDuration(appointment.duration_minutes, { fallback: 'Duration not set' })}
            </Text>
          </View>
        )}

        {(appointment.customer_user_id || actions.length > 0) && (
          <View style={styles.actionsContainer}>
            {appointment.customer_user_id && (
              <Button
                title="Message Customer"
                size="small"
                onPress={() =>
                  navigation.navigate('Chat', {
                    otherUser: {
                      user_id: appointment.customer_user_id,
                      name: `${appointment.first_name} ${appointment.last_name}`.trim(),
                    },
                  })
                }
                style={styles.messageButton}
              />
            )}
            {actions.map((action) => (
              <Button
                key={action.key}
                title={action.label}
                variant="outline"
                size="small"
                onPress={() => handleStatusChange(appointment, action.key)}
                disabled={isUpdating}
                loading={isUpdating}
                style={[
                  styles.actionButton,
                  { borderColor: action.color },
                ]}
                textStyle={{ color: action.color }}
              />
            ))}
          </View>
        )}
      </Card>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="calendar-outline" size={64} color="#8E8E93" />
      <Text style={styles.emptyTitle}>No Appointments</Text>
      <Text style={styles.emptyText}>
        {selectedFilter === 'all' 
          ? 'You don\'t have any appointments yet'
          : `No ${selectedFilter} appointments found`
        }
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <Screen backgroundColor="#F2F2F7" contentStyle={styles.loadingContainer}>
        <LoadingSpinner text="Loading appointments..." />
      </Screen>
    );
  }

  const renderListHeader = () => (
    <ResponsiveContainer includeBottomSpacing={false}>
      <View style={styles.listHeader}>
        <Text style={styles.headerTitle}>Appointments</Text>
      </View>
      {renderFilterTabs()}
    </ResponsiveContainer>
  );

  return (
    <Screen backgroundColor="#F2F2F7">
      <Screen.FlatList
        data={appointments}
        renderItem={renderAppointmentCard}
        keyExtractor={(item) => item.appointment_id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listHeader: {
    width: '100%',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1C1C1E',
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  filterContent: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    flexGrow: 1,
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  appointmentAvatar: {
    marginRight: 12,
  },
  appointmentInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 16,
    color: '#8E8E93',
    marginBottom: 8,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 14,
    color: '#8E8E93',
    marginLeft: 6,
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
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  durationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  durationText: {
    fontSize: 14,
    color: '#8E8E93',
    marginLeft: 6,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 12,
  },
  messageButton: {
    paddingHorizontal: 16,
    marginRight: 8,
  },
  actionButton: {
    paddingHorizontal: 16,
  },
  emptyState: {
    flex: 1,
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
  },
});

export default AppointmentsScreen;
