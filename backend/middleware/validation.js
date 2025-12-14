const { body, validationResult } = require('express-validator');
const { timePattern } = require('../utils/time');

/**
 * Middleware to handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

/**
 * Validation rules for user registration
 */
const validateUserRegistration = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .isIn(['business_owner', 'customer'])
    .withMessage('Role must be either business_owner or customer'),
  handleValidationErrors
];

/**
 * Validation rules for user login
 */
const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

/**
 * Validation rules for business owner profile
 */
const validateBusinessOwnerProfile = [
  body('business_name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Business name must be between 2 and 255 characters'),
  body('category_id')
    .isUUID()
    .withMessage('Category ID must be a valid UUID'),
  body('contact_info')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Contact info must not exceed 255 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  handleValidationErrors
];

/**
 * Validation rules for customer profile
 */
const validateCustomerProfile = [
  body('first_name')
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('First name is required and must not exceed 255 characters'),
  body('last_name')
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage('Last name is required and must not exceed 255 characters'),
  handleValidationErrors
];

/**
 * Validation rules for service creation/update
 */
const validateService = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Service name must be between 2 and 255 characters'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('duration_minutes')
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must not exceed 1000 characters'),
  handleValidationErrors
];

/**
 * Validation rules for appointment booking
 */
const validateAppointment = [
  body('service_id')
    .isUUID()
    .withMessage('Service ID must be a valid UUID'),
  body('start_time')
    .isISO8601()
    .withMessage('Start time must be a valid ISO 8601 date'),
  handleValidationErrors
];

/**
 * Validation rules for availability slots
 */
const validateAvailabilitySlot = [
  body('day_of_week')
    .isInt({ min: 0, max: 6 })
    .withMessage('day_of_week must be an integer between 0 (Sunday) and 6 (Saturday)'),
  body('start_time')
    .matches(timePattern)
    .withMessage('start_time must be in HH:MM format'),
  body('end_time')
    .matches(timePattern)
    .withMessage('end_time must be in HH:MM format'),
  handleValidationErrors
];

const validateCustomerPreferences = [
  body('notification_preferences')
    .optional()
    .isObject()
    .withMessage('notification_preferences must be an object'),
  body('notification_preferences.push_notifications')
    .optional()
    .isBoolean()
    .withMessage('push_notifications must be a boolean'),
  body('notification_preferences.email_notifications')
    .optional()
    .isBoolean()
    .withMessage('email_notifications must be a boolean'),
  body('notification_preferences.booking_reminders')
    .optional()
    .isBoolean()
    .withMessage('booking_reminders must be a boolean'),
  body('notification_preferences.promotional_emails')
    .optional()
    .isBoolean()
    .withMessage('promotional_emails must be a boolean'),
  body('location_preferences')
    .optional()
    .isObject()
    .withMessage('location_preferences must be an object'),
  body('location_preferences.use_current_location')
    .optional()
    .isBoolean()
    .withMessage('use_current_location must be a boolean'),
  body('location_preferences.default_city')
    .optional()
    .isString()
    .isLength({ max: 255 })
    .withMessage('default_city must be a string up to 255 characters'),
  body('location_preferences.search_radius_km')
    .optional()
    .isFloat({ min: 1, max: 100 })
    .withMessage('search_radius_km must be a number between 1 and 100')
    .toFloat(),
  body('location_preferences.allow_location_sharing')
    .optional()
    .isBoolean()
    .withMessage('allow_location_sharing must be a boolean'),
  body('payment_preferences')
    .optional()
    .isObject()
    .withMessage('payment_preferences must be an object'),
  body('payment_preferences.default_payment_method')
    .optional()
    .isIn(['card', 'cash', 'wallet'])
    .withMessage('default_payment_method must be one of: card, cash, wallet'),
  body('payment_preferences.save_payment_methods')
    .optional()
    .isBoolean()
    .withMessage('save_payment_methods must be a boolean'),
  body('payment_preferences.enable_quick_checkout')
    .optional()
    .isBoolean()
    .withMessage('enable_quick_checkout must be a boolean'),
  body('payment_preferences.accept_cash')
    .optional()
    .isBoolean()
    .withMessage('accept_cash must be a boolean'),
  handleValidationErrors
];

module.exports = {
  validateUserRegistration,
  validateUserLogin,
  validateBusinessOwnerProfile,
  validateCustomerProfile,
  validateService,
  validateAppointment,
  validateAvailabilitySlot,
  validateCustomerPreferences,
  handleValidationErrors
};
