import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { Card, Button, Input } from '../../components/common';
import { customerAPI, handleAPIError } from '../../services/api';
import { Screen } from '../../components/layout';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

const FILTER_OPTIONS = Object.freeze([
  { key: 'all', label: 'All', params: {} },
  { key: 'completed', label: 'Completed', params: { status: 'completed' } },
  { key: 'cancelled', label: 'Cancelled', params: { status: 'cancelled' } },
  { key: 'range', label: 'Custom Range', params: {} },
]);

const BookingHistoryScreen = () => {
  const navigation = useNavigation();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });

  const loadHistory = useCallback(async (overrideFilter) => {
    const { params } = overrideFilter || FILTER_OPTIONS.find((f) => f.key === activeFilter) || FILTER_OPTIONS[0];
    const requestParams = { ...params };

    if ((overrideFilter?.key || activeFilter) === 'range') {
      if (dateRange.from) {
        requestParams.from_date = dateRange.from;
      }
      if (dateRange.to) {
        requestParams.to_date = dateRange.to;
      }
    }

    try {
      setLoading(true);
      const response = await customerAPI.getBookingHistory(requestParams);
      setHistory(response.data.data || []);
    } catch (error) {
      setHistory([]);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setLoading(false);
    }
  }, [activeFilter, dateRange.from, dateRange.to]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await loadHistory();
    } catch (error) {
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setRefreshing(false);
    }
  }, [loadHistory]);

  const onFilterPress = (filter) => {
    setActiveFilter(filter.key);
    if (filter.key !== 'range') {
      loadHistory(filter);
    }
  };

  const filteredHistory = useMemo(() => history, [history]);

  const { horizontalGutter, contentMaxWidth } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const boundedContentStyle = useMemo(
    () => [
      styles.boundedContent,
      contentMaxWidth ? { maxWidth: contentMaxWidth } : null,
    ],
    [contentMaxWidth]
  );

  const filtersSectionStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: spacing.lg,
      paddingBottom: spacing.sm,
    }),
    [horizontalGutter]
  );

  const rangeSectionStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: spacing.xs,
      paddingBottom: spacing.md,
    }),
    [horizontalGutter]
  );

  const listContentStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxxl + insets.bottom,
      alignItems: contentMaxWidth ? 'center' : 'stretch',
      flexGrow: filteredHistory.length === 0 ? 1 : undefined,
    }),
    [horizontalGutter, insets.bottom, contentMaxWidth, filteredHistory.length]
  );

  const cardWrapperStyle = useMemo(
    () => [
      styles.cardWrapper,
      contentMaxWidth ? { maxWidth: contentMaxWidth } : null,
    ],
    [contentMaxWidth]
  );

  const emptyStateStyle = useMemo(
    () => [
      styles.emptyState,
      contentMaxWidth ? { maxWidth: contentMaxWidth } : null,
    ],
    [contentMaxWidth]
  );

  const handleRebook = (item) => {
    navigation.navigate('SearchTab', {
      screen: 'Search',
      params: {
        serviceId: item.service_id,
        businessId: item.business_owner_id,
      },
    });
  };

  const renderFilters = () => (
    <View style={filtersSectionStyle}>
      <View style={boundedContentStyle}>
        <View style={styles.filterRow}>
          {FILTER_OPTIONS.map((filter) => (
            <TouchableOpacity
              key={filter.key}
              style={[styles.filterPill, activeFilter === filter.key && styles.filterPillActive]}
              onPress={() => onFilterPress(filter)}
            >
              <Text style={[styles.filterLabel, activeFilter === filter.key && styles.filterLabelActive]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );

  const renderRangeInputs = () => {
    if (activeFilter !== 'range') {
      return null;
    }

    const applyRange = () => {
      if (!dateRange.from && !dateRange.to) {
        return;
      }
      loadHistory({ key: 'range', params: {} });
    };

    return (
      <View style={rangeSectionStyle}>
        <View style={[boundedContentStyle, styles.rangeContainer]}>
          <Input
            label="From"
            placeholder="YYYY-MM-DD"
            value={dateRange.from}
            onChangeText={(text) => setDateRange((prev) => ({ ...prev, from: text }))}
          />
          <Input
            label="To"
            placeholder="YYYY-MM-DD"
            value={dateRange.to}
            onChangeText={(text) => setDateRange((prev) => ({ ...prev, to: text }))}
          />
          <Button
            title="Apply"
            size="small"
            onPress={applyRange}
            style={styles.applyButton}
          />
        </View>
      </View>
    );
  };

  const renderItem = ({ item }) => (
    <View style={cardWrapperStyle}>
      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <Text style={styles.serviceName}>{item.service_name}</Text>
            <Text style={styles.businessName}>{item.business_name}</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.statusBadge(item.status)}>
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </Text>
            <Text style={styles.priceText}>{formatCurrency(item.price)}</Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color="#8E8E93" />
          <Text style={styles.detailText}>{formatDate(item.start_time)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="time-outline" size={16} color="#8E8E93" />
          <Text style={styles.detailText}>{formatTimeRange(item.start_time, item.end_time)}</Text>
        </View>

        <View style={styles.actionsRow}>
          <Button
            title="Book Again"
            size="small"
            onPress={() => handleRebook(item)}
          />
        </View>
      </Card>
    </View>
  );

  if (loading) {
    return (
      <Screen backgroundColor="#F2F2F7" contentStyle={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </Screen>
    );
  }

  return (
    <Screen backgroundColor="#F2F2F7">
      {renderFilters()}
      {renderRangeInputs()}
      <FlatList
        data={filteredHistory}
        renderItem={renderItem}
        keyExtractor={(item) => item.appointment_id}
        contentContainerStyle={
          filteredHistory.length === 0
            ? [styles.emptyContainer, listContentStyle]
            : [styles.listContent, listContentStyle]
        }
        ListEmptyComponent={
          <View style={emptyStateStyle}>
            <Ionicons name="time-outline" size={56} color="#C7C7CC" />
            <Text style={styles.emptyTitle}>No booking history yet</Text>
            <Text style={styles.emptyText}>
              Once you start booking services, they will show up here for easy reference.
            </Text>
            <Button
              title="Browse Services"
              onPress={() => navigation.navigate('SearchTab')}
            />
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
};

const formatDate = (isoString) => {
  return formatDateTime(isoString, { dateStyle: 'full', fallback: 'Unknown' });
};

const formatTimeRange = (start, end) => {
  if (!start || !end) return 'Time not available';
  const startTime = formatDateTime(start, { timeStyle: 'short', fallback: '' });
  const endTime = formatDateTime(end, { timeStyle: 'short', fallback: '' });
  if (!startTime || !endTime) {
    return 'Time not available';
  }
  return `${startTime} - ${endTime}`;
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boundedContent: {
    width: '100%',
    alignSelf: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    gap: 8,
    width: '100%',
  },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#E5E5EA',
  },
  filterPillActive: {
    backgroundColor: '#007AFF',
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#636366',
  },
  filterLabelActive: {
    color: '#FFFFFF',
  },
  rangeContainer: {
    width: '100%',
    gap: 12,
  },
  applyButton: {
    alignSelf: 'flex-start',
  },
  listContent: {
    width: '100%',
    gap: 16,
  },
  emptyContainer: {
    flexGrow: 1,
    width: '100%',
    justifyContent: 'center',
  },
  cardWrapper: {
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
    marginRight: 12,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  serviceName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  businessName: {
    fontSize: 14,
    color: '#8E8E93',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginTop: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    fontSize: 14,
    color: '#8E8E93',
    marginLeft: 8,
  },
  actionsRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  emptyState: {
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
  statusBadge: (status) => ({
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    color: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: status === 'completed'
      ? '#34C759'
      : status === 'cancelled'
        ? '#FF3B30'
        : '#8E8E93',
  }),
});

export default BookingHistoryScreen;
