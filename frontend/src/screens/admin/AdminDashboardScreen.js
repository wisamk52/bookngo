import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, Input, Button, LoadingSpinner } from '../../components/common';
import { categoryAPI, handleAPIError } from '../../services/api';

const AdminDashboardScreen = () => {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [formValues, setFormValues] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState(null);

  const loadCategories = useCallback(async () => {
    try {
      setActionError(null);
      const response = await categoryAPI.getWithStats();
      setCategories(response.data.data || []);
    } catch (error) {
      const message = handleAPIError(error);
      setActionError(message);
      Alert.alert('Error', message);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const onRefresh = () => {
    setRefreshing(true);
    loadCategories();
  };

  const resetForm = () => {
    setFormValues({ name: '', description: '' });
    setFormError(null);
  };

  const handleCreateCategory = async () => {
    if (!formValues.name.trim()) {
      setFormError('Category name is required');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      await categoryAPI.create({
        name: formValues.name.trim(),
        description: formValues.description.trim() || undefined,
      });
      resetForm();
      await loadCategories();
      Alert.alert('Success', 'Category created successfully');
    } catch (error) {
      setFormError(handleAPIError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = (categoryId, categoryName) => {
    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${categoryName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await categoryAPI.delete(categoryId);
              await loadCategories();
              Alert.alert('Deleted', 'Category removed successfully');
            } catch (error) {
              Alert.alert('Error', handleAPIError(error));
            }
          },
        },
      ]
    );
  };

  const renderCategoryItem = ({ item }) => (
    <Card>
      <View style={styles.categoryHeader}>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryName}>{item.name}</Text>
          {item.description ? (
            <Text style={styles.categoryDescription}>{item.description}</Text>
          ) : null}
        </View>
        <Button
          title="Delete"
          variant="outline"
          size="small"
          onPress={() => handleDeleteCategory(item.category_id, item.name)}
        />
      </View>
      <View style={styles.categoryStats}>
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>Businesses</Text>
          <Text style={styles.statValue}>{item.business_count || 0}</Text>
        </View>
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>Avg Rating</Text>
          <Text style={styles.statValue}>
            {item.average_rating ? Number(item.average_rating).toFixed(1) : 'N/A'}
          </Text>
        </View>
      </View>
    </Card>
  );

  const renderHeader = () => (
    <View style={styles.formContainer}>
      <Text style={styles.sectionTitle}>Create New Category</Text>
      <Input
        label="Name"
        placeholder="Enter category name"
        value={formValues.name}
        onChangeText={(value) => setFormValues((prev) => ({ ...prev, name: value }))
        }
        autoCapitalize="words"
      />
      <Input
        label="Description"
        placeholder="Optional description"
        value={formValues.description}
        onChangeText={(value) => setFormValues((prev) => ({ ...prev, description: value }))
        }
        multiline
        numberOfLines={3}
      />
      {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
      <Button
        title="Create Category"
        onPress={handleCreateCategory}
        loading={submitting}
        style={styles.submitButton}
      />
      <Text style={styles.sectionTitle}>Existing Categories</Text>
      {actionError ? <Text style={styles.errorText}>{actionError}</Text> : null}
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingSpinner />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={categories}
        keyExtractor={(item) => item.category_id}
        renderItem={renderCategoryItem}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={(
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        )}
        ListEmptyComponent={(
          <Card>
            <Text style={styles.emptyText}>No categories found.</Text>
          </Card>
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  listContent: {
    padding: 16,
  },
  formContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 12,
  },
  submitButton: {
    marginTop: 8,
  },
  errorText: {
    color: '#FF3B30',
    marginBottom: 12,
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  categoryInfo: {
    flex: 1,
    marginRight: 12,
  },
  categoryName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 14,
    color: '#636366',
  },
  categoryStats: {
    flexDirection: 'row',
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
    paddingTop: 12,
  },
  statBlock: {
    marginRight: 24,
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1C1C1E',
  },
  emptyText: {
    textAlign: 'center',
    color: '#8E8E93',
    paddingVertical: 24,
  },
});

export default AdminDashboardScreen;
