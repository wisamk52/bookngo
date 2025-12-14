const express = require('express');
const router = express.Router();

const chatController = require('../controllers/chatController');
const { authenticateToken } = require('../middleware/auth');
const { body, param } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validation');
const asyncHandler = require('../utils/asyncHandler');

const attachIo = (req, res, next) => {
  req.io = req.app.get('io');
  next();
};

const validateMessage = [
  body('recipient_id')
    .isUUID()
    .withMessage('recipient_id must be a valid UUID'),
  body('body')
    .isLength({ min: 1, max: 5000 })
    .withMessage('Message body cannot be empty or exceed 5000 characters'),
  handleValidationErrors,
];

const validateMarkRead = [
  param('conversationId')
    .isUUID()
    .withMessage('Invalid conversation ID'),
  body('messageIds')
    .isArray({ min: 1 })
    .withMessage('messageIds must be a non-empty array'),
  body('messageIds.*')
    .isUUID()
    .withMessage('Each messageId must be a valid UUID'),
  handleValidationErrors,
];

router.get('/conversations', authenticateToken, asyncHandler(chatController.listConversations));
router.post('/messages', authenticateToken, attachIo, validateMessage, asyncHandler(chatController.sendMessage));
router.get('/conversations/:otherUserId/messages',
  authenticateToken,
  [
    param('otherUserId')
      .isUUID()
      .withMessage('Invalid user ID'),
    handleValidationErrors
  ],
  asyncHandler(chatController.getConversationMessages));
router.post('/conversations/:conversationId/read', authenticateToken, attachIo, validateMarkRead, asyncHandler(chatController.markMessagesRead));

module.exports = router;
