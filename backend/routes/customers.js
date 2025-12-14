const express = require('express');
const router = express.Router();

const customerController = require('../controllers/customerController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { validateCustomerProfile, validateCustomerPreferences } = require('../middleware/validation');
const asyncHandler = require('../utils/asyncHandler');
const { customerProfileUpload } = require('../middleware/uploads');

/**
 * @route   PUT /api/customers/profile
 * @desc    Create or update customer profile
 * @access  Private (Customer only)
 */
router.put('/profile', 
  authenticateToken, 
  requireRole('customer'),
  customerProfileUpload,
  validateCustomerProfile,
  asyncHandler(customerController.updateProfile)
);

/**
 * @route   GET /api/customers/profile
 * @desc    Get customer profile
 * @access  Private (Customer only)
 */
router.get('/profile', 
  authenticateToken, 
  requireRole('customer'),
  asyncHandler(customerController.getProfile)
);

/**
 * @route   GET /api/customers/dashboard
 * @desc    Get customer dashboard data
 * @access  Private (Customer only)
 */
router.get('/dashboard', 
  authenticateToken, 
  requireRole('customer'),
  asyncHandler(customerController.getDashboard)
);

/**
 * @route   GET /api/customers/appointments
 * @desc    Get customer appointments
 * @access  Private (Customer only)
 */
router.get('/appointments', 
  authenticateToken, 
  requireRole('customer'),
  asyncHandler(customerController.getAppointments)
);

/**
 * @route   GET /api/customers/booking-history
 * @desc    Get customer booking history
 * @access  Private (Customer only)
 */
router.get('/booking-history', 
  authenticateToken, 
  requireRole('customer'),
  asyncHandler(customerController.getBookingHistory)
);

/**
 * @route   GET /api/customers/favorites
 * @desc    Get favorite services for the customer
 * @access  Private (Customer only)
 */
router.get('/favorites',
  authenticateToken,
  requireRole('customer'),
  asyncHandler(customerController.listFavoriteServices)
);

/**
 * @route   POST /api/customers/favorites
 * @desc    Add a service to favorites
 * @access  Private (Customer only)
 */
router.post('/favorites',
  authenticateToken,
  requireRole('customer'),
  [
    require('express-validator').body('service_id')
      .isUUID()
      .withMessage('service_id must be a valid UUID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(customerController.addFavoriteService)
);

/**
 * @route   DELETE /api/customers/favorites/:serviceId
 * @desc    Remove a service from favorites
 * @access  Private (Customer only)
 */
router.delete('/favorites/:serviceId',
  authenticateToken,
  requireRole('customer'),
  [
    require('express-validator').param('serviceId')
      .isUUID()
      .withMessage('Invalid service ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(customerController.removeFavoriteService)
);

/**
 * @route   GET /api/customers/favorite-businesses
 * @desc    Get favorite businesses for the customer
 * @access  Private (Customer only)
 */
router.get('/favorite-businesses',
  authenticateToken,
  requireRole('customer'),
  asyncHandler(customerController.listFavoriteBusinesses)
);

/**
 * @route   POST /api/customers/favorite-businesses
 * @desc    Add a business to favorites
 * @access  Private (Customer only)
 */
router.post('/favorite-businesses',
  authenticateToken,
  requireRole('customer'),
  [
    require('express-validator').body('business_owner_id')
      .isUUID()
      .withMessage('business_owner_id must be a valid UUID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(customerController.addFavoriteBusiness)
);

/**
 * @route   DELETE /api/customers/favorite-businesses/:businessOwnerId
 * @desc    Remove a business from favorites
 * @access  Private (Customer only)
 */
router.delete('/favorite-businesses/:businessOwnerId',
  authenticateToken,
  requireRole('customer'),
  [
    require('express-validator').param('businessOwnerId')
      .isUUID()
      .withMessage('Invalid business owner ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(customerController.removeFavoriteBusiness)
);

/**
 * @route   GET /api/customers/preferences
 * @desc    Get customer preferences
 * @access  Private (Customer only)
 */
router.get('/preferences',
  authenticateToken,
  requireRole('customer'),
  asyncHandler(customerController.getPreferences)
);

/**
 * @route   PUT /api/customers/preferences
 * @desc    Update customer preferences
 * @access  Private (Customer only)
 */
router.put('/preferences',
  authenticateToken,
  requireRole('customer'),
  validateCustomerPreferences,
  asyncHandler(customerController.updatePreferences)
);

/**
 * @route   PUT /api/customers/appointments/:appointmentId/cancel
 * @desc    Cancel appointment
 * @access  Private (Customer only)
 */
router.put('/appointments/:appointmentId/cancel', 
  authenticateToken, 
  requireRole('customer'),
  [
    require('express-validator').param('appointmentId')
      .isUUID()
      .withMessage('Invalid appointment ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(customerController.cancelAppointment)
);

module.exports = router;
