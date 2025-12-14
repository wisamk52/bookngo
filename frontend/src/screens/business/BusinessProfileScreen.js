import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import * as ImagePicker from 'expo-image-picker';

import { Card, LoadingSpinner, Button, Input, CategorySelect } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';

const BusinessProfileScreen = () => {
  const navigation = useNavigation();
  const { profile, updateProfile, isLoading } = useAuth();
  const [formData, setFormData] = useState({
    business_name: '',
    category_id: '',
    contact_info: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [logoImage, setLogoImage] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);

  useEffect(() => {
    if (profile) {
      setFormData({
        business_name: profile.business_name || '',
        category_id: profile.category_id || '',
        contact_info: profile.contact_info || '',
        description: profile.description || '',
      });
      setLogoImage(null);
      setRemoveLogo(false);
    }
  }, [profile]);


  const resolveSelectedImageInfo = (asset) => {
    if (!asset?.uri) {
      return null;
    }

    const fallbackName = `business-logo-${Date.now()}`;
    const providedName = asset.fileName || asset.filename || '';
    const uri = asset.uri;
    const sourceName = providedName || uri.split('/').pop() || fallbackName;

    const extensionMatch = sourceName.match(/\.([a-zA-Z0-9]+)$/);
    let extension = extensionMatch ? extensionMatch[1].toLowerCase() : '';
    if (extension === 'jpg') {
      extension = 'jpeg';
    }

    const mimeFromAsset = asset.mimeType || asset.type;
    const allowedExtensions = ['jpeg', 'png', 'webp', 'gif'];
    const inferredExtension = allowedExtensions.includes(extension) ? extension : 'jpeg';
    const mimeType = mimeFromAsset && mimeFromAsset.startsWith('image/')
      ? mimeFromAsset
      : `image/${inferredExtension}`;

    const normalizedName = sourceName.includes('.')
      ? sourceName
      : `${sourceName}.${inferredExtension}`;

    return {
      uri,
      name: normalizedName,
      type: mimeType,
    };
  };

  const resolveMediaTypes = () => {
    const { MediaTypeOptions } = ImagePicker;
    const candidate = MediaTypeOptions?.Images ?? MediaTypeOptions?.images ?? MediaTypeOptions?.All;
    if (Array.isArray(candidate)) {
      return candidate.map((value) => String(value).toLowerCase());
    }
    if (candidate) {
      return [String(candidate).toLowerCase()];
    }
    return ['images'];
  };

  const handlePickLogo = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow photo library access to upload a business logo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: resolveMediaTypes(),
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];
      const fileInfo = resolveSelectedImageInfo(asset);
      if (!fileInfo) {
        Alert.alert('Error', 'Unable to process the selected image. Please try another one.');
        return;
      }

      setLogoImage(fileInfo);
      setRemoveLogo(false);
    } catch (error) {
      console.error('Error selecting logo image:', error);
      Alert.alert('Error', 'Unable to select a logo image. Please try again.');
    }
  };

  const handleRemoveLogo = () => {
    setLogoImage(null);
    setRemoveLogo(true);
  };


  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.business_name.trim()) {
      newErrors.business_name = 'Business name is required';
    }

    if (!formData.category_id) {
      newErrors.category_id = 'Please select a category';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const profileData = {
        business_name: formData.business_name.trim(),
        category_id: formData.category_id,
        contact_info: formData.contact_info.trim(),
        description: formData.description.trim(),
        logo: logoImage,
      };

      if (removeLogo && !logoImage) {
        profileData.remove_logo = true;
      }

      const result = await updateProfile(profileData);
      
      if (result.success) {
        Alert.alert('Success', 'Profile updated successfully');
      } else {
        Alert.alert('Error', result.error);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };


  const renderLogoSection = () => {
    const previewUri = logoImage?.uri || (!removeLogo ? profile?.profile_image_url : null);

    return (
      <Card style={styles.logoCard}>
        <Text style={styles.cardTitle}>Business Logo</Text>
        <View style={styles.logoPreviewWrapper}>
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={styles.logoImage} />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Ionicons name="image-outline" size={32} color="#8E8E93" />
              <Text style={styles.logoPlaceholderText}>No logo uploaded</Text>
            </View>
          )}
        </View>
        <View style={styles.logoActions}>
          <Button
            title={previewUri ? 'Change Logo' : 'Upload Logo'}
            variant="outline"
            onPress={handlePickLogo}
            style={styles.logoButton}
          />
          {(previewUri || (!removeLogo && profile?.profile_image_url)) && (
            <TouchableOpacity onPress={handleRemoveLogo} style={styles.removeLogoButton}>
              <Text style={styles.removeLogoText}>Remove Logo</Text>
            </TouchableOpacity>
          )}
        </View>
      </Card>
    );
  };

  const renderProfileInfo = () => (
    <Card style={styles.infoCard}>
      <Text style={styles.cardTitle}>Business Information</Text>
      
      <View style={styles.infoRow}>
        <Ionicons name="business-outline" size={20} color="#8E8E93" />
        <View style={styles.infoContent}>
          <Text style={styles.infoLabel}>Business Name</Text>
          <Text style={styles.infoValue}>
            {profile?.business_name || 'Not set'}
          </Text>
        </View>
      </View>

      <View style={styles.infoRow}>
        <Ionicons name="folder-outline" size={20} color="#8E8E93" />
        <View style={styles.infoContent}>
          <Text style={styles.infoLabel}>Category</Text>
          <Text style={styles.infoValue}>
            {profile?.category_name || 'Not set'}
          </Text>
        </View>
      </View>

      <View style={styles.infoRow}>
        <Ionicons name="call-outline" size={20} color="#8E8E93" />
        <View style={styles.infoContent}>
          <Text style={styles.infoLabel}>Contact Info</Text>
          <Text style={styles.infoValue}>
            {profile?.contact_info || 'Not set'}
          </Text>
        </View>
      </View>

      <View style={styles.infoRow}>
        <Ionicons name="star-outline" size={20} color="#8E8E93" />
        <View style={styles.infoContent}>
          <Text style={styles.infoLabel}>Rating</Text>
          <Text style={styles.infoValue}>
            {profile?.rating ? `${profile.rating}/5.0` : 'No ratings yet'}
          </Text>
        </View>
      </View>

      {profile?.description && (
        <View style={styles.descriptionContainer}>
          <Text style={styles.infoLabel}>Description</Text>
          <Text style={styles.descriptionText}>{profile.description}</Text>
        </View>
      )}
    </Card>
  );

  const renderEditForm = () => (
    <Card style={styles.formCard}>
      <Text style={styles.cardTitle}>Edit Profile</Text>

      <Input
        label="Business Name"
        placeholder="Enter your business name"
        value={formData.business_name}
        onChangeText={(value) => updateFormData('business_name', value)}
        error={errors.business_name}
      />

      <CategorySelect
        value={formData.category_id}
        onChange={(value) => updateFormData('category_id', value)}
        error={errors.category_id}
      />

      <Input
        label="Contact Information"
        placeholder="Phone number, website, or email"
        value={formData.contact_info}
        onChangeText={(value) => updateFormData('contact_info', value)}
      />

      <Input
        label="Business Description"
        placeholder="Describe your business and services..."
        value={formData.description}
        onChangeText={(value) => updateFormData('description', value)}
        multiline
        numberOfLines={4}
      />

      <Button
        title="Save Changes"
        onPress={handleSave}
        loading={submitting}
        style={styles.saveButton}
      />
    </Card>
  );

  const renderQuickActions = () => (
    <Card style={styles.actionsCard}>
      <Text style={styles.cardTitle}>Quick Actions</Text>
      
      <TouchableOpacity
        style={styles.actionItem}
        onPress={() => navigation.navigate('Settings')}
      >
        <View style={styles.actionLeft}>
          <Ionicons name="settings-outline" size={24} color="#007AFF" />
          <Text style={styles.actionText}>Settings</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.actionItem}
        onPress={() => navigation.navigate('ServicesTab')}
      >
        <View style={styles.actionLeft}>
          <Ionicons name="list-outline" size={24} color="#007AFF" />
          <Text style={styles.actionText}>Manage Services</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.actionItem}
        onPress={() => navigation.navigate('AppointmentsTab')}
      >
        <View style={styles.actionLeft}>
          <Ionicons name="calendar-outline" size={24} color="#007AFF" />
          <Text style={styles.actionText}>View Appointments</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#8E8E93" />
      </TouchableOpacity>
    </Card>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingSpinner text="Loading profile..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
        >
          {renderLogoSection()}
          {renderProfileInfo()}
          {renderEditForm()}
          {renderQuickActions()}
        </ScrollView>
      </KeyboardAvoidingView>

      {submitting && (
        <LoadingSpinner overlay text="Updating profile..." />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  logoCard: {
    marginBottom: 20,
  },
  logoPreviewWrapper: {
    height: 160,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  logoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoPlaceholderText: {
    marginTop: 8,
    color: '#8E8E93',
    fontSize: 14,
  },
  logoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoButton: {
    flex: 1,
    marginRight: 12,
  },
  removeLogoButton: {
    paddingVertical: 8,
    flexShrink: 0,
  },
  removeLogoText: {
    color: '#FF3B30',
    fontSize: 14,
    fontWeight: '500',
  },
  infoCard: {
    marginBottom: 20,
  },
  formCard: {
    marginBottom: 20,
  },
  actionsCard: {
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  descriptionContainer: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5EA',
  },
  descriptionText: {
    fontSize: 16,
    color: '#1C1C1E',
    lineHeight: 22,
    marginTop: 4,
  },
  errorText: {
    fontSize: 14,
    color: '#FF3B30',
    marginTop: 4,
  },
  saveButton: {
    marginTop: 8,
  },
  actionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 16,
    color: '#1C1C1E',
    marginLeft: 12,
  },
});

export default BusinessProfileScreen;
