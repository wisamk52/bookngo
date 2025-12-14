const express = require('express');
const router = express.Router();

const businessOwnerController = require('../controllers/businessOwnerController');
const availabilityController = require('../controllers/availabilityController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const {
  validateBusinessOwnerProfile,
  validateAvailabilitySlot,
  handleValidationErrors
} = require('../middleware/validation');
const asyncHandler = require('../utils/asyncHandler');
const businessRatingController = require('../controllers/businessRatingController');
const { businessLogoUpload } = require('../middleware/uploads');

/**
 * @route   PUT /api/business-owners/profile
 * @desc    Create or update business owner profile
 * @access  Private (Business Owner only)
 */
router.put('/profile', 
  authenticateToken, 
  requireRole('business_owner'),
  businessLogoUpload,
  validateBusinessOwnerProfile,
  asyncHandler(businessOwnerController.updateProfile)
);

/**
 * @route   GET /api/business-owners/profile
 * @desc    Get business owner profile
 * @access  Private (Business Owner only)
 */
router.get('/profile', 
  authenticateToken, 
  requireRole('business_owner'),
  asyncHandler(businessOwnerController.getProfile)
);

/**
 * @route   GET /api/business-owners/dashboard
 * @desc    Get business owner dashboard data
 * @access  Private (Business Owner only)
 */
router.get('/dashboard', 
  authenticateToken, 
  requireRole('business_owner'),
  asyncHandler(businessOwnerController.getDashboard)
);

/**
 * @route   GET /api/business-owners/availability
 * @desc    Get business owner availability slots
 * @access  Private (Business Owner only)
 */
router.get('/availability',
  authenticateToken,
  requireRole('business_owner'),
  asyncHandler(availabilityController.getMyAvailability)
);

/**
 * @route   POST /api/business-owners/availability
 * @desc    Create a new availability slot
 * @access  Private (Business Owner only)
 */
router.post('/availability',
  authenticateToken,
  requireRole('business_owner'),
  validateAvailabilitySlot,
  asyncHandler(availabilityController.createAvailabilitySlot)
);

/**
 * @route   PUT /api/business-owners/availability/:availabilityId
 * @desc    Update an availability slot
 * @access  Private (Business Owner only)
 */
router.put('/availability/:availabilityId',
  authenticateToken,
  requireRole('business_owner'),
  [
    require('express-validator').param('availabilityId')
      .isUUID()
      .withMessage('Invalid availability ID'),
    handleValidationErrors
  ],
  validateAvailabilitySlot,
  asyncHandler(availabilityController.updateAvailabilitySlot)
);

/**
 * @route   DELETE /api/business-owners/availability/:availabilityId
 * @desc    Delete an availability slot
 * @access  Private (Business Owner only)
 */
router.delete('/availability/:availabilityId',
  authenticateToken,
  requireRole('business_owner'),
  [
    require('express-validator').param('availabilityId')
      .isUUID()
      .withMessage('Invalid availability ID'),
    handleValidationErrors
  ],
  asyncHandler(availabilityController.deleteAvailabilitySlot)
);

/**
 * @route   GET /api/business-owners/appointments
 * @desc    Get business owner appointments
 * @access  Private (Business Owner only)
 */
router.get('/appointments', 
  authenticateToken, 
  requireRole('business_owner'),
  asyncHandler(businessOwnerController.getAppointments)
);

/**
 * @route   PUT /api/business-owners/appointments/:appointmentId/status
 * @desc    Update appointment status
 * @access  Private (Business Owner only)
 */
router.put('/appointments/:appointmentId/status', 
  authenticateToken, 
  requireRole('business_owner'),
  [
    require('express-validator').body('status')
      .isIn(['pending', 'confirmed', 'cancelled', 'completed'])
      .withMessage('Status must be one of: pending, confirmed, cancelled, completed'),
    require('express-validator').param('appointmentId')
      .isUUID()
      .withMessage('Invalid appointment ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(businessOwnerController.updateAppointmentStatus)
);

/**
 * @route   GET /api/business-owners/search
 * @desc    Search business owners (public endpoint)
 * @access  Public
 */
router.get('/search', asyncHandler(businessOwnerController.searchBusinessOwners));

router.post('/:businessOwnerId/ratings',
  authenticateToken,
  requireRole('customer'),
  [
    require('express-validator').param('businessOwnerId')
      .isUUID()
      .withMessage('Invalid business owner ID'),
    require('express-validator').body('rating')
      .isFloat({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5'),
    require('express-validator').body('comment')
      .optional()
      .isLength({ max: 1000 })
      .withMessage('Comment must not exceed 1000 characters'),
    handleValidationErrors
  ],
  asyncHandler(businessRatingController.submitRating)
);

router.get('/:businessOwnerId/ratings',
  authenticateToken,
  [
    require('express-validator').param('businessOwnerId')
      .isUUID()
      .withMessage('Invalid business owner ID'),
    handleValidationErrors
  ],
  asyncHandler(businessRatingController.getRatingsForBusiness)
);

/**
router.get('/:businessOwnerId/availability',
  [
    require('express-validator').param('businessOwnerId')
      .isUUID()
      .withMessage('Invalid business owner ID'),
    handleValidationErrors
  ],
  asyncHandler(availabilityController.getAvailabilityForPublic)
);

/**
 * @route   GET /api/business-owners/:businessOwnerId
 * @desc    Get public business owner profile
 * @access  Public
 */
router.get('/:businessOwnerId', 
  [
    require('express-validator').param('businessOwnerId')
      .isUUID()
      .withMessage('Invalid business owner ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(businessOwnerController.getPublicProfile)
);

module.exports = router;
