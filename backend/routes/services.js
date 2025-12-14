const express = require('express');
const router = express.Router();

const serviceController = require('../controllers/serviceController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { validateService } = require('../middleware/validation');
const { serviceImageUpload } = require('../middleware/uploads');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   POST /api/services
 * @desc    Create a new service
 * @access  Private (Business Owner only)
 */
router.post('/', 
  authenticateToken, 
  requireRole('business_owner'),
  serviceImageUpload,
  validateService,
  asyncHandler(serviceController.createService)
);

/**
 * @route   GET /api/services/my-services
 * @desc    Get services for the authenticated business owner
 * @access  Private (Business Owner only)
 */
router.get('/my-services', 
  authenticateToken, 
  requireRole('business_owner'),
  asyncHandler(serviceController.getMyServices)
);

/**
 * @route   GET /api/services/search
 * @desc    Search services (public endpoint)
 * @access  Public
 */
router.get('/search', asyncHandler(serviceController.searchServices));

/**
 * @route   GET /api/services/business-owner/:businessOwnerId
 * @desc    Get services by business owner ID (public endpoint)
 * @access  Public
 */
router.get('/business-owner/:businessOwnerId', 
  [
    require('express-validator').param('businessOwnerId')
      .isUUID()
      .withMessage('Invalid business owner ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(serviceController.getServicesByBusinessOwner)
);

/**
 * @route   GET /api/services/:serviceId
 * @desc    Get service by ID
 * @access  Public
 */
router.get('/:serviceId', 
  [
    require('express-validator').param('serviceId')
      .isUUID()
      .withMessage('Invalid service ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(serviceController.getServiceById)
);

/**
 * @route   PUT /api/services/:serviceId
 * @desc    Update service
 * @access  Private (Business Owner only)
 */
router.put('/:serviceId', 
  authenticateToken, 
  requireRole('business_owner'),
  [
    require('express-validator').param('serviceId')
      .isUUID()
      .withMessage('Invalid service ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  serviceImageUpload,
  validateService,
  asyncHandler(serviceController.updateService)
);

/**
 * @route   DELETE /api/services/:serviceId
 * @desc    Delete service
 * @access  Private (Business Owner only)
 */
router.delete('/:serviceId', 
  authenticateToken, 
  requireRole('business_owner'),
  [
    require('express-validator').param('serviceId')
      .isUUID()
      .withMessage('Invalid service ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(serviceController.deleteService)
);

module.exports = router;
