const express = require('express');
const router = express.Router();

const appointmentController = require('../controllers/appointmentController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { validateAppointment } = require('../middleware/validation');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   POST /api/appointments
 * @desc    Create a new appointment (booking)
 * @access  Private (Customer only)
 */
router.post('/', 
  authenticateToken, 
  requireRole('customer'),
  validateAppointment,
  asyncHandler(appointmentController.createAppointment)
);

/**
 * @route   GET /api/appointments/:appointmentId
 * @desc    Get appointment by ID
 * @access  Private (Customer or Business Owner who owns the appointment)
 */
router.get('/:appointmentId', 
  authenticateToken,
  [
    require('express-validator').param('appointmentId')
      .isUUID()
      .withMessage('Invalid appointment ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(appointmentController.getAppointmentById)
);

/**
 * @route   PUT /api/appointments/:appointmentId/status
 * @desc    Update appointment status
 * @access  Private (Business Owner or Customer for cancellation)
 */
router.put('/:appointmentId/status', 
  authenticateToken,
  [
    require('express-validator').param('appointmentId')
      .isUUID()
      .withMessage('Invalid appointment ID'),
    require('express-validator').body('status')
      .isIn(['pending', 'confirmed', 'cancelled', 'completed'])
      .withMessage('Status must be one of: pending, confirmed, cancelled, completed'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(appointmentController.updateAppointmentStatus)
);

/**
 * @route   PUT /api/appointments/:appointmentId/cancel
 * @desc    Cancel appointment
 * @access  Private (Customer or Business Owner who owns the appointment)
 */
router.put('/:appointmentId/cancel', 
  authenticateToken,
  [
    require('express-validator').param('appointmentId')
      .isUUID()
      .withMessage('Invalid appointment ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(appointmentController.cancelAppointment)
);

/**
 * @route   GET /api/appointments/services/:serviceId/available-slots
 * @desc    Get available time slots for a service
 * @access  Public
 */
router.get('/services/:serviceId/available-slots', 
  [
    require('express-validator').param('serviceId')
      .isUUID()
      .withMessage('Invalid service ID'),
    require('express-validator').query('date')
      .isISO8601()
      .withMessage('Date must be in ISO 8601 format (YYYY-MM-DD)'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(appointmentController.getAvailableSlots)
);

module.exports = router;
