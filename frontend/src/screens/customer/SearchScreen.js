import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import {
  Card,
  LoadingSpinner,
  Button,
  Input,
  EmptyState,
  SectionHeader,
  SegmentedControl,
  Avatar,
} from '../../components/common';
import { Screen, ResponsiveContainer } from '../../components/layout';
import {
  serviceAPI, 
  businessOwnerAPI, 
  categoryAPI, 
  appointmentAPI,
  customerAPI,
  handleAPIError 
} from '../../services/api';
import { colors, spacing, typography, radii, elevation } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { formatCurrency, formatDuration, formatTime } from '../../utils/formatters';

const normalizeDate = (input) => {
  const date = input instanceof Date ? new Date(input) : new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const formatDateForApi = (date) => {
  if (!(date instanceof Date)) {
    return '';
  }
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDateForDisplay = (date) => {
  if (!(date instanceof Date)) {
    return 'Select date';
  }

  return date.toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const SearchScreen = ({ navigation, route }) => {
  const { user } = useAuth();
  const isCustomer = user?.role === 'customer';
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  const [bookingModalVisible, setBookingModalVisible] = useState(false);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedDateObj, setSelectedDateObj] = useState(() => normalizeDate(new Date()));
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [favoriteServiceIds, setFavoriteServiceIds] = useState(new Set());
  const [favoriteBusinessIds, setFavoriteBusinessIds] = useState(new Set());
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [priceRange, setPriceRange] = useState({ min: null, max: null });
  const [minRating, setMinRating] = useState(null);
  const [activeTab, setActiveTab] = useState('services');
  const [servicesModalVisible, setServicesModalVisible] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [businessServices, setBusinessServices] = useState([]);
  const [businessServicesLoading, setBusinessServicesLoading] = useState(false);
  const [bookingDatePickerVisible, setBookingDatePickerVisible] = useState(false);
  const [activeBusinessId, setActiveBusinessId] = useState(null);
  const [activeBusinessInfo, setActiveBusinessInfo] = useState(null);
  const {
    isSmallPhone,
    isCompactPhone,
    isTablet,
    isDesktop,
  } = useResponsiveLayout();
  const isWideLayout = isTablet || isDesktop;

  const searchHeaderSpacingStyle = useMemo(
    () => ({
      padding: isWideLayout ? spacing.xxxl : isSmallPhone ? spacing.lg : spacing.xl,
      marginTop: isWideLayout ? spacing.xxxl : spacing.xxl,
    }),
    [isSmallPhone, isWideLayout]
  );

  const searchTitleResponsiveStyle = useMemo(
    () => ({
      fontSize: isWideLayout ? 28 : isSmallPhone ? 20 : 24,
      lineHeight: isWideLayout ? 34 : isSmallPhone ? 26 : undefined,
      textAlign: isWideLayout ? 'center' : 'left',
    }),
    [isSmallPhone, isWideLayout]
  );

  const searchSubtitleResponsiveStyle = useMemo(
    () => ({
      textAlign: isWideLayout ? 'center' : 'left',
      fontSize: isSmallPhone ? 14 : undefined,
      lineHeight: isSmallPhone ? 20 : undefined,
      alignSelf: isWideLayout ? 'center' : 'auto',
      maxWidth: isWideLayout ? 680 : undefined,
    }),
    [isSmallPhone, isWideLayout]
  );

  const searchActionsResponsiveStyle = useMemo(
    () => {
      if (isCompactPhone) {
        return { justifyContent: 'flex-start', marginTop: spacing.sm };
      }
      if (isWideLayout) {
        return { justifyContent: 'center' };
      }
      return null;
    },
    [isCompactPhone, isWideLayout]
  );

  const resultControlsResponsiveStyle = useMemo(
    () =>
      isCompactPhone
        ? { flexDirection: 'column', alignItems: 'stretch' }
        : null,
    [isCompactPhone]
  );

  const favoritesToggleResponsiveStyle = useMemo(
    () => {
      if (isCompactPhone) {
        return { marginTop: spacing.sm, alignSelf: 'flex-start' };
      }
      if (isWideLayout) {
        return { marginLeft: spacing.lg };
      }
      return null;
    },
    [isCompactPhone, isWideLayout]
  );

  const categoryScrollResponsiveStyle = useMemo(
    () => (isCompactPhone ? { paddingHorizontal: spacing.xs } : null),
    [isCompactPhone]
  );

  const categoryChipResponsiveStyle = useMemo(
    () => (isCompactPhone ? { paddingHorizontal: spacing.md, marginRight: spacing.sm } : null),
    [isCompactPhone]
  );

  const clearActiveBusiness = useCallback(() => {
    setActiveBusinessId(null);
    setActiveBusinessInfo(null);
  }, []);

  const latestSearchRequestRef = useRef(0);
  const searchInputRef = useRef(null);

  const groupedBusinesses = useMemo(() => {
    const groups = new Map();
    businesses.forEach((biz) => {
      const key = biz.category_name || 'Other';
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(biz);
    });
    return Array.from(groups.entries()).map(([category, items]) => ({
      category,
      items,
    }));
  }, [businesses]);

  const handleSearchChange = useCallback(
    (value, options = {}) => {
      setSearchQuery(value);

      if (!value) {
        clearActiveBusiness();
      } else if (!options.preserveActiveBusiness) {
        if (activeBusinessId && activeBusinessInfo?.business_name) {
          const normalizedValue = value.trim().toLowerCase();
          const normalizedBusiness = activeBusinessInfo.business_name
            .trim()
            .toLowerCase();

          if (!normalizedValue.startsWith(normalizedBusiness)) {
            clearActiveBusiness();
          }
        }
      }
    },
    [activeBusinessId, activeBusinessInfo, clearActiveBusiness]
  );

  const handleFilterApply = useCallback(
    (nextFilters) => {
      if (!nextFilters) return;
      setSearchQuery(nextFilters.query ?? '');
      setShowFavoritesOnly(Boolean(nextFilters.showFavorites));

      if (Object.prototype.hasOwnProperty.call(nextFilters, 'categoryId')) {
        setSelectedCategory(nextFilters.categoryId ?? null);
      }

      const normalizedMinPrice =
        typeof nextFilters.minPrice === 'number' && Number.isFinite(nextFilters.minPrice)
          ? nextFilters.minPrice
          : null;
      const normalizedMaxPrice =
        typeof nextFilters.maxPrice === 'number' && Number.isFinite(nextFilters.maxPrice)
          ? nextFilters.maxPrice
          : null;
      setPriceRange({ min: normalizedMinPrice, max: normalizedMaxPrice });

      const normalizedMinRating =
        typeof nextFilters.minRating === 'number' && Number.isFinite(nextFilters.minRating)
          ? nextFilters.minRating
          : null;
      setMinRating(normalizedMinRating);

      if (!nextFilters.query) {
        clearActiveBusiness();
      }
    },
    [clearActiveBusiness]
  );

  const openFilters = useCallback(() => {
    navigation.navigate('SearchFilters', {
      filters: {
        query: searchQuery,
        minPrice: priceRange.min,
        maxPrice: priceRange.max,
        minRating,
        showFavorites: showFavoritesOnly,
      },
    });
  }, [navigation, priceRange.max, priceRange.min, minRating, searchQuery, showFavoritesOnly]);

  // Get initial filters from navigation params
  const { categoryId, serviceId, businessId, initialQuery } = route.params || {};

  const loadFavoriteServices = useCallback(async () => {
    if (!isCustomer) {
      setFavoriteServiceIds(new Set());
      return;
    }
    try {
      const response = await customerAPI.getFavorites();
      const ids = new Set((response.data.data || []).map((fav) => fav.service_id));
      setFavoriteServiceIds(ids);
    } catch (error) {
      if (error.response?.status !== 403) {
        console.error('Error loading favorites:', error);
      } else {
        setFavoriteServiceIds(new Set());
      }
    }
  }, [isCustomer]);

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

  const loadCategories = useCallback(async () => {
    try {
      const response = await categoryAPI.getAll();
      setCategories(response.data.data);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    try {
      await loadCategories();
      if (isCustomer) {
        await Promise.all([loadFavoriteServices(), loadFavoriteBusinesses()]);
      } else {
        setFavoriteServiceIds(new Set());
        setFavoriteBusinessIds(new Set());
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isCustomer, loadCategories, loadFavoriteBusinesses, loadFavoriteServices]);

  const focusBusinessById = useCallback(async (id) => {
    try {
      const response = await businessOwnerAPI.getPublicProfile(id);
      const business = response.data?.data?.business_owner;

      if (business?.business_name) {
        handleSearchChange(business.business_name, {
          preserveActiveBusiness: true,
        });
      }

      if (business?.category_id) {
        setSelectedCategory(business.category_id);
      }

      if (business?.business_owner_id) {
        setActiveBusinessId(business.business_owner_id);
        setActiveBusinessInfo(business);
      }
    } catch (error) {
      console.error('Error focusing business:', error);
    }
  }, [handleSearchChange]);

  const filtersUpdatedAt = route.params?.filtersUpdatedAt;
  const appliedFilters = route.params?.appliedFilters;

  useEffect(() => {
    if (!filtersUpdatedAt || !appliedFilters) {
      return;
    }

    handleFilterApply(appliedFilters);
    navigation.setParams({ filtersUpdatedAt: undefined, appliedFilters: undefined });
  }, [appliedFilters, filtersUpdatedAt, handleFilterApply, navigation]);

  useFocusEffect(
    useCallback(() => {
      loadInitialData();
    }, [loadInitialData])
  );

  useEffect(() => {
    if (categoryId) {
      setSelectedCategory(categoryId);
    }
  }, [categoryId]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      clearActiveBusiness();
    }
  }, [searchQuery, clearActiveBusiness]);

  useEffect(() => {
    if (businessId) {
      focusBusinessById(businessId);
    }
  }, [businessId, focusBusinessById]);

  useEffect(() => {
    if (typeof initialQuery === 'string') {
      setSearchQuery(initialQuery);
      setActiveTab('services');
    }
  }, [initialQuery]);

  useEffect(() => {
    if (!serviceId) {
      return;
    }

    let isMounted = true;

    const preselectServiceForRebook = async () => {
      try {
        const response = await serviceAPI.getById(serviceId);
        const fetchedService = response.data?.data;

        if (!fetchedService) {
          throw new Error('Service not found');
        }

        if (!isMounted) {
          return;
        }

        const normalizedDate = normalizeDate(new Date());
        setSelectedService(fetchedService);
        setSelectedSlot(null);
        setSelectedDateObj(normalizedDate);
        setActiveTab('services');
        setBookingDatePickerVisible(false);
        setBookingModalVisible(true);

        if (fetchedService.business_owner_id) {
          setActiveBusinessId(fetchedService.business_owner_id);
          setActiveBusinessInfo((prev) => ({
            ...(prev || {}),
            business_owner_id: fetchedService.business_owner_id,
            business_name: fetchedService.business_name || prev?.business_name,
            profile_image_url:
              fetchedService.business_profile_image_url || prev?.profile_image_url,
            contact_info: fetchedService.contact_info || prev?.contact_info,
          }));
        }

        await loadAvailableSlots(fetchedService.service_id, normalizedDate);
      } catch (error) {
        if (isMounted) {
          console.error('Error preparing service for booking:', error);
          Alert.alert(
            'Service unavailable',
            'We could not load this service for booking. Please try another option.'
          );
        }
      } finally {
        if (isMounted) {
          navigation.setParams({
            serviceId: undefined,
            businessId: undefined,
          });
        }
      }
    };

    preselectServiceForRebook();

    return () => {
      isMounted = false;
    };
  }, [serviceId, navigation, loadAvailableSlots]);

  useEffect(() => {
    let isCancelled = false;

    const runSearch = async () => {
      try {
        setSearchLoading(true);
        setSearchError(null);
        const trimmedQuery = searchQuery.trim();

        const serviceParams = { limit: 50 };
        if (selectedCategory) {
          serviceParams.category_id = selectedCategory;
        }

        if (activeBusinessId) {
          serviceParams.business_owner_id = activeBusinessId;
          if (trimmedQuery) {
            serviceParams.service_name = trimmedQuery;
          }
        } else if (trimmedQuery) {
          serviceParams.service_name = trimmedQuery;
        }
        if (typeof priceRange.min === 'number' && Number.isFinite(priceRange.min)) {
          serviceParams.min_price = priceRange.min;
        }
        if (typeof priceRange.max === 'number' && Number.isFinite(priceRange.max)) {
          serviceParams.max_price = priceRange.max;
        }
        if (typeof minRating === 'number' && Number.isFinite(minRating)) {
          serviceParams.min_rating = minRating;
        }

        const businessParams = { limit: 50 };
        if (selectedCategory) {
          businessParams.category_id = selectedCategory;
        }
        if (trimmedQuery) {
          businessParams.business_name = trimmedQuery;
        }

        const requestId = Date.now();
        latestSearchRequestRef.current = requestId;

        const [servicesResponse, businessesResponse] = await Promise.all([
          serviceAPI.search(serviceParams),
          businessOwnerAPI.search(businessParams),
        ]);

        if (isCancelled || latestSearchRequestRef.current !== requestId) {
          return;
        }

        let servicesData = Array.isArray(servicesResponse.data?.data)
          ? servicesResponse.data.data
          : [];

        let businessesData = Array.isArray(businessesResponse.data?.data)
          ? businessesResponse.data.data
          : [];

        if (showFavoritesOnly) {
          servicesData = servicesData.filter((service) =>
            favoriteServiceIds.has(service.service_id)
          );
          businessesData = businessesData.filter((biz) =>
            favoriteBusinessIds.has(biz.business_owner_id)
          );
        }

        setServices(servicesData);
        setBusinesses(businessesData);

        if (activeBusinessId) {
          const refreshedActive = businessesData.find(
            (biz) => biz.business_owner_id === activeBusinessId
          );

          if (refreshedActive) {
            setActiveBusinessInfo(refreshedActive);
          } else {
            clearActiveBusiness();
          }
        } else if (trimmedQuery) {
          const exactMatch = businessesData.find(
            (biz) => biz.business_name?.toLowerCase() === trimmedQuery.toLowerCase()
          );

          if (exactMatch) {
            setActiveBusinessId(exactMatch.business_owner_id);
            setActiveBusinessInfo(exactMatch);
          }
        }
      } catch (error) {
        if (!isCancelled) {
          console.error('Error performing search:', error);
          setSearchError(handleAPIError(error));
        }
      } finally {
        if (!isCancelled) {
          setSearchLoading(false);
        }
      }
    };

    runSearch();

    return () => {
      isCancelled = true;
    };
  }, [
    searchQuery,
    selectedCategory,
    activeBusinessId,
    clearActiveBusiness,
    showFavoritesOnly,
    favoriteServiceIds,
    favoriteBusinessIds,
    priceRange.min,
    priceRange.max,
    minRating,
  ]);

  const loadAvailableSlots = useCallback(async (serviceIdValue, dateValue) => {
    const normalizedDate = (() => {
      if (!dateValue) {
        return '';
      }
      if (dateValue instanceof Date) {
        return formatDateForApi(dateValue);
      }
      if (typeof dateValue === 'string') {
        return dateValue.trim();
      }
      return '';
    })();

    const isValidDate = /^\d{4}-\d{2}-\d{2}$/.test(normalizedDate);

    if (!isValidDate) {
      // Avoid firing the request until we have a full YYYY-MM-DD string.
      setAvailableSlots([]);
      return;
    }

    try {
      const response = await appointmentAPI.getAvailableSlots(serviceIdValue, normalizedDate);

      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Unable to load availability');
      }

      const slots = response.data.data?.available_slots;
      setAvailableSlots(Array.isArray(slots) ? slots : []);
    } catch (error) {
      console.error('Error loading available slots:', error);
      Alert.alert('Error', 'Failed to load available time slots');
      setAvailableSlots([]);
    }
  }, []);

  const handleServicePress = async (service) => {
    setSelectedService(service);
    setSelectedSlot(null);
    setBookingModalVisible(true);
    setBookingDatePickerVisible(false);
    await loadAvailableSlots(service.service_id, selectedDateObj);
  };

  const handleBookingDateSelection = async (date) => {
    if (!(date instanceof Date)) {
      return;
    }

    const normalized = normalizeDate(date);
    setSelectedDateObj(normalized);
    setSelectedSlot(null);

    if (selectedService) {
      await loadAvailableSlots(selectedService.service_id, normalized);
    }
  };

  const openBookingDatePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: selectedDateObj || normalizeDate(new Date()),
        mode: 'date',
        is24Hour: true,
        onChange: (event, date) => {
          if (event.type === 'set' && date) {
            handleBookingDateSelection(date);
          }
        },
      });
    } else {
      setBookingDatePickerVisible(true);
    }
  };

  const closeBookingDatePicker = () => {
    setBookingDatePickerVisible(false);
  };

  const handleBooking = async () => {
    if (!selectedSlot) {
      Alert.alert('Error', 'Please select a time slot');
      return;
    }

    try {
      setBookingLoading(true);
      
      const bookingData = {
        service_id: selectedService.service_id,
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time,
      };

      await appointmentAPI.create(bookingData);
      
      Alert.alert(
        'Booking Successful',
        'Your appointment has been booked successfully!',
        [
          {
            text: 'OK',
            onPress: () => {
              setBookingModalVisible(false);
              setBookingDatePickerVisible(false);
              navigation.navigate('BookingsTab');
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error creating booking:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setBookingLoading(false);
    }
  };

  const formatLocation = (location) => {
    if (!location) {
      return null;
    }

    if (typeof location === 'string') {
      return location;
    }

    if (typeof location === 'object') {
      if (location.address) {
        return location.address;
      }

      const locationParts = [location.city, location.state, location.country]
        .filter((part) => Boolean(part))
        .join(', ');

      return locationParts || null;
    }

    return null;
  };

  const ServiceListCard = ({
    service,
    isFavorite = false,
    onFavoriteToggle,
    onPress,
    fallbackBusinessName,
  }) => {
    const businessName = service.business_name || fallbackBusinessName || null;
    const businessAvatarUri =
      service.business_profile_image_url || service.business_image || null;
    const durationMinutes = Number(service.duration_minutes);
    const durationText = Number.isFinite(durationMinutes)
      ? formatDuration(durationMinutes)
      : 'Duration not specified';
    const locationText = formatLocation(service.location) || 'Location not specified';

    return (
      <Card
        style={[styles.serviceCard, isCompactPhone && styles.serviceCardCompact]}
        onPress={onPress}
      >
        <View style={[styles.serviceHeader, isCompactPhone && styles.serviceHeaderCompact]}>
          <View style={[styles.serviceMain, isCompactPhone && styles.serviceMainCompact]}>
            {service.image_url ? (
              <Image
                source={{ uri: service.image_url }}
                style={[styles.serviceImage, isCompactPhone && styles.serviceImageCompact]}
              />
            ) : (
              <View style={[styles.serviceImagePlaceholder, isCompactPhone && styles.serviceImageCompact]}>
                <Ionicons name="image-outline" size={28} color={colors.textMuted} />
              </View>
            )}
            <View style={[styles.serviceInfo, isCompactPhone && styles.serviceInfoCompact]}>
              <Text style={[styles.serviceName, isCompactPhone && styles.serviceNameCompact]}>{service.name}</Text>
              {businessName && (
                <View style={styles.serviceBusinessRow}>
                  <Avatar
                    uri={businessAvatarUri}
                    label={businessName}
                    size={32}
                    style={styles.serviceBusinessAvatar}
                  />
                  <Text style={[styles.businessName, styles.serviceBusinessName]}>{businessName}</Text>
                </View>
              )}
              {service.description && (
                <Text style={styles.serviceDescription} numberOfLines={2}>
                  {service.description}
                </Text>
              )}
            </View>
          </View>
          <View style={[styles.serviceMeta, isCompactPhone && styles.serviceMetaCompact]}>
            <Text style={styles.servicePrice}>{formatCurrency(service.price)}</Text>
            <View style={styles.serviceRating}>
              <Ionicons name="star" size={16} color={colors.warning} />
              <Text style={styles.ratingText}>
                {typeof service.rating === 'number'
                  ? service.rating.toFixed(1)
                  : '5.0'}
              </Text>
            </View>
            {onFavoriteToggle && (
              <TouchableOpacity
                style={[styles.favoriteButton, isCompactPhone && styles.favoriteButtonCompact]}
                onPress={onFavoriteToggle}
              >
                <Ionicons
                  name={isFavorite ? 'heart' : 'heart-outline'}
                  size={22}
                color={isFavorite ? colors.danger : colors.textMuted}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={[styles.serviceDetails, isCompactPhone && styles.serviceDetailsCompact]}>
          <View style={[styles.detailItem, isCompactPhone && styles.detailItemCompact]}>
            <Ionicons name="time-outline" size={16} color={colors.textMuted} />
            <Text style={styles.detailText}>{durationText}</Text>
          </View>
          <View style={[styles.detailItem, isCompactPhone && styles.detailItemCompact]}>
            <Ionicons name="location-outline" size={16} color={colors.textMuted} />
            <Text style={styles.detailText}>{locationText}</Text>
          </View>
        </View>
      </Card>
    );
  };

  const renderSearchHeader = () => (
    <Card
      variant="elevated"
      padding="large"
      style={[
        styles.searchHeaderCard,
        searchHeaderSpacingStyle,
        isWideLayout && styles.searchHeaderWide,
      ]}
    >
      <View style={styles.searchBadge}>
        <Ionicons name="compass-outline" size={18} color={colors.primary} />
        <Text style={styles.searchBadgeText}>Marketplace</Text>
      </View>
      <Text style={[styles.searchTitle, searchTitleResponsiveStyle]}>
        Find your next appointment
      </Text>
      <Text
        style={[
          styles.searchSubtitle,
          searchSubtitleResponsiveStyle,
        ]}
      >
        Search services or connect with businesses. Fine-tune results anytime with filters.
      </Text>
      <Input
        placeholder="Search services or businesses"
        value={searchQuery}
        onChangeText={handleSearchChange}
        style={styles.searchInput}
        inputStyle={styles.searchInputField}
        leftIcon={<Ionicons name="search-outline" size={18} color={colors.textMuted} />}
        rightIcon={
          searchQuery ? (
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          ) : null
        }
        onRightIconPress={() => handleSearchChange('', { preserveActiveBusiness: false })}
        returnKeyType="search"
        autoCapitalize="none"
        ref={searchInputRef}
      />
      <View style={[styles.searchActions, searchActionsResponsiveStyle]}>
        <TouchableOpacity
          style={[styles.filterButton, showFavoritesOnly && styles.filterButtonActive]}
          onPress={openFilters}
          accessibilityRole="button"
        >
          <Ionicons
            name="funnel-outline"
            size={18}
            color={showFavoritesOnly ? colors.textOnPrimary : colors.primary}
          />
          <Text
            style={[styles.filterButtonText, showFavoritesOnly && styles.filterButtonTextActive]}
          >
            Filters
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.searchHighlights}>
        <View style={styles.searchHighlightPill}>
          <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
          <Text style={styles.searchHighlightText}>Verified providers</Text>
        </View>
        <View style={styles.searchHighlightPill}>
          <Ionicons name="flash-outline" size={16} color={colors.accent} />
          <Text style={styles.searchHighlightText}>Instant bookings available</Text>
        </View>
        <View style={styles.searchHighlightPill}>
          <Ionicons name="heart-outline" size={16} color={colors.danger} />
          <Text style={styles.searchHighlightText}>Saved favorites shortcut</Text>
        </View>
      </View>
    </Card>
  );


  const renderCategoryFilter = () => (
    <View style={styles.categoryFilter}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"
        contentContainerStyle={[styles.categoryScrollContent, categoryScrollResponsiveStyle]}
      >
        <TouchableOpacity
          style={[
            styles.categoryChip,
            categoryChipResponsiveStyle,
            !selectedCategory && styles.categoryChipActive,
          ]}
          onPress={() => {
            setSelectedCategory(null);
            clearActiveBusiness();
          }}
        >
          <Ionicons
            name={!selectedCategory ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={!selectedCategory ? colors.textOnPrimary : colors.primary}
          />
          <Text
            style={[
              styles.categoryChipText,
              !selectedCategory && styles.categoryChipTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        
        {categories.map((category) => (
          <TouchableOpacity
            key={category.category_id}
            style={[
              styles.categoryChip,
              categoryChipResponsiveStyle,
              selectedCategory === category.category_id && styles.categoryChipActive,
            ]}
            onPress={() => {
              setSelectedCategory(category.category_id);
              clearActiveBusiness();
            }}
          >
            <Ionicons
              name={selectedCategory === category.category_id ? 'checkmark-circle' : 'ellipse-outline'}
              size={16}
              color={selectedCategory === category.category_id ? colors.textOnPrimary : colors.primary}
            />
            <Text
              style={[
                styles.categoryChipText,
                selectedCategory === category.category_id && styles.categoryChipTextActive,
              ]}
            >
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderResultControls = () => {
    const segments = [
      {
        value: 'services',
        label: `Services (${services.length})`,
        icon: 'cut-outline',
      },
      {
        value: 'businesses',
        label: `Businesses (${businesses.length})`,
        icon: 'briefcase-outline',
      },
    ];

    return (
      <View style={[styles.resultControls, resultControlsResponsiveStyle]}>
        <SegmentedControl
          segments={segments}
          value={activeTab}
          onChange={setActiveTab}
          size={isCompactPhone ? 'small' : 'medium'}
          fullWidth={isCompactPhone}
          style={[
            styles.tabGroup,
            isWideLayout && styles.tabGroupWide,
            isCompactPhone && styles.tabGroupStacked,
          ]}
        />
        <TouchableOpacity
          style={[
            styles.favoritesToggle,
            showFavoritesOnly && styles.favoritesToggleActive,
            favoritesToggleResponsiveStyle,
          ]}
          onPress={() => setShowFavoritesOnly((prev) => !prev)}
          accessibilityRole="button"
        >
          <Ionicons
            name={showFavoritesOnly ? 'heart' : 'heart-outline'}
            size={16}
            color={showFavoritesOnly ? colors.textOnPrimary : colors.primary}
          />
          <Text
            style={[
              styles.favoritesToggleText,
              showFavoritesOnly && styles.favoritesToggleTextActive,
            ]}
          >
            Favorites
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const toggleServiceFavorite = async (service) => {
    if (!isCustomer) {
      Alert.alert('Customers only', 'You need a customer account to favorite services.');
      return;
    }
    const serviceId = service.service_id;
    const isFavorite = favoriteServiceIds.has(serviceId);

    try {
      if (isFavorite) {
        await customerAPI.removeFavorite(serviceId);
        setFavoriteServiceIds((prev) => {
          const next = new Set(prev);
          next.delete(serviceId);
          return next;
        });
      } else {
        await customerAPI.addFavorite(serviceId);
        setFavoriteServiceIds((prev) => {
          const next = new Set(prev);
          next.add(serviceId);
          return next;
        });
      }
    } catch (error) {
      Alert.alert('Error', handleAPIError(error));
    }
  };

  const renderServiceCard = ({ item: service }) => {
    const isFavorite = favoriteServiceIds.has(service.service_id);

    return (
      <ServiceListCard
        service={service}
        isFavorite={isFavorite}
        onFavoriteToggle={() => toggleServiceFavorite(service)}
        onPress={() => handleServicePress(service)}
      />
    );
  };

  const toggleBusinessFavorite = async (business) => {
    if (!isCustomer) {
      Alert.alert('Customers only', 'You need a customer account to favorite businesses.');
      return;
    }
    const businessOwnerId = business.business_owner_id;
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
      Alert.alert('Error', handleAPIError(error));
    }
  };

  const closeServicesModal = useCallback(() => {
    setServicesModalVisible(false);
    setBusinessServices([]);
    setSelectedBusiness(null);
    setBusinessServicesLoading(false);
  }, []);

  const handleViewServices = useCallback(async (business) => {
    setSelectedBusiness(business);
    if (business.business_name) {
      handleSearchChange(business.business_name, {
        preserveActiveBusiness: true,
      });
    }
    setActiveBusinessId(business.business_owner_id);
    setActiveBusinessInfo(business);
    setServicesModalVisible(true);
    setBusinessServices([]);
    setBusinessServicesLoading(true);

    try {
      const response = await serviceAPI.getByBusinessOwner(
        business.business_owner_id
      );

      const payload = response.data?.data || {};

      if (payload.business) {
        setSelectedBusiness((prev) => ({
          ...(prev || {}),
          ...payload.business,
        }));
        setActiveBusinessInfo(payload.business);
      }

      setBusinessServices(
        Array.isArray(payload.services) ? payload.services : []
      );
    } catch (error) {
      console.error('Error loading business services:', error);
      Alert.alert('Error', handleAPIError(error), [
        { text: 'OK', onPress: closeServicesModal },
      ]);
    } finally {
      setBusinessServicesLoading(false);
    }
  }, [closeServicesModal, handleSearchChange]);

  const renderBusinessCard = (business) => {
    const isFavorite = favoriteBusinessIds.has(business.business_owner_id);
    const isActive = activeBusinessId === business.business_owner_id;
    const avatarSize = isCompactPhone ? 40 : 48;

    return (
      <Card
        style={[
          styles.businessCard,
          isActive && styles.businessCardActive,
          isCompactPhone && styles.businessCardCompact,
        ]}
      >
        <View style={[styles.businessHeader, isCompactPhone && styles.businessHeaderCompact]}>
          <View style={[styles.businessHeaderMain, isCompactPhone && styles.businessHeaderMainCompact]}>
            <Avatar
              uri={business.profile_image_url}
              label={business.business_name}
              size={avatarSize}
              style={styles.businessCardAvatar}
            />
            <View style={[styles.businessInfo, isCompactPhone && styles.businessInfoCompact]}>
              <Text style={[styles.businessName, isCompactPhone && styles.businessNameCompact]}>
                {business.business_name}
              </Text>
              <Text style={styles.businessCategory}>{business.category_name}</Text>
              {business.description && (
                <Text style={styles.businessDescription} numberOfLines={2}>
                  {business.description}
                </Text>
              )}
            </View>
          </View>
          <View style={[styles.businessMeta, isCompactPhone && styles.businessMetaCompact]}>
            <View style={[styles.businessRating, isCompactPhone && styles.businessRatingCompact]}>
              <Ionicons name="star" size={16} color={colors.warning} />
              <Text style={styles.ratingText}>
                {typeof business.rating === 'number' ? business.rating.toFixed(1) : '5.0'}
              </Text>
              {business.rating_count !== undefined && business.rating_count !== null && (
                <Text style={styles.ratingCountText}>
                  ({Number(business.rating_count) || 0})
                </Text>
              )}
            </View>
            <TouchableOpacity
              style={[styles.businessFavoriteButton, isCompactPhone && styles.businessFavoriteButtonCompact]}
              onPress={() => toggleBusinessFavorite(business)}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={22}
                color={isFavorite ? colors.danger : colors.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewServicesButton, isCompactPhone && styles.viewServicesButtonCompact]}
              onPress={() => handleViewServices(business)}
            >
              <Text style={styles.viewServicesText}>View Services</Text>
            </TouchableOpacity>
          </View>
        </View>
        {isActive && (
          <View style={styles.activeBusinessFlag}>
            <Ionicons
              name="checkmark-circle"
              size={16}
              color={colors.primary}
              style={styles.activeBusinessFlagIcon}
            />
            <Text style={styles.activeBusinessFlagText}>Showing services</Text>
            <TouchableOpacity onPress={clearActiveBusiness} accessibilityRole="button">
              <Text style={styles.clearBusinessText}>Clear</Text>
            </TouchableOpacity>
          </View>
        )}
      </Card>
    );
  };

  const handleServiceSelectionFromModal = async (service) => {
    const businessName = service.business_name || selectedBusiness?.business_name;
    closeServicesModal();
    await handleServicePress({
      ...service,
      business_name: businessName,
    });
  };

  const renderBusinessServicesModal = () => (
    <Modal
      visible={servicesModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={closeServicesModal}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={closeServicesModal}>
            <Text style={styles.cancelButton}>Close</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Services</Text>
          <View style={styles.modalHeaderSpacer} />
        </View>

        <ScrollView
          style={styles.modalContent}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
        >
          {selectedBusiness && (
            <Card style={styles.businessSummaryCard}>
              <View style={styles.businessSummaryHeader}>
                <Avatar
                  uri={selectedBusiness.profile_image_url}
                  label={selectedBusiness.business_name}
                  size={56}
                  style={styles.businessSummaryAvatar}
                />
                <View style={styles.businessSummaryTextGroup}>
                  <Text style={styles.businessSummaryName}>
                    {selectedBusiness.business_name}
                  </Text>
                  {selectedBusiness.category_name && (
                    <Text style={styles.businessSummaryCategory}>
                      {selectedBusiness.category_name}
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.businessSummaryMeta}>
                <View style={styles.businessSummaryRow}>
                  <Ionicons name="star" size={16} color={colors.warning} />
                  <Text style={styles.businessSummaryText}>
                    {typeof selectedBusiness.rating === 'number'
                      ? selectedBusiness.rating.toFixed(1)
                      : 'No ratings yet'}
                  </Text>
                  {Number(selectedBusiness?.rating_count) > 0 && (
                    <Text style={styles.ratingCountText}>
                      ({Number(selectedBusiness.rating_count)})
                    </Text>
                  )}
                </View>

                {selectedBusiness.contact_info && (
                  <View style={styles.businessSummaryRow}>
                    <Ionicons name="call-outline" size={16} color={colors.textMuted} />
                    <Text style={styles.businessSummaryText}>
                      {selectedBusiness.contact_info}
                    </Text>
                  </View>
                )}

                {formatLocation(selectedBusiness.location) && (
                  <View style={styles.businessSummaryRow}>
                    <Ionicons name="location-outline" size={16} color={colors.textMuted} />
                    <Text style={styles.businessSummaryText}>
                      {formatLocation(selectedBusiness.location)}
                    </Text>
                  </View>
                )}

                <View style={styles.businessSummaryRow}>
                  <Ionicons name="briefcase-outline" size={16} color={colors.textMuted} />
                  <Text style={styles.businessSummaryText}>
                    {`${businessServices.length} ${
                      businessServices.length === 1 ? 'service' : 'services'
                    }`}
                  </Text>
                </View>
              </View>

              {selectedBusiness.description && (
                <Text style={styles.businessSummaryDescription}>
                  {selectedBusiness.description}
                </Text>
              )}
            </Card>
          )}

          {businessServicesLoading ? (
            <LoadingSpinner text="Loading services..." />
          ) : businessServices.length > 0 ? (
            businessServices.map((service) => (
              <ServiceListCard
                key={service.service_id}
                service={service}
                isFavorite={favoriteServiceIds.has(service.service_id)}
                onFavoriteToggle={() => toggleServiceFavorite(service)}
                onPress={() => handleServiceSelectionFromModal(service)}
                fallbackBusinessName={selectedBusiness?.business_name}
              />
            ))
          ) : (
            <Text style={styles.emptyServicesText}>
              No services available yet.
            </Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  const renderBookingModal = () => (
    <Modal
      visible={bookingModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {
        setBookingModalVisible(false);
        setBookingDatePickerVisible(false);
      }}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity
            onPress={() => {
              setBookingModalVisible(false);
              setBookingDatePickerVisible(false);
            }}
          >
            <Text style={styles.cancelButton}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Book Service</Text>
          <TouchableOpacity onPress={handleBooking} disabled={bookingLoading}>
            <Text style={[styles.bookButton, bookingLoading && styles.disabledButton]}>
              Book
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.modalContent}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
        >
          {selectedService && (
            <Card style={styles.selectedServiceCard}>
              <View style={styles.selectedServiceHeader}>
                {selectedService.image_url ? (
                  <Image
                    source={{ uri: selectedService.image_url }}
                    style={styles.selectedServiceImage}
                  />
                ) : (
                  <View style={styles.selectedServiceImagePlaceholder}>
                    <Ionicons name="image-outline" size={28} color={colors.textMuted} />
                  </View>
                )}
                <View style={styles.selectedServiceInfo}>
                  <Text style={styles.selectedServiceName}>{selectedService.name}</Text>
                  <Text style={styles.selectedBusinessName}>{selectedService.business_name}</Text>
                  <View style={styles.selectedServiceDetails}>
                    <Text style={styles.selectedServicePrice}>
                      {formatCurrency(selectedService.price)}
                    </Text>
                    <Text style={styles.selectedServiceDuration}>
                      {formatDuration(selectedService.duration_minutes)}
                    </Text>
                  </View>
                </View>
              </View>
            </Card>
          )}

          <View style={styles.dateSection}>
            <Text style={styles.sectionTitle}>Select Date</Text>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={openBookingDatePicker}
              activeOpacity={0.7}
            >
              <Ionicons
                name="calendar-outline"
                size={20}
                color={colors.text}
                style={styles.datePickerIcon}
              />
              <Text style={styles.datePickerValue}>
                {formatDateForDisplay(selectedDateObj)}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.slotsSection}>
            <Text style={styles.sectionTitle}>Available Times</Text>
            {Array.isArray(availableSlots) && availableSlots.length > 0 ? (
              <View style={styles.slotsGrid}>
                {availableSlots.map((slot, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.slotButton,
                      selectedSlot === slot && styles.slotButtonSelected,
                    ]}
                    onPress={() => setSelectedSlot(slot)}
                  >
                    <Text
                      style={[
                        styles.slotButtonText,
                        selectedSlot === slot && styles.slotButtonTextSelected,
                      ]}
                    >
                      {formatTime(slot.start_time)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <Text style={styles.noSlotsText}>No available slots for this date</Text>
            )}
          </View>

        </ScrollView>

        {Platform.OS === 'ios' && bookingDatePickerVisible && (
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerContainer}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={closeBookingDatePicker}>
                  <Text style={styles.pickerAction}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedDateObj || normalizeDate(new Date())}
                mode="date"
                display="inline"
                onChange={(_, date) => {
                  if (date) {
                    handleBookingDateSelection(date);
                  }
                }}
                style={styles.picker}
              />
            </View>
          </View>
        )}

        {bookingLoading && (
          <LoadingSpinner overlay text="Booking appointment..." />
        )}
      </SafeAreaView>
    </Modal>
  );

  const renderResults = () => {
    if (searchLoading) {
      return (
        <View style={styles.resultsState}>
          <LoadingSpinner text="Searching..." />
        </View>
      );
    }

    if (searchError) {
      return (
        <View style={styles.resultsState}>
          <Ionicons name="warning-outline" size={48} color={colors.danger} />
          <Text style={styles.emptyTitle}>Search Unavailable</Text>
          <Text style={styles.emptyText}>{searchError}</Text>
        </View>
      );
    }

    if (activeTab === 'services') {
      if (services.length === 0) {
        if (showFavoritesOnly) {
          return (
            <EmptyState
              icon="heart-outline"
              title="No favorite services yet"
              description="Save more services or widen your filters to see matches here."
            >
              <Button
                title="Show all results"
                variant="outline"
                onPress={() => setShowFavoritesOnly(false)}
                icon={<Ionicons name="globe-outline" size={18} color={colors.primary} />}
              />
            </EmptyState>
          );
        }

        return (
          <View style={styles.resultsState}>
            <Ionicons name="search-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No services found</Text>
            <Text style={styles.emptyText}>
              Try different keywords or explore categories above.
            </Text>
          </View>
        );
      }

      return (
        <View style={styles.resultsSection}>
          <SectionHeader
            icon="cut-outline"
            title={`Services (${services.length})`}
            subtitle="Tap a service to check availability"
          />
          <FlatList
            data={services}
            renderItem={renderServiceCard}
            keyExtractor={(item) => item.service_id}
            scrollEnabled={false}
            keyboardShouldPersistTaps="always"
            keyboardDismissMode="none"
            contentContainerStyle={styles.serviceList}
          />
        </View>
      );
    }

    if (businesses.length === 0) {
      if (showFavoritesOnly) {
        return (
          <EmptyState
            icon="heart-circle-outline"
            title="No favorite businesses"
            description="Follow more providers or switch back to all results."
          >
            <Button
              title="Show all businesses"
              variant="outline"
              onPress={() => setShowFavoritesOnly(false)}
              icon={<Ionicons name="globe-outline" size={18} color={colors.primary} />}
            />
          </EmptyState>
        );
      }

      return (
        <View style={styles.resultsState}>
          <Ionicons name="business-outline" size={64} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No businesses found</Text>
          <Text style={styles.emptyText}>
            Adjust your search or pick another category to see more providers.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.resultsSection}>
        <SectionHeader
          icon="briefcase-outline"
          title={`Businesses (${businesses.length})`}
          subtitle="Connect with trusted providers"
        />
        {groupedBusinesses.map(({ category, items }) => (
          <View key={category} style={styles.businessGroup}>
            <View style={styles.businessGroupHeader}>
              <Ionicons name="folder-open-outline" size={16} color={colors.primary} />
              <Text style={styles.businessGroupTitle}>
                {category} ({items.length})
              </Text>
            </View>
            {items.map((business) => (
              <View key={business.business_owner_id} style={styles.businessGroupItem}>
                {renderBusinessCard(business)}
              </View>
            ))}
          </View>
        ))}
      </View>
    );
  };

  if (isLoading) {
    return (
      <Screen contentStyle={styles.loadingState}>
        <LoadingSpinner text="Loading..." />
      </Screen>
    );
  }

  return (
    <Screen>
      <Screen.Scroll contentContainerStyle={styles.scrollContent}>
        <ResponsiveContainer>
          <View style={styles.contentWrapper}>
            {renderSearchHeader()}
            {renderCategoryFilter()}
            {renderResultControls()}
            {renderResults()}
          </View>
        </ResponsiveContainer>
      </Screen.Scroll>
      {renderBusinessServicesModal()}
      {renderBookingModal()}
    </Screen>
  );
};

const styles = StyleSheet.create({
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  scrollContent: {
    width: '100%',
    paddingBottom: spacing.xxxl,
  },
  contentWrapper: {
    width: '100%',
  },
  searchHeaderCard: {
    marginHorizontal: 0,
  },
  searchHeaderWide: {
    alignItems: 'center',
  },
  searchBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  searchBadgeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  searchTitle: {
    ...typography.heading,
    fontSize: 24,
    marginBottom: spacing.xs,
  },
  searchSubtitle: {
    ...typography.bodySmall,
    color: colors.textMuted,
    marginBottom: spacing.lg,
  },
  searchInput: {
    marginBottom: spacing.md,
    width: '100%',
  },
  searchInputField: {
    fontSize: 16,
  },
  searchActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    width: '100%',
    marginBottom: spacing.md,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterButtonText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  filterButtonTextActive: {
    color: colors.textOnPrimary,
  },
  searchHighlights: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.sm,
  },
  searchHighlightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginRight: spacing.sm,
    marginTop: spacing.sm,
  },
  searchHighlightText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  categoryFilter: {
    marginTop: spacing.lg,
  },
  categoryScrollContent: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    marginRight: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  categoryChipTextActive: {
    color: colors.textOnPrimary,
  },
  resultControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  tabGroup: {
    flexShrink: 1,
    minWidth: 0,
    marginRight: spacing.md,
  },
  tabGroupWide: {
    alignSelf: 'center',
  },
  tabGroupStacked: {
    width: '100%',
    marginBottom: spacing.sm,
  },
  favoritesToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  favoritesToggleActive: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  favoritesToggleText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  favoritesToggleTextActive: {
    color: colors.textOnPrimary,
  },
  resultsSection: {
    marginTop: spacing.xl,
  },
  resultsState: {
    marginHorizontal: 0,
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  serviceList: {
    paddingBottom: spacing.xl,
  },
  businessGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  serviceCard: {
    marginBottom: 16,
  },
  serviceCardCompact: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  serviceHeaderCompact: {
    flexDirection: 'column',
  },
  serviceMain: {
    flex: 1,
    flexDirection: 'row',
  },
  serviceMainCompact: {
    flexDirection: 'column',
  },
  serviceInfo: {
    flex: 1,
    marginLeft: 12,
  },
  serviceInfoCompact: {
    marginLeft: 0,
    marginTop: spacing.sm,
  },
  serviceImage: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: colors.surfaceElevated,
  },
  serviceImageCompact: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  serviceImagePlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  serviceNameCompact: {
    fontSize: 16,
    lineHeight: 22,
  },
  serviceBusinessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  serviceBusinessAvatar: {
    marginRight: spacing.xs,
  },
  businessName: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 4,
  },
  businessNameCompact: {
    fontSize: 16,
  },
  serviceBusinessName: {
    marginLeft: spacing.xs,
    marginBottom: 0,
  },
  serviceDescription: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 18,
  },
  serviceMeta: {
    alignItems: 'flex-end',
  },
  serviceMetaCompact: {
    alignItems: 'flex-start',
    marginLeft: 0,
    marginTop: spacing.md,
    width: '100%',
  },
  favoriteButton: {
    marginTop: 12,
  },
  favoriteButtonCompact: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
  },
  servicePrice: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.success,
    marginBottom: 4,
  },
  serviceRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    color: colors.text,
    marginLeft: 4,
  },
  ratingCountText: {
    fontSize: 14,
    color: colors.textMuted,
    marginLeft: 4,
  },
  serviceDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  serviceDetailsCompact: {
    flexDirection: 'column',
  },
  detailItemCompact: {
    width: '100%',
    marginRight: 0,
    marginBottom: spacing.xs,
  },
  detailText: {
    fontSize: 14,
    color: colors.textMuted,
    marginLeft: 6,
  },
  businessCard: {
    marginBottom: 16,
  },
  businessCardCompact: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  businessCardActive: {
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  businessHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  businessHeaderCompact: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  businessHeaderMain: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  businessCardAvatar: {
    marginRight: spacing.md,
  },
  businessHeaderMainCompact: {
    marginRight: 0,
    marginBottom: spacing.md,
  },
  businessInfo: {
    flex: 1,
  },
  businessInfoCompact: {
    marginLeft: 0,
    marginTop: spacing.sm,
  },
  businessCategory: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 4,
  },
  businessDescription: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 18,
  },
  businessMeta: {
    alignItems: 'flex-end',
  },
  businessMetaCompact: {
    alignItems: 'stretch',
    width: '100%',
  },
  businessRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  businessRatingCompact: {
    marginBottom: spacing.sm,
  },
  businessFavoriteButton: {
    padding: 6,
    marginBottom: 8,
  },
  businessFavoriteButtonCompact: {
    alignSelf: 'flex-start',
  },
  viewServicesButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  viewServicesButtonCompact: {
    alignSelf: 'stretch',
    marginTop: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewServicesText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.surface,
  },
  businessGroup: {
    marginBottom: spacing.lg,
  },
  businessGroupTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginLeft: spacing.xs,
  },
  businessGroupItem: {
    marginBottom: spacing.sm,
  },
  activeBusinessFlag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  activeBusinessFlagIcon: {
    marginRight: spacing.xs,
  },
  activeBusinessFlagText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    marginRight: spacing.sm,
  },
  clearBusinessText: {
    fontSize: 13,
    color: colors.textMuted,
    textDecorationLine: 'underline',
    marginLeft: spacing.xs,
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
    color: colors.text,
    marginTop: 20,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  modalHeaderSpacer: {
    width: 60,
  },
  cancelButton: {
    fontSize: 16,
    color: colors.textMuted,
  },
  bookButton: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  disabledButton: {
    opacity: 0.5,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  businessSummaryCard: {
    marginBottom: 24,
  },
  businessSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  businessSummaryAvatar: {
    marginRight: spacing.md,
  },
  businessSummaryTextGroup: {
    marginLeft: 0,
    flex: 1,
  },
  businessSummaryName: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  businessSummaryCategory: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 12,
  },
  businessSummaryMeta: {
    marginBottom: 8,
  },
  businessSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  businessSummaryText: {
    marginLeft: 8,
    fontSize: 15,
    color: colors.text,
    flex: 1,
    flexWrap: 'wrap',
  },
  businessSummaryDescription: {
    marginTop: 12,
    fontSize: 15,
    color: colors.textMuted,
    lineHeight: 20,
  },
  selectedServiceCard: {
    marginBottom: 24,
  },
  selectedServiceHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  selectedServiceImage: {
    width: 96,
    height: 96,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
  },
  selectedServiceImagePlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedServiceInfo: {
    flex: 1,
    marginLeft: 16,
  },
  selectedServiceName: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  selectedBusinessName: {
    fontSize: 16,
    color: colors.textMuted,
    marginBottom: 12,
  },
  selectedServiceDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  selectedServicePrice: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.success,
  },
  selectedServiceDuration: {
    fontSize: 16,
    color: colors.textMuted,
  },
  dateSection: {
    marginBottom: 24,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  datePickerIcon: {
    marginRight: 12,
    color: colors.textMuted,
  },
  datePickerValue: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text,
  },
  slotsSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  noSlotsText: {
    fontSize: 16,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: 20,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  slotButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: 'transparent',
    marginRight: 12,
    marginBottom: 12,
  },
  slotButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  slotButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  slotButtonTextSelected: {
    color: colors.textOnPrimary,
  },
  emptyServicesText: {
    fontSize: 16,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 32,
  },
  pickerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'flex-end',
  },
  pickerContainer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingBottom: 12,
  },
  pickerHeader: {
    alignItems: 'flex-end',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerAction: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  picker: {
    width: '100%',
  },
});
export default SearchScreen;
