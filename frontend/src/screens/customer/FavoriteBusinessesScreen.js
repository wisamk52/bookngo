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

import { Card, Button, Avatar } from '../../components/common';
import { customerAPI, handleAPIError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Screen } from '../../components/layout';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { spacing } from '../../theme';

const FavoriteBusinessesScreen = () => {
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
      const response = await customerAPI.getFavoriteBusinesses();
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
      const response = await customerAPI.getFavoriteBusinesses();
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

  const handleRemove = async (businessOwnerId) => {
    if (!isCustomer) {
      Alert.alert('Unavailable', 'Only customer accounts can manage favorites.');
      return;
    }
    try {
      setRemovingId(businessOwnerId);
      await customerAPI.removeFavoriteBusiness(businessOwnerId);
      const response = await customerAPI.getFavoriteBusinesses();
      setFavorites(response.data.data || []);
    } catch (error) {
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setRemovingId(null);
    }
  };

  const handleView = (favorite) => {
    navigation.navigate('SearchTab', {
      businessId: favorite.business_owner_id,
      categoryId: undefined,
      serviceId: undefined,
    });
  };

  const { horizontalGutter, contentMaxWidth } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const listContentStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxxl + insets.bottom,
      alignItems: contentMaxWidth ? 'center' : 'stretch',
      flexGrow: favorites.length === 0 ? 1 : undefined,
    }),
    [horizontalGutter, insets.bottom, contentMaxWidth, favorites.length]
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

  const renderFavorite = ({ item }) => {
    const isRemoving = removingId === item.business_owner_id;
    const ratingValue = typeof item.rating === 'number' ? item.rating : parseFloat(item.rating || 0);
    const ratingCount = Number.isFinite(item.rating_count) ? item.rating_count : Number(item.rating_count || 0);

    return (
      <View style={cardWrapperStyle}>
        <Card style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.headerInfo}>
              <Avatar
                uri={item.profile_image_url}
                label={item.business_name}
                size={56}
                style={styles.avatar}
              />
              <View style={styles.infoCol}>
                <Text style={styles.businessName}>{item.business_name}</Text>
                {item.category_name ? (
                  <Text style={styles.categoryText}>{item.category_name}</Text>
                ) : null}
              </View>
            </View>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={18} color="#FFD700" />
              <Text style={styles.ratingText}>{ratingValue ? ratingValue.toFixed(1) : '0.0'}</Text>
              <Text style={styles.ratingCount}>({ratingCount})</Text>
            </View>
          </View>

          {renderContactInfo(item)}

          <View style={styles.actionsRow}>
            <Button
              title="View Business"
              size="small"
              onPress={() => handleView(item)}
              style={styles.actionButton}
            />
            <Button
              title={isRemoving ? 'Removing...' : 'Remove'}
              variant="outline"
              size="small"
              loading={isRemoving}
              disabled={isRemoving}
              onPress={() => handleRemove(item.business_owner_id)}
              style={[styles.actionButton, styles.removeButton]}
              textStyle={{ color: '#FF3B30' }}
            />
          </View>
        </Card>
      </View>
    );
  };

  const renderContactInfo = (favorite) => {
    const contactPieces = [];

    if (favorite.contact_info) {
      contactPieces.push({
        icon: 'call-outline',
        text: favorite.contact_info,
      });
    }

    const locationText = formatLocation(favorite.location);
    if (locationText) {
      contactPieces.push({
        icon: 'location-outline',
        text: locationText,
      });
    }

    if (contactPieces.length === 0) {
      return null;
    }

    return (
      <View style={styles.metaRow}>
        {contactPieces.map((item, index) => (
          <View key={`${item.icon}-${index}`} style={styles.metaItem}>
            <Ionicons name={item.icon} size={16} color="#8E8E93" />
            <Text style={styles.metaText}>{item.text}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={emptyStateStyle}>
      <Ionicons name="business-outline" size={56} color="#C7C7CC" />
      <Text style={styles.emptyTitle}>No favorite businesses yet</Text>
      <Text style={styles.emptyText}>
        Save businesses you love so you can return to them quickly when you are ready to book.
      </Text>
      <Button
        title="Browse Businesses"
        onPress={() => navigation.navigate('SearchTab')}
        style={styles.browseButton}
      />
    </View>
  );

  if (!isCustomer) {
    return (
      <Screen backgroundColor="#F2F2F7" contentStyle={styles.loadingContainer}>
        <View style={emptyStateStyle}>
          <Ionicons name="alert-circle-outline" size={56} color="#C7C7CC" />
          <Text style={styles.emptyTitle}>Customers Only</Text>
          <Text style={styles.emptyText}>
            Favorite businesses are available when signed in with a customer account.
          </Text>
        </View>
      </Screen>
    );
  }

  if (loading) {
    return (
      <Screen backgroundColor="#F2F2F7" contentStyle={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </Screen>
    );
  }

  return (
    <Screen backgroundColor="#F2F2F7">
      <FlatList
        data={favorites}
        renderItem={renderFavorite}
        keyExtractor={(item) => `${item.favorite_id}`}
        contentContainerStyle={
          favorites.length === 0
            ? [styles.emptyContainer, listContentStyle]
            : [styles.listContainer, listContentStyle]
        }
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      />
    </Screen>
  );
};

const formatLocation = (location) => {
  if (!location) {
    return null;
  }

  if (typeof location === 'string') {
    return location;
  }

  if (typeof location === 'object') {
    const { address, city, state } = location;
    if (address) {
      return address;
    }
    if (city && state) {
      return `${city}, ${state}`;
    }
    if (city) {
      return city;
    }
    if (state) {
      return state;
    }
  }

  return null;
};

const styles = StyleSheet.create({
  listContainer: {
    width: '100%',
    gap: 16,
  },
  emptyContainer: {
    flexGrow: 1,
    width: '100%',
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrapper: {
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  avatar: {
    marginRight: 16,
  },
  infoCol: {
    flex: 1,
  },
  businessName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  categoryText: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
    marginLeft: 6,
  },
  ratingCount: {
    fontSize: 14,
    color: '#8E8E93',
    marginLeft: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 14,
    color: '#8E8E93',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  actionButton: {
    minWidth: 140,
  },
  removeButton: {
    borderColor: '#FF3B30',
  },
  emptyState: {
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1C1C1E',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  browseButton: {
    minWidth: 180,
  },
});

export default FavoriteBusinessesScreen;
