import React, { useMemo, useState } from 'react';
import { Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Button, Card, Input, SectionHeader, SegmentedControl } from '../../components/common';
import { colors, spacing, typography } from '../../theme';
import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { Screen, ResponsiveContainer } from '../../components/layout';

const SearchFiltersScreen = ({ navigation, route }) => {
  const { horizontalGutter, sectionSpacing, isCompactPhone } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const { filters = {} } = route.params || {};
  const [query, setQuery] = useState(filters.query || '');
  const [minPrice, setMinPrice] = useState(
    filters.minPrice !== undefined && filters.minPrice !== null
      ? String(filters.minPrice)
      : ''
  );
  const [maxPrice, setMaxPrice] = useState(
    filters.maxPrice !== undefined && filters.maxPrice !== null
      ? String(filters.maxPrice)
      : ''
  );
  const [minRating, setMinRating] = useState(
    typeof filters.minRating === 'number' ? String(filters.minRating) : 'any'
  );
  const [showFavorites, setShowFavorites] = useState(Boolean(filters.showFavorites));

  const ratingSegments = [
    { value: 'any', label: 'Any', icon: 'star-outline' },
    { value: '3', label: '3.0+' },
    { value: '4', label: '4.0+' },
    { value: '4.5', label: '4.5+' },
  ];

  const parsePrice = (value) => {
    if (typeof value !== 'string') {
      return null;
    }
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    const normalized = trimmed.replace(/[^0-9.]/g, '');
    if (!normalized) {
      return null;
    }
    const parsed = parseFloat(normalized);
    if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
      return null;
    }
    return Math.max(parsed, 0);
  };

  const handleApply = () => {
    const parsedMinPrice = parsePrice(minPrice);
    const parsedMaxPrice = parsePrice(maxPrice);
    if (
      parsedMinPrice !== null &&
      parsedMaxPrice !== null &&
      parsedMinPrice > parsedMaxPrice
    ) {
      Alert.alert('Invalid price range', 'Minimum price cannot exceed maximum price.');
      return;
    }

    const normalizedRating = minRating === 'any' ? null : parseFloat(minRating);

    navigation.navigate({
      name: 'Search',
      params: {
        appliedFilters: {
          query,
          minPrice: parsedMinPrice,
          maxPrice: parsedMaxPrice,
          minRating: Number.isFinite(normalizedRating) ? normalizedRating : null,
          showFavorites,
        },
        filtersUpdatedAt: Date.now(),
      },
      merge: true,
    });
    navigation.goBack();
  };

  const clearFilters = () => {
    setQuery('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('any');
    setShowFavorites(false);
  };

  const cardSpacingStyle = useMemo(
    () => ({
      marginBottom: sectionSpacing,
    }),
    [sectionSpacing]
  );

  const priceRowStyle = useMemo(
    () => (isCompactPhone ? styles.priceRowStacked : styles.priceRowInline),
    [isCompactPhone]
  );

  const firstPriceInputStyle = useMemo(
    () => [
      styles.priceInput,
      isCompactPhone ? styles.priceInputStacked : styles.priceInputInlineSpacing,
    ],
    [isCompactPhone]
  );

  const secondPriceInputStyle = styles.priceInput;

  const footerSpacingStyle = useMemo(
    () => ({
      paddingHorizontal: horizontalGutter,
      paddingTop: spacing.md,
      paddingBottom: spacing.xl + insets.bottom,
    }),
    [horizontalGutter, insets.bottom]
  );

  const scrollContentStyle = useMemo(
    () => ({
      paddingBottom: sectionSpacing,
    }),
    [sectionSpacing]
  );

  return (
    <Screen backgroundColor={colors.background} contentStyle={styles.flex}>
      <Screen.Scroll contentContainerStyle={scrollContentStyle}>
        <ResponsiveContainer includeBottomSpacing={false}>
          <SectionHeader
            icon="options-outline"
            title="Refine results"
            subtitle="Personalize the marketplace to your needs"
            actionLabel="Reset"
            onActionPress={clearFilters}
          />

          <Card variant="muted" padding="large" style={[styles.sectionCard, cardSpacingStyle]}>
            <Text style={styles.sectionTitle}>Keywords</Text>
            <Input
              placeholder="Search keywords"
              value={query}
              onChangeText={setQuery}
              leftIcon={<Ionicons name="search" size={20} color={colors.textMuted} />}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Card>

          <Card variant="muted" padding="large" style={[styles.sectionCard, cardSpacingStyle]}>
            <Text style={styles.sectionTitle}>Price range</Text>
            <View style={priceRowStyle}>
              <Input
                label="Min price"
                placeholder="No minimum"
                value={minPrice}
                onChangeText={setMinPrice}
                keyboardType="decimal-pad"
                inputStyle={styles.priceInputField}
                helperText="Leave empty for any"
                style={firstPriceInputStyle}
              />
              <Input
                label="Max price"
                placeholder="No maximum"
                value={maxPrice}
                onChangeText={setMaxPrice}
                keyboardType="decimal-pad"
                inputStyle={styles.priceInputField}
                helperText="Leave empty for any"
                style={secondPriceInputStyle}
              />
            </View>
          </Card>

          <Card variant="muted" padding="large" style={[styles.sectionCard, cardSpacingStyle]}>
            <Text style={styles.sectionTitle}>Minimum rating</Text>
            <Text style={styles.sectionSubtitle}>
              Only show services from providers that meet your quality threshold.
            </Text>
            <SegmentedControl
              segments={ratingSegments}
              value={minRating}
              onChange={setMinRating}
              fullWidth
              size="medium"
              style={styles.ratingControl}
              activeSegmentStyle={styles.ratingSegmentActive}
              inactiveSegmentStyle={styles.ratingSegmentInactive}
            />
          </Card>

          <Card variant="muted" padding="large" style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Preferences</Text>
            <TouchableOpacity
              style={[styles.listRow, styles.preferenceRow]}
              onPress={() => setShowFavorites(!showFavorites)}
            >
              <View style={styles.listIconWrapper}>
                <Ionicons name="heart-outline" size={18} color={colors.primary} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>Show saved favorites</Text>
                <Text style={styles.listSubtitle}>
                  Filter results using your favorite services and businesses
                </Text>
              </View>
              <Ionicons
                name={showFavorites ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={showFavorites ? colors.primary : colors.textMuted}
              />
            </TouchableOpacity>
          </Card>
        </ResponsiveContainer>
      </Screen.Scroll>

      <View style={[styles.footer, footerSpacingStyle]}>
        <Button
          title="Apply filters"
          onPress={handleApply}
          icon={<Ionicons name="funnel-outline" size={18} color={colors.textOnPrimary} />}
          fullWidth
        />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  sectionSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  sectionCard: {},
  priceRowInline: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  priceRowStacked: {
    flexDirection: 'column',
  },
  priceInput: {
    flex: 1,
  },
  priceInputInlineSpacing: {
    marginRight: spacing.lg,
  },
  priceInputStacked: {
    marginBottom: spacing.md,
  },
  priceInputField: {
    textAlign: 'left',
  },
  ratingControl: {
    marginTop: spacing.md,
  },
  ratingSegmentActive: {
    backgroundColor: colors.primaryMuted,
  },
  ratingSegmentInactive: {
    backgroundColor: colors.surface,
  },
  sectionTitle: {
    ...typography.title,
    marginBottom: spacing.md,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  preferenceRow: {
    borderBottomWidth: 0,
  },
  listIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  listContent: {
    flex: 1,
  },
  listTitle: {
    ...typography.body,
    fontWeight: '600',
  },
  listSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});

export default SearchFiltersScreen;
