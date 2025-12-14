import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { Card, Button, EmptyState, LoadingSpinner, Avatar } from '../../components/common';
import { Screen } from '../../components/layout';
import { colors, spacing, typography, radii } from '../../theme';
import { customerAPI, handleAPIError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDuration } from '../../utils/formatters';

const FavoriteServicesScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const isCustomer = user?.role === 'customer';
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const loadFavorites = useCallback(async () => {
    if (!isCustomer) {
      setFavorites([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const response = await customerAPI.getFavorites();
      setFavorites(response.data.data || []);
    } catch (error) {
      if (error.response?.status === 403) {
        setFavorites([]);
      } else {
        Alert.alert('Error', handleAPIError(error));
      }
    } finally {
      setLoading(false);
    }
  }, [isCustomer]);

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites])
  );

  const onRefresh = useCallback(async () => {
    if (!isCustomer) {
      setRefreshing(false);
      return;
    }
    try {
      setRefreshing(true);
      const response = await customerAPI.getFavorites();
      setFavorites(response.data.data || []);
    } catch (error) {
      if (error.response?.status === 403) {
        setFavorites([]);
      } else {
        Alert.alert('Error', handleAPIError(error));
      }
    } finally {
      setRefreshing(false);
    }
  }, [isCustomer]);

  const handleRemove = async (serviceId) => {
    if (!isCustomer) {
      Alert.alert('Unavailable', 'Only customer accounts can manage favorite services.');
      return;
    }
    try {
      setRemovingId(serviceId);
      await customerAPI.removeFavorite(serviceId);
      const response = await customerAPI.getFavorites();
      setFavorites(response.data.data || []);
    } catch (error) {
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setRemovingId(null);
    }
  };

  const handleBook = (service) => {
    navigation.navigate('SearchTab', {
      serviceId: service.service_id,
      categoryId: undefined,
      businessId: service.business_owner_id,
    });
  };

  const renderFavorite = ({ item }) => {
    const isRemoving = removingId === item.service_id;

    return (
      <Card style={styles.card}>
        <View style={styles.serviceHeader}>
          {item.image_url ? (
            <Image source={{ uri: item.image_url }} style={styles.serviceImage} />
          ) : (
            <View style={styles.serviceImagePlaceholder}>
              <Ionicons name="image-outline" size={28} color={colors.textMuted} />
            </View>
          )}
          <View style={styles.infoCol}>
            <View style={styles.headerRow}>
              <View style={styles.nameColumn}>
                <Text style={styles.serviceName}>{item.name}</Text>
                <View style={styles.businessRow}>
                  <Avatar
                    uri={item.business_profile_image_url}
                    label={item.business_name}
                    size={36}
                    style={styles.businessAvatar}
                  />
                  <Text style={styles.businessName}>{item.business_name}</Text>
                </View>
              </View>
              <Text style={styles.priceText}>{formatCurrency(item.price)}</Text>
            </View>

            {item.description ? (
              <Text style={styles.description} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={16} color={colors.textMuted} />
                <Text style={styles.metaText}>{formatDuration(item.duration_minutes)}</Text>
              </View>
              {item.business_contact_info ? (
                <View style={styles.metaItem}>
                  <Ionicons name="call-outline" size={16} color={colors.textMuted} />
                  <Text style={styles.metaText}>{item.business_contact_info}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Button
            title="Book"
            size="small"
            onPress={() => handleBook(item)}
            style={styles.actionButton}
          />
          <Button
            title={isRemoving ? 'Removing...' : 'Remove'}
            variant="outline"
            size="small"
            loading={isRemoving}
            disabled={isRemoving}
            onPress={() => handleRemove(item.service_id)}
            style={[styles.actionButton, styles.removeButton]}
            textStyle={{ color: colors.danger }}
          />
        </View>
      </Card>
    );
  };

  const renderListHeader = () => (
    <View style={styles.listHeader}>
      <Text style={styles.listTitle}>Saved services</Text>
      <Text style={styles.listSubtitle}>
        {favorites.length
          ? `You have ${favorites.length} favorite ${favorites.length === 1 ? 'service' : 'services'} ready to book.`
          : 'Save services you love to access them quickly when you are ready to book.'}
      </Text>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyWrapper}>
      <EmptyState
        icon="heart-outline"
        title="No favorites yet"
        description="Save services you love to access them quickly when you are ready to book."
      >
        <Button
          title="Browse services"
          onPress={() => navigation.navigate('SearchTab')}
          icon={<Ionicons name="search-outline" size={18} color={colors.textOnPrimary} />}
        />
      </EmptyState>
    </View>
  );

  if (!isCustomer) {
    return (
      <Screen>
        <View style={styles.emptyWrapper}>
          <EmptyState
            icon="alert-circle-outline"
            title="Customers only"
            description="Favorite services are available when signed in with a customer account."
          />
        </View>
      </Screen>
    );
  }

  if (loading) {
    return (
      <Screen contentStyle={styles.loadingContainer}>
        <LoadingSpinner text="Loading favorites..." />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={favorites}
        renderItem={renderFavorite}
        keyExtractor={(item) => `${item.favorite_id}`}
        contentContainerStyle={
          favorites.length === 0 ? styles.emptyContainer : styles.listContainer
        }
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  listContainer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  emptyContainer: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
    paddingBottom: spacing.xxxl,
  },
  listHeader: {
    paddingVertical: spacing.lg,
  },
  listTitle: {
    ...typography.heading,
  },
  listSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  card: {
    padding: spacing.lg,
  },
  serviceHeader: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
  },
  serviceImage: {
    width: 88,
    height: 88,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    marginRight: spacing.md,
  },
  serviceImagePlaceholder: {
    width: 88,
    height: 88,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  infoCol: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  nameColumn: {
    flex: 1,
    marginRight: spacing.md,
  },
  serviceName: {
    ...typography.title,
    marginBottom: spacing.xs,
  },
  businessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  businessName: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginLeft: 0,
  },
  businessAvatar: {
    marginRight: spacing.sm,
  },
  priceText: {
    ...typography.title,
    color: colors.primary,
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.md,
  },
  actionButton: {
    flexShrink: 0,
  },
  removeButton: {
    borderColor: colors.danger,
  },
  emptyWrapper: {
    paddingVertical: spacing.xxxl,
  },
});

export default FavoriteServicesScreen;
