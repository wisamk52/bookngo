const pool = require('../config/database');

const DEFAULT_NOTIFICATION_PREFS = Object.freeze({
  push_notifications: true,
  email_notifications: true,
  booking_reminders: true,
  promotional_emails: false,
});

const DEFAULT_LOCATION_PREFS = Object.freeze({
  use_current_location: true,
  default_city: '',
  search_radius_km: 25,
  allow_location_sharing: true,
});

const ALLOWED_PAYMENT_METHODS = ['card', 'cash', 'wallet'];

const DEFAULT_PAYMENT_PREFS = Object.freeze({
  default_payment_method: 'card',
  save_payment_methods: true,
  enable_quick_checkout: false,
  accept_cash: true,
});

const clampNumber = (value, { min, max, fallback }) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  if (min !== undefined && numeric < min) {
    return min;
  }
  if (max !== undefined && numeric > max) {
    return max;
  }
  return numeric;
};

const normalizeBoolean = (value, fallback) => {
  if (typeof value === 'boolean') {
    return value;
  }
  return fallback;
};

const normalizeString = (value, fallback) => {
  if (typeof value === 'string') {
    return value.trim();
  }
  return fallback;
};

const normalizeNotificationPrefs = (input = {}) => ({
  push_notifications: normalizeBoolean(
    input.push_notifications,
    DEFAULT_NOTIFICATION_PREFS.push_notifications
  ),
  email_notifications: normalizeBoolean(
    input.email_notifications,
    DEFAULT_NOTIFICATION_PREFS.email_notifications
  ),
  booking_reminders: normalizeBoolean(
    input.booking_reminders,
    DEFAULT_NOTIFICATION_PREFS.booking_reminders
  ),
  promotional_emails: normalizeBoolean(
    input.promotional_emails,
    DEFAULT_NOTIFICATION_PREFS.promotional_emails
  ),
});

const normalizeLocationPrefs = (input = {}) => ({
  use_current_location: normalizeBoolean(
    input.use_current_location,
    DEFAULT_LOCATION_PREFS.use_current_location
  ),
  default_city: normalizeString(
    input.default_city,
    DEFAULT_LOCATION_PREFS.default_city
  ),
  search_radius_km: clampNumber(
    input.search_radius_km,
    { min: 1, max: 100, fallback: DEFAULT_LOCATION_PREFS.search_radius_km }
  ),
  allow_location_sharing: normalizeBoolean(
    input.allow_location_sharing,
    DEFAULT_LOCATION_PREFS.allow_location_sharing
  ),
});

const normalizePaymentPrefs = (input = {}) => {
  const requestedMethod = typeof input.default_payment_method === 'string'
    ? input.default_payment_method.toLowerCase()
    : '';

  return {
    default_payment_method: ALLOWED_PAYMENT_METHODS.includes(requestedMethod)
      ? requestedMethod
      : DEFAULT_PAYMENT_PREFS.default_payment_method,
    save_payment_methods: normalizeBoolean(
      input.save_payment_methods,
      DEFAULT_PAYMENT_PREFS.save_payment_methods
    ),
    enable_quick_checkout: normalizeBoolean(
      input.enable_quick_checkout,
      DEFAULT_PAYMENT_PREFS.enable_quick_checkout
    ),
    accept_cash: normalizeBoolean(
      input.accept_cash,
      DEFAULT_PAYMENT_PREFS.accept_cash
    ),
  };
};

const buildDefaultPreferences = (overrides = {}) => ({
  customer_id: overrides.customer_id || null,
  notification_preferences: normalizeNotificationPrefs(
    overrides.notification_preferences
  ),
  location_preferences: normalizeLocationPrefs(
    overrides.location_preferences
  ),
  payment_preferences: normalizePaymentPrefs(
    overrides.payment_preferences
  ),
  created_at: overrides.created_at || null,
  updated_at: overrides.updated_at || null,
});

const mergePreferences = (current, updates = {}) => {
  const nextNotification = updates.notification_preferences
    ? normalizeNotificationPrefs({
        ...current.notification_preferences,
        ...updates.notification_preferences,
      })
    : current.notification_preferences;

  const nextLocation = updates.location_preferences
    ? normalizeLocationPrefs({
        ...current.location_preferences,
        ...updates.location_preferences,
      })
    : current.location_preferences;

  const nextPayment = updates.payment_preferences
    ? normalizePaymentPrefs({
        ...current.payment_preferences,
        ...updates.payment_preferences,
      })
    : current.payment_preferences;

  return {
    ...current,
    notification_preferences: nextNotification,
    location_preferences: nextLocation,
    payment_preferences: nextPayment,
  };
};

class CustomerPreference {
  static async findRawByCustomerId(customerId) {
    const query = `
      SELECT customer_id,
             notification_preferences,
             location_preferences,
             payment_preferences,
             created_at,
             updated_at
      FROM customer_preferences
      WHERE customer_id = $1
      LIMIT 1
    `;
    const { rows } = await pool.query(query, [customerId]);
    return rows[0] || null;
  }

  static normalizeRow(row, customerId) {
    if (!row) {
      return buildDefaultPreferences({ customer_id: customerId });
    }

    return buildDefaultPreferences({
      customer_id: row.customer_id || customerId,
      notification_preferences: row.notification_preferences || {},
      location_preferences: row.location_preferences || {},
      payment_preferences: row.payment_preferences || {},
      created_at: row.created_at || null,
      updated_at: row.updated_at || null,
    });
  }

  static async getByCustomerId(customerId) {
    const row = await this.findRawByCustomerId(customerId);
    return this.normalizeRow(row, customerId);
  }

  static async upsert(customerId, updates = {}) {
    const current = await this.getByCustomerId(customerId);
    const next = mergePreferences(current, updates);

    const query = `
      INSERT INTO customer_preferences (
        customer_id,
        notification_preferences,
        location_preferences,
        payment_preferences
      )
      VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb)
      ON CONFLICT (customer_id) DO UPDATE
        SET notification_preferences = EXCLUDED.notification_preferences,
            location_preferences = EXCLUDED.location_preferences,
            payment_preferences = EXCLUDED.payment_preferences,
            updated_at = CURRENT_TIMESTAMP
      RETURNING notification_preferences,
                location_preferences,
                payment_preferences,
                created_at,
                updated_at
    `;

    const params = [
      customerId,
      JSON.stringify(next.notification_preferences),
      JSON.stringify(next.location_preferences),
      JSON.stringify(next.payment_preferences),
    ];

    const { rows } = await pool.query(query, params);
    const row = rows[0] || null;

    return this.normalizeRow(
      row ? { ...row, customer_id: customerId } : null,
      customerId
    );
  }
}

CustomerPreference.DEFAULTS = buildDefaultPreferences();
CustomerPreference.ALLOWED_PAYMENT_METHODS = ALLOWED_PAYMENT_METHODS;

module.exports = CustomerPreference;
