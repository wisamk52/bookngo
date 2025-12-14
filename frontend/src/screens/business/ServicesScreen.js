import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Modal,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { Card, LoadingSpinner, Button, Input } from '../../components/common';
import * as ImagePicker from 'expo-image-picker';
import { serviceAPI, handleAPIError } from '../../services/api';
import { colors, spacing, typography, radii } from '../../theme';
import { formatCurrency, formatDuration } from '../../utils/formatters';
import { Screen, ResponsiveContainer } from '../../components/layout';

const ServicesScreen = ({ navigation }) => {
  const [services, setServices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    duration_minutes: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);

  const loadServices = useCallback(async () => {
    try {
      const response = await serviceAPI.getMyServices();
      setServices(response.data.data);
    } catch (error) {
      console.error('Error loading services:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadServices();
    }, [loadServices])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadServices();
    setRefreshing(false);
  };

  const openAddModal = () => {
    setEditingService(null);
    setFormData({
      name: '',
      description: '',
      price: '',
      duration_minutes: '',
    });
    setFormErrors({});
    setSelectedImage(null);
    setRemoveImage(false);
    setModalVisible(true);
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      description: service.description || '',
      price: service.price.toString(),
      duration_minutes: service.duration_minutes.toString(),
    });
    setFormErrors({});
    setSelectedImage(null);
    setRemoveImage(false);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingService(null);
    setFormData({
      name: '',
      description: '',
      price: '',
      duration_minutes: '',
    });
    setFormErrors({});
    setSelectedImage(null);
    setRemoveImage(false);
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Service name is required';
    }

    if (!formData.price.trim()) {
      errors.price = 'Price is required';
    } else if (isNaN(parseFloat(formData.price)) || parseFloat(formData.price) <= 0) {
      errors.price = 'Please enter a valid price';
    }

    if (!formData.duration_minutes.trim()) {
      errors.duration_minutes = 'Duration is required';
    } else if (isNaN(parseInt(formData.duration_minutes)) || parseInt(formData.duration_minutes) <= 0) {
      errors.duration_minutes = 'Please enter a valid duration in minutes';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const serviceData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        duration_minutes: parseInt(formData.duration_minutes),
      };

      if (selectedImage) {
        serviceData.image = selectedImage;
      } else if (removeImage) {
        serviceData.image_url = '';
      }

      if (editingService) {
        await serviceAPI.update(editingService.service_id, serviceData);
        Alert.alert('Success', 'Service updated successfully');
      } else {
        await serviceAPI.create(serviceData);
        Alert.alert('Success', 'Service created successfully');
      }

      closeModal();
      loadServices();
    } catch (error) {
      console.error('Error saving service:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (service) => {
    Alert.alert(
      'Delete Service',
      `Are you sure you want to delete "${service.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteService(service.service_id),
        },
      ]
    );
  };

  const deleteService = async (serviceId) => {
    try {
      await serviceAPI.delete(serviceId);
      Alert.alert('Success', 'Service deleted successfully');
      loadServices();
    } catch (error) {
      console.error('Error deleting service:', error);
      Alert.alert('Error', handleAPIError(error));
    }
  };

  const navigateToAvailability = () => {
    navigation.navigate('Availability');
  };

  const resolveSelectedImageInfo = (asset) => {
    const fallbackName = `service-${Date.now()}`;
    const providedName = asset.fileName || asset.filename || '';
    const uri = asset.uri || '';
    const sourceName = providedName || uri.split('/').pop() || fallbackName;

    const extensionMatch = sourceName.match(/\.([a-zA-Z0-9]+)$/);
    const rawExtension = extensionMatch ? extensionMatch[1].toLowerCase() : '';
    const extension = rawExtension === 'jpg' ? 'jpeg' : rawExtension;

    const mimeFromAsset = asset.mimeType || asset.type;
    const allowedExtensions = ['jpeg', 'png', 'webp', 'gif'];
    const isAllowed = allowedExtensions.includes(extension);

    const mimeType = (() => {
      if (mimeFromAsset && mimeFromAsset.startsWith('image/')) {
        return mimeFromAsset;
      }
      if (isAllowed) {
        return `image/${extension}`;
      }
      return 'image/jpeg';
    })();

    const normalizedExtension = isAllowed ? extension : 'jpeg';
    const fileName = sourceName.includes('.')
      ? sourceName
      : `${sourceName}.${normalizedExtension}`;

    return {
      uri,
      name: fileName,
      type: mimeType,
    };
  };

  const handlePickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow access to your photos to upload a service image.'
        );
        return;
      }

      const resolvedMediaTypes = (() => {
        const { MediaTypeOptions } = ImagePicker;
        const explicit = MediaTypeOptions?.Images ?? MediaTypeOptions?.images;

        if (Array.isArray(explicit)) {
          return explicit;
        }

        if (explicit) {
          return [String(explicit).toLowerCase()];
        }

        return ['images'];
      })();

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: resolvedMediaTypes,
        allowsEditing: true,
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];
      const fileInfo = resolveSelectedImageInfo(asset);

      setSelectedImage(fileInfo);
      setRemoveImage(false);
    } catch (error) {
      console.error('Error selecting image:', error);
      Alert.alert('Error', 'Unable to select image. Please try again.');
    }
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setRemoveImage(true);
  };

  const renderServiceCard = (service) => (
    <Card key={service.service_id} style={styles.serviceCard} variant="elevated">
      <View style={styles.serviceHeader}>
        <View style={styles.serviceMain}>
          {service.image_url ? (
            <Image source={{ uri: service.image_url }} style={styles.serviceImage} />
          ) : (
            <View style={styles.serviceImagePlaceholder}>
              <Ionicons name="image-outline" size={28} color="#8E8E93" />
            </View>
          )}
          <View style={styles.serviceInfo}>
            <Text style={styles.serviceName}>{service.name}</Text>
            {service.description && (
              <Text style={styles.serviceDescription}>{service.description}</Text>
            )}
          </View>
        </View>
        <View style={styles.serviceActions}>
          <TouchableOpacity
            onPress={() => openEditModal(service)}
            style={styles.actionButton}
          >
            <Ionicons name="pencil" size={20} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDelete(service)}
            style={styles.actionButton}
          >
            <Ionicons name="trash" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.serviceDetails}>
        <View style={styles.detailItem}>
          <Ionicons name="cash" size={16} color="#34C759" />
          <Text style={styles.detailText}>{formatCurrency(service.price)}</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="time" size={16} color="#8E8E93" />
          <Text style={styles.detailText}>{formatDuration(service.duration_minutes)}</Text>
        </View>
      </View>
    </Card>
  );

  const renderServiceModal = () => (
    <Modal
      visible={modalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={closeModal}
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={closeModal}>
            <Text style={styles.cancelButton}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>
            {editingService ? 'Edit Service' : 'Add Service'}
          </Text>
          <TouchableOpacity onPress={handleSubmit} disabled={submitting}>
            <Text style={[styles.saveButton, submitting && styles.disabledButton]}>
              Save
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.imageSection}>
            <Text style={styles.sectionLabel}>Service Image</Text>
            <View style={styles.imagePreviewWrapper}>
              {selectedImage?.uri ? (
                <Image source={{ uri: selectedImage.uri }} style={styles.imagePreview} />
              ) : editingService?.image_url && !removeImage ? (
                <Image source={{ uri: editingService.image_url }} style={styles.imagePreview} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Ionicons name="image-outline" size={32} color="#8E8E93" />
                  <Text style={styles.imagePlaceholderText}>No image selected</Text>
                </View>
              )}
            </View>
            <View style={styles.imageActions}>
              <Button
                title={selectedImage ? 'Change Image' : 'Upload Image'}
                variant="outline"
                onPress={handlePickImage}
                style={styles.imageButton}
              />
              {(selectedImage || (editingService?.image_url && !removeImage)) && (
                <TouchableOpacity onPress={handleRemoveImage} style={styles.removeImageButton}>
                  <Text style={styles.removeImageText}>Remove image</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <Input
            label="Service Name"
            placeholder="e.g., Haircut & Style"
            value={formData.name}
            onChangeText={(value) => setFormData(prev => ({ ...prev, name: value }))}
            error={formErrors.name}
          />

          <Input
            label="Description (Optional)"
            placeholder="Describe your service..."
            value={formData.description}
            onChangeText={(value) => setFormData(prev => ({ ...prev, description: value }))}
            multiline
            numberOfLines={3}
          />

          <Input
            label="Price ($)"
            placeholder="0.00"
            value={formData.price}
            onChangeText={(value) => setFormData(prev => ({ ...prev, price: value }))}
            keyboardType="decimal-pad"
            error={formErrors.price}
          />

          <Input
            label="Duration (minutes)"
            placeholder="e.g., 60"
            value={formData.duration_minutes}
            onChangeText={(value) => setFormData(prev => ({ ...prev, duration_minutes: value }))}
            keyboardType="number-pad"
            error={formErrors.duration_minutes}
          />
        </ScrollView>

        {submitting && (
          <LoadingSpinner overlay text="Saving service..." />
        )}
      </SafeAreaView>
    </Modal>
  );

  if (isLoading) {
    return (
      <Screen backgroundColor={colors.background} contentStyle={styles.loadingState}>
        <LoadingSpinner text="Loading services..." />
      </Screen>
    );
  }

  const averagePrice = services.length
    ? services.reduce((sum, service) => sum + parseFloat(service.price || 0), 0) / services.length
    : 0;

  return (
    <Screen backgroundColor={colors.background}>
      <Screen.Scroll
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        <ResponsiveContainer>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Your services</Text>
            <TouchableOpacity onPress={openAddModal} style={styles.addButton}>
              <Ionicons name="add" size={24} color={colors.surface} />
            </TouchableOpacity>
          </View>

          <View style={styles.summaryRow}>
            <Card style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Active services</Text>
              <Text style={styles.summaryValue}>{services.length}</Text>
            </Card>
            <Card style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Average price</Text>
              <Text style={styles.summaryValue}>{formatCurrency(averagePrice)}</Text>
            </Card>
          </View>

          <Card style={styles.availabilityCard} variant="elevated">
            <Text style={styles.availabilityTitle}>Availability</Text>
            <Text style={styles.availabilityDescription}>
              Manage the weekly time slots clients can book. Update this whenever your schedule changes.
            </Text>
            <Button
              title="Manage Availability"
              variant="secondary"
              onPress={navigateToAvailability}
              style={styles.availabilityButton}
            />
          </Card>

          {services.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="list-outline" size={64} color="#8E8E93" />
              <Text style={styles.emptyTitle}>No Services Yet</Text>
              <Text style={styles.emptyText}>
                Add your first service to start receiving bookings
              </Text>
              <Button
                title="Add Service"
                onPress={openAddModal}
                style={styles.emptyButton}
              />
            </View>
          ) : (
            <View style={styles.grid}>
              {services.map(renderServiceCard)}
            </View>
          )}
        </ResponsiveContainer>
      </Screen.Scroll>

      {renderServiceModal()}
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
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontFamily: typography.fontFamily,
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  addButton: {
    backgroundColor: colors.primary,
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  summaryRow: {
    width: '100%',
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  summaryCard: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  summaryLabel: {
    fontFamily: typography.fontFamily,
    fontSize: 14,
    color: colors.textMuted,
  },
  summaryValue: {
    fontFamily: typography.fontFamily,
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xs,
  },
  grid: {
    width: '100%',
    marginTop: spacing.lg,
  },
  availabilityCard: {
    width: '100%',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  availabilityTitle: {
    fontFamily: typography.fontFamily,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  availabilityDescription: {
    fontFamily: typography.fontFamily,
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  availabilityButton: {
    alignSelf: 'flex-start',
  },
  serviceCard: {
    marginBottom: spacing.lg,
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  serviceMain: {
    flex: 1,
    flexDirection: 'row',
  },
  serviceInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  serviceImage: {
    width: 76,
    height: 76,
    borderRadius: radii.lg,
    backgroundColor: colors.primaryMuted,
  },
  serviceImagePlaceholder: {
    width: 76,
    height: 76,
    borderRadius: radii.lg,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceName: {
    fontFamily: typography.fontFamily,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  serviceDescription: {
    fontFamily: typography.fontFamily,
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
  },
  serviceActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  actionButton: {
    padding: spacing.xs,
  },
  serviceDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  detailText: {
    fontFamily: typography.fontFamily,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxl,
  },
  emptyTitle: {
    fontFamily: typography.fontFamily,
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  emptyText: {
    fontFamily: typography.fontFamily,
    fontSize: 16,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyButton: {
    paddingHorizontal: spacing.xl,
  },
  imageSection: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontFamily: typography.fontFamily,
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  imagePreviewWrapper: {
    width: '100%',
    height: 190,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    fontFamily: typography.fontFamily,
    fontSize: 14,
    color: colors.textMuted,
  },
  imageActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imageButton: {
    flex: 0,
    marginRight: spacing.sm,
  },
  removeImageButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  removeImageText: {
    fontFamily: typography.fontFamily,
    fontSize: 14,
    color: colors.danger,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontFamily: typography.fontFamily,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  cancelButton: {
    fontFamily: typography.fontFamily,
    fontSize: 16,
    color: colors.textMuted,
  },
  saveButton: {
    fontFamily: typography.fontFamily,
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  disabledButton: {
    opacity: 0.5,
  },
  modalContent: {
    flex: 1,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.background,
  },
});

export default ServicesScreen;
