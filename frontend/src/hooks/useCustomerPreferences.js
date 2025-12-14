import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';

import { customerAPI, handleAPIError } from '../services/api';

export const ALLOWED_PAYMENT_METHODS = ['card', 'cash', 'wallet'];

export const DEFAULT_NOTIFICATION_PREFS = Object.freeze({
  push_notifications: true,
  email_notifications: true,
  booking_reminders: true,
  promotional_emails: false,
});

export const DEFAULT_LOCATION_PREFS = Object.freeze({
  use_current_location: true,
  default_city: '',
  search_radius_km: 25,
  allow_location_sharing: true,
});

export const DEFAULT_PAYMENT_PREFS = Object.freeze({
  default_payment_method: 'card',
  save_payment_methods: true,
  enable_quick_checkout: false,
  accept_cash: true,
});

export const buildDefaultPreferences = () => ({
  customer_id: null,
  notification_preferences: { ...DEFAULT_NOTIFICATION_PREFS },
  location_preferences: { ...DEFAULT_LOCATION_PREFS },
  payment_preferences: { ...DEFAULT_PAYMENT_PREFS },
  created_at: null,
  updated_at: null,
});

const coerceBoolean = (value, fallback) => (typeof value === 'boolean' ? value : fallback);

const coerceNumber = (value, fallback) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

const coerceString = (value, fallback) => {
  if (typeof value === 'string') {
    return value.trim();
  }
  return fallback;
};

const mergeWithDefaults = (incoming = {}) => {
  const defaults = buildDefaultPreferences();
  const rawNotifications = incoming.notification_preferences || {};
  const rawLocation = incoming.location_preferences || {};
  const rawPayment = incoming.payment_preferences || {};

  const defaultPaymentMethod = typeof rawPayment.default_payment_method === 'string'
    ? rawPayment.default_payment_method.toLowerCase()
    : '';

  return {
    customer_id: incoming.customer_id ?? defaults.customer_id,
    notification_preferences: {
      push_notifications: coerceBoolean(
        rawNotifications.push_notifications,
        DEFAULT_NOTIFICATION_PREFS.push_notifications
      ),
      email_notifications: coerceBoolean(
        rawNotifications.email_notifications,
        DEFAULT_NOTIFICATION_PREFS.email_notifications
      ),
      booking_reminders: coerceBoolean(
        rawNotifications.booking_reminders,
        DEFAULT_NOTIFICATION_PREFS.booking_reminders
      ),
      promotional_emails: coerceBoolean(
        rawNotifications.promotional_emails,
        DEFAULT_NOTIFICATION_PREFS.promotional_emails
      ),
    },
    location_preferences: {
      use_current_location: coerceBoolean(
        rawLocation.use_current_location,
        DEFAULT_LOCATION_PREFS.use_current_location
      ),
      default_city: coerceString(
        rawLocation.default_city,
        DEFAULT_LOCATION_PREFS.default_city
      ),
      search_radius_km: coerceNumber(
        rawLocation.search_radius_km,
        DEFAULT_LOCATION_PREFS.search_radius_km
      ),
      allow_location_sharing: coerceBoolean(
        rawLocation.allow_location_sharing,
        DEFAULT_LOCATION_PREFS.allow_location_sharing
      ),
    },
    payment_preferences: {
      default_payment_method: ALLOWED_PAYMENT_METHODS.includes(defaultPaymentMethod)
        ? defaultPaymentMethod
        : DEFAULT_PAYMENT_PREFS.default_payment_method,
      save_payment_methods: coerceBoolean(
        rawPayment.save_payment_methods,
        DEFAULT_PAYMENT_PREFS.save_payment_methods
      ),
      enable_quick_checkout: coerceBoolean(
        rawPayment.enable_quick_checkout,
        DEFAULT_PAYMENT_PREFS.enable_quick_checkout
      ),
      accept_cash: coerceBoolean(
        rawPayment.accept_cash,
        DEFAULT_PAYMENT_PREFS.accept_cash
      ),
    },
    created_at: incoming.created_at ?? defaults.created_at,
    updated_at: incoming.updated_at ?? defaults.updated_at,
  };
};

const useCustomerPreferences = ({
  autoFetch = true,
  alertOnError = false,
  enabled = true,
} = {}) => {
  const [preferences, setPreferences] = useState(buildDefaultPreferences);
  const [loading, setLoading] = useState(Boolean(autoFetch));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const defaults = useMemo(() => buildDefaultPreferences(), []);

  const handleError = useCallback(
    (errorInstance) => {
      const message = handleAPIError(errorInstance);
      setError(message);
      if (alertOnError) {
        Alert.alert('Preferences', message);
      }
      return message;
    },
    [alertOnError]
  );

  const hydrate = useCallback((payload) => {
    const merged = mergeWithDefaults(payload);
    setPreferences(merged);
    return merged;
  }, []);

  const fetchPreferences = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      setIsInitialized(true);
      return {
        success: false,
        error: 'Preferences not available for this user',
      };
    }

    setLoading(true);
    try {
      const response = await customerAPI.getPreferences();
      const payload = response.data?.data || {};
      const merged = hydrate(payload);
      setError(null);
      return { success: true, data: merged };
    } catch (err) {
      const message = handleError(err);
      return { success: false, error: message };
    } finally {
      setLoading(false);
      setIsInitialized(true);
    }
  }, [enabled, handleError, hydrate]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      setIsInitialized(true);
      setPreferences(buildDefaultPreferences());
      return;
    }

    if (autoFetch) {
      fetchPreferences();
    } else {
      setLoading(false);
    }
  }, [autoFetch, enabled, fetchPreferences]);

  const updatePreferences = useCallback(
    async (updates = {}) => {
      if (!enabled) {
        return {
          success: false,
          error: 'Preferences not available for this user',
        };
      }

      setSaving(true);
      try {
        const response = await customerAPI.updatePreferences(updates);
        const payload = response.data?.data || {};
        const merged = hydrate(payload);
        setError(null);
        return { success: true, data: merged };
      } catch (err) {
        const message = handleError(err);
        return { success: false, error: message };
      } finally {
        setSaving(false);
        setIsInitialized(true);
      }
    },
    [enabled, handleError, hydrate]
  );

  const resetToDefaults = useCallback(() => {
    const next = buildDefaultPreferences();
    setPreferences(next);
    return next;
  }, []);

  return {
    preferences,
    defaults,
    loading,
    saving,
    error,
    isInitialized,
    isEnabled: enabled,
    refresh: fetchPreferences,
    updatePreferences,
    resetToDefaults,
    setPreferences: hydrate,
  };
};

export default useCustomerPreferences;
