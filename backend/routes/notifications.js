const express = require('express');
const router = express.Router();

const notificationController = require('../controllers/notificationController');
const { authenticateToken } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   GET /api/notifications
 * @desc    Get notifications for the authenticated user
 * @access  Private
 */
router.get('/', 
  authenticateToken,
  asyncHandler(notificationController.getNotifications)
);

/**
 * @route   GET /api/notifications/unread-count
 * @desc    Get unread notification count
 * @access  Private
 */
router.get('/unread-count', 
  authenticateToken,
  asyncHandler(notificationController.getUnreadCount)
);

/**
 * @route   PUT /api/notifications/:notificationId/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.put('/:notificationId/read', 
  authenticateToken,
  [
    require('express-validator').param('notificationId')
      .isUUID()
      .withMessage('Invalid notification ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(notificationController.markAsRead)
);

/**
 * @route   PUT /api/notifications/mark-all-read
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.put('/mark-all-read', 
  authenticateToken,
  asyncHandler(notificationController.markAllAsRead)
);

/**
 * @route   DELETE /api/notifications/:notificationId
 * @desc    Delete notification
 * @access  Private
 */
router.delete('/:notificationId', 
  authenticateToken,
  [
    require('express-validator').param('notificationId')
      .isUUID()
      .withMessage('Invalid notification ID'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(notificationController.deleteNotification)
);

/**
 * @route   POST /api/notifications
 * @desc    Create a custom notification (for testing)
 * @access  Private
 */
router.post('/', 
  authenticateToken,
  [
    require('express-validator').body('message')
      .trim()
      .isLength({ min: 1, max: 1000 })
      .withMessage('Message must be between 1 and 1000 characters'),
    require('express-validator').body('type')
      .optional()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Type must not exceed 100 characters'),
    require('../middleware/validation').handleValidationErrors
  ],
  asyncHandler(notificationController.createNotification)
);

module.exports = router;
