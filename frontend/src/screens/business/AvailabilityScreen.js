import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Platform,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { Card, LoadingSpinner, Button } from '../../components/common';
import { availabilityAPI, handleAPIError } from '../../services/api';

const daysOfWeek = [
  { label: 'Sunday', value: 0 },
  { label: 'Monday', value: 1 },
  { label: 'Tuesday', value: 2 },
  { label: 'Wednesday', value: 3 },
  { label: 'Thursday', value: 4 },
  { label: 'Friday', value: 5 },
  { label: 'Saturday', value: 6 },
];

const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

const DEFAULT_DAY = 1; // Monday
const DEFAULT_START_TIME = '09:00';
const DEFAULT_END_TIME = '17:00';

const formatToHHMM = (date) => {
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

const parseTimeStringToDate = (timeString, fallbackTime = DEFAULT_START_TIME) => {
  const safeTime = timePattern.test(timeString) ? timeString : fallbackTime;
  const [hours, minutes] = safeTime.split(':').map((segment) => Number(segment) || 0);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const formatTimeForDisplay = (timeString) => {
  if (!timePattern.test(timeString)) {
    return 'Select time';
  }

  const [hours, minutes] = timeString.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDateForDisplay = (date) => {
  if (!(date instanceof Date)) {
    return 'Select date';
  }

  return date.toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
};

const getNextDateForDay = (targetDay) => {
  const today = new Date();
  const result = new Date(today);
  const diff = (targetDay - today.getDay() + 7) % 7;
  result.setDate(today.getDate() + diff);
  result.setHours(0, 0, 0, 0);
  return result;
};

const AvailabilityScreen = () => {
  const [slots, setSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    day_of_week: DEFAULT_DAY,
    start_time: DEFAULT_START_TIME,
    end_time: DEFAULT_END_TIME,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => getNextDateForDay(DEFAULT_DAY));
  const [iosDatePickerVisible, setIosDatePickerVisible] = useState(false);
  const [iosTimePickerState, setIosTimePickerState] = useState({
    visible: false,
    type: null,
    value: parseTimeStringToDate(DEFAULT_START_TIME),
  });

  const loadAvailability = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await availabilityAPI.getMine();
      setSlots(response.data.data || []);
    } catch (error) {
      console.error('Error loading availability:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAvailability();
    }, [loadAvailability])
  );

  const handleDateSelection = (date) => {
    if (!(date instanceof Date)) {
      return;
    }

    const normalized = new Date(date);
    normalized.setHours(0, 0, 0, 0);
    setSelectedDate(normalized);
    setFormData((prev) => ({
      ...prev,
      day_of_week: normalized.getDay(),
    }));

    setErrors((prev) => {
      if (!prev.day_of_week) {
        return prev;
      }
      return { ...prev, day_of_week: null };
    });
  };

  const openDatePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: selectedDate || new Date(),
        mode: 'date',
        is24Hour: true,
        onChange: (event, date) => {
          if (event.type === 'set' && date) {
            handleDateSelection(date);
          }
        },
      });
    } else {
      setIosDatePickerVisible(true);
    }
  };

  const handleTimeSelection = (type, date) => {
    if (!(date instanceof Date)) {
      return;
    }

    const key = type === 'end' ? 'end_time' : 'start_time';
    const formatted = formatToHHMM(date);

    setFormData((prev) => ({
      ...prev,
      [key]: formatted,
    }));

    setErrors((prev) => {
      if (!prev[key]) {
        return prev;
      }
      return { ...prev, [key]: null };
    });
  };

  const openTimePicker = (type) => {
    const key = type === 'end' ? 'end_time' : 'start_time';
    const fallback = type === 'end' ? DEFAULT_END_TIME : DEFAULT_START_TIME;
    const initialDate = parseTimeStringToDate(formData[key], fallback);

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initialDate,
        mode: 'time',
        is24Hour: true,
        onChange: (event, date) => {
          if (event.type === 'set' && date) {
            handleTimeSelection(type, date);
          }
        },
      });
    } else {
      setIosTimePickerState({
        visible: true,
        type,
        value: initialDate,
      });
    }
  };

  const closeIosDatePicker = () => {
    setIosDatePickerVisible(false);
  };

  const closeIosTimePicker = () => {
    setIosTimePickerState((prev) => ({
      ...prev,
      visible: false,
      type: null,
    }));
  };

  const handleIosTimeChange = (_, date) => {
    if (!(date instanceof Date)) {
      return;
    }

    setIosTimePickerState((prev) => {
      if (!prev.type) {
        return prev;
      }

      handleTimeSelection(prev.type, date);
      return {
        ...prev,
        value: date,
      };
    });
  };

  const resetForm = () => {
    const defaultDate = getNextDateForDay(DEFAULT_DAY);
    setFormData({
      day_of_week: DEFAULT_DAY,
      start_time: DEFAULT_START_TIME,
      end_time: DEFAULT_END_TIME,
    });
    setSelectedDate(defaultDate);
    setErrors({});
    setEditingSlotId(null);
    setIosDatePickerVisible(false);
    setIosTimePickerState((prev) => ({
      visible: false,
      type: null,
      value: parseTimeStringToDate(DEFAULT_START_TIME),
    }));
  };

  const validateForm = () => {
    const validationErrors = {};

    if (formData.day_of_week === undefined || formData.day_of_week === null) {
      validationErrors.day_of_week = 'Please select a day';
    }

    if (!timePattern.test(formData.start_time)) {
      validationErrors.start_time = 'Use 24h format HH:MM';
    }

    if (!timePattern.test(formData.end_time)) {
      validationErrors.end_time = 'Use 24h format HH:MM';
    }

    if (timePattern.test(formData.start_time) && timePattern.test(formData.end_time)) {
      if (formData.start_time >= formData.end_time) {
        validationErrors.end_time = 'End time must be after start time';
      }
    }

    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        day_of_week: formData.day_of_week,
        start_time: formData.start_time,
        end_time: formData.end_time,
      };

      if (editingSlotId) {
        await availabilityAPI.update(editingSlotId, payload);
        Alert.alert('Success', 'Availability slot updated');
      } else {
        await availabilityAPI.create(payload);
        Alert.alert('Success', 'Availability slot added');
      }

      resetForm();
      loadAvailability();
    } catch (error) {
      console.error('Error saving availability:', error);
      Alert.alert('Error', handleAPIError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (slot) => {
    setEditingSlotId(slot.availability_id);
    setFormData({
      day_of_week: slot.day_of_week,
      start_time: slot.start_time,
      end_time: slot.end_time,
    });
    setSelectedDate(getNextDateForDay(slot.day_of_week));
    setErrors({});
  };

  const handleDelete = (slot) => {
    Alert.alert(
      'Delete Availability',
      'Are you sure you want to delete this availability slot?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await availabilityAPI.delete(slot.availability_id);
              Alert.alert('Deleted', 'Availability slot removed');
              if (editingSlotId === slot.availability_id) {
                resetForm();
              }
              loadAvailability();
            } catch (error) {
              console.error('Error deleting availability:', error);
              Alert.alert('Error', handleAPIError(error));
            }
          },
        },
      ]
    );
  };

  const renderSlotCard = (slot) => (
    <Card key={slot.availability_id} style={styles.slotCard}>
      <View style={styles.slotHeader}>
        <View>
          <Text style={styles.slotDay}>{daysOfWeek.find(d => d.value === slot.day_of_week)?.label}</Text>
          <Text style={styles.slotTime}>{`${slot.start_time} - ${slot.end_time}`}</Text>
        </View>
        <View style={styles.slotActions}>
          <TouchableOpacity onPress={() => handleEdit(slot)} style={styles.actionButton}>
            <Ionicons name="create-outline" size={20} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(slot)} style={styles.actionButton}>
            <Ionicons name="trash-outline" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>
    </Card>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LoadingSpinner text="Loading availability..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.formCard}>
          <Text style={styles.cardTitle}>{editingSlotId ? 'Edit Availability' : 'Add Availability'}</Text>

          <Text style={styles.label}>Select Date</Text>
          <TouchableOpacity
            style={[styles.fieldButton, errors.day_of_week && styles.inputError]}
            onPress={openDatePicker}
            activeOpacity={0.7}
          >
            <Ionicons name="calendar-outline" size={20} color="#1C1C1E" style={styles.fieldIcon} />
            <Text style={styles.fieldValue}>{formatDateForDisplay(selectedDate)}</Text>
          </TouchableOpacity>
          {errors.day_of_week && <Text style={styles.errorText}>{errors.day_of_week}</Text>}

          <Text style={styles.label}>Start Time</Text>
          <TouchableOpacity
            style={[styles.fieldButton, errors.start_time && styles.inputError]}
            onPress={() => openTimePicker('start')}
            activeOpacity={0.7}
          >
            <Ionicons name="time-outline" size={20} color="#1C1C1E" style={styles.fieldIcon} />
            <Text
              style={[
                styles.fieldValue,
                !timePattern.test(formData.start_time) && styles.placeholderValue,
              ]}
            >
              {formatTimeForDisplay(formData.start_time)}
            </Text>
          </TouchableOpacity>
          {errors.start_time && <Text style={styles.errorText}>{errors.start_time}</Text>}

          <Text style={styles.label}>End Time</Text>
          <TouchableOpacity
            style={[styles.fieldButton, errors.end_time && styles.inputError]}
            onPress={() => openTimePicker('end')}
            activeOpacity={0.7}
          >
            <Ionicons name="time-outline" size={20} color="#1C1C1E" style={styles.fieldIcon} />
            <Text
              style={[
                styles.fieldValue,
                !timePattern.test(formData.end_time) && styles.placeholderValue,
              ]}
            >
              {formatTimeForDisplay(formData.end_time)}
            </Text>
          </TouchableOpacity>
          {errors.end_time && <Text style={styles.errorText}>{errors.end_time}</Text>}

          <Button
            title={editingSlotId ? 'Update Slot' : 'Add Slot'}
            onPress={handleSubmit}
            loading={submitting}
            style={styles.submitButton}
          />

          {editingSlotId && (
            <TouchableOpacity onPress={resetForm} style={styles.resetLink}>
              <Text style={styles.resetLinkText}>Cancel editing</Text>
            </TouchableOpacity>
          )}
        </Card>

        <Card style={styles.listCard}>
          <Text style={styles.cardTitle}>Existing Availability</Text>
          {slots.length === 0 ? (
            <Text style={styles.emptyText}>No availability configured yet. Add your first slot above.</Text>
          ) : (
            slots.map(renderSlotCard)
          )}
        </Card>
      </ScrollView>

      {Platform.OS === 'ios' && iosDatePickerVisible && (
        <Modal
          transparent
          animationType="fade"
          visible={iosDatePickerVisible}
          onRequestClose={closeIosDatePicker}
        >
          <View style={styles.iosPickerOverlay}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <TouchableOpacity onPress={closeIosDatePicker}>
                  <Text style={styles.iosPickerAction}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedDate || new Date()}
                mode="date"
                display="inline"
                onChange={(_, date) => {
                  if (date) {
                    handleDateSelection(date);
                  }
                }}
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}

      {Platform.OS === 'ios' && iosTimePickerState.visible && (
        <Modal
          transparent
          animationType="fade"
          visible={iosTimePickerState.visible}
          onRequestClose={closeIosTimePicker}
        >
          <View style={styles.iosPickerOverlay}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <TouchableOpacity onPress={closeIosTimePicker}>
                  <Text style={styles.iosPickerAction}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={iosTimePickerState.value || parseTimeStringToDate(DEFAULT_START_TIME)}
                mode="time"
                display="inline"
                onChange={handleIosTimeChange}
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  content: {
    padding: 16,
  },
  formCard: {
    marginBottom: 16,
  },
  listCard: {
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
    color: '#1C1C1E',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#1C1C1E',
  },
  fieldButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  fieldIcon: {
    marginRight: 12,
    color: '#8E8E93',
  },
  fieldValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1C1C1E',
  },
  placeholderValue: {
    color: '#8E8E93',
  },
  inputError: {
    borderColor: '#FF3B30',
  },
  errorText: {
    color: '#FF3B30',
    marginBottom: 12,
  },
  submitButton: {
    marginTop: 4,
  },
  resetLink: {
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  resetLinkText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  slotCard: {
    marginBottom: 12,
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotDay: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  slotTime: {
    fontSize: 16,
    color: '#636366',
  },
  slotActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 6,
    marginLeft: 4,
  },
  emptyText: {
    color: '#8E8E93',
  },
  iosPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'flex-end',
  },
  iosPickerContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    paddingBottom: 12,
  },
  iosPickerHeader: {
    alignItems: 'flex-end',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  iosPickerAction: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  iosPicker: {
    width: '100%',
  },
});

export default AvailabilityScreen;
