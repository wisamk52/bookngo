const Notification = require('../models/Notification');
const { toInteger } = require('../utils/parsers');
const { AppError } = require('../utils/errors');

/**
 * Get notifications for the authenticated user
 */
const getNotifications = async (req, res) => {
  const userId = req.user.user_id;
  const {
    is_read,
    type,
    limit = 20,
    offset = 0,
  } = req.query;

  const options = {
    is_read: is_read !== undefined ? is_read === 'true' : undefined,
    type,
    limit: toInteger(limit, 20),
    offset: toInteger(offset, 0),
  };

  const notifications = await Notification.findByUserId(userId, options);

  res.json({
    success: true,
    data: notifications,
  });
};

/**
 * Get unread notification count
 */
const getUnreadCount = async (req, res) => {
  const userId = req.user.user_id;

  const unreadCount = await Notification.getUnreadCount(userId);

  res.json({
    success: true,
    data: { unread_count: unreadCount },
  });
};

/**
 * Mark notification as read
 */
const markAsRead = async (req, res) => {
  const { notificationId } = req.params;
  const userId = req.user.user_id;

  const notification = await Notification.findByIdForUser(notificationId, userId);

  if (!notification) {
    throw new AppError('Notification not found or does not belong to you', 404);
  }

  const marked = await Notification.markAsRead(notificationId, userId);
  if (!marked) {
    throw new AppError('Failed to mark notification as read', 500);
  }

  res.json({
    success: true,
    message: 'Notification marked as read',
  });
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async (req, res) => {
  const userId = req.user.user_id;

  const markedCount = await Notification.markAllAsRead(userId);

  res.json({
    success: true,
    message: `${markedCount} notifications marked as read`,
    data: { marked_count: markedCount },
  });
};

/**
 * Delete notification
 */
const deleteNotification = async (req, res) => {
  const { notificationId } = req.params;
  const userId = req.user.user_id;

  const notification = await Notification.findByIdForUser(notificationId, userId);

  if (!notification) {
    throw new AppError('Notification not found or does not belong to you', 404);
  }

  const deleted = await Notification.delete(notificationId, userId);
  if (!deleted) {
    throw new AppError('Failed to delete notification', 500);
  }

  res.json({
    success: true,
    message: 'Notification deleted successfully',
  });
};

/**
 * Create a custom notification (for testing or admin purposes)
 */
const createNotification = async (req, res) => {
  const { message, type } = req.body;
  const userId = req.user.user_id;

  const notification = await Notification.create({
    user_id: userId,
    message,
    type: type || 'general',
  });

  res.status(201).json({
    success: true,
    message: 'Notification created successfully',
    data: notification,
  });
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  createNotification
};
