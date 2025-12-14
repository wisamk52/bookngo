const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Notification {
  /**
   * Create a new notification
   * @param {object} notificationData - Notification data
   * @returns {Promise<object>} - Created notification
   */
  static async create(notificationData) {
    const { user_id, message, type } = notificationData;
    const notificationId = uuidv4();

    const query = `
      INSERT INTO notifications (notification_id, user_id, message, type)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;

    const result = await pool.query(query, [notificationId, user_id, message, type]);
    return result.rows[0];
  }

  /**
   * Find notifications by user ID
   * @param {string} userId - User ID
   * @param {object} options - Query options
   * @returns {Promise<Array>} - Array of notifications
   */
  static async findByUserId(userId, options = {}) {
    let query = 'SELECT * FROM notifications WHERE user_id = $1';
    const values = [userId];
    let paramCount = 2;

    if (options.is_read !== undefined) {
      query += ` AND is_read = $${paramCount}`;
      values.push(options.is_read);
      paramCount++;
    }

    if (options.type) {
      query += ` AND type = $${paramCount}`;
      values.push(options.type);
      paramCount++;
    }

    query += ' ORDER BY created_at DESC';

    if (options.limit) {
      query += ` LIMIT $${paramCount}`;
      values.push(options.limit);
      paramCount++;
    }

    if (options.offset) {
      query += ` OFFSET $${paramCount}`;
      values.push(options.offset);
    }

    const result = await pool.query(query, values);
    return result.rows;
  }

  /**
   * Mark notification as read
   * @param {string} notificationId - Notification ID
   * @returns {Promise<boolean>} - Success status
   */
  static async markAsRead(notificationId, userId) {
    const query = `
      UPDATE notifications
      SET is_read = true
      WHERE notification_id = $1 AND user_id = $2
    `;
    const result = await pool.query(query, [notificationId, userId]);
    return result.rowCount > 0;
  }

  /**
   * Mark all notifications as read for a user
   * @param {string} userId - User ID
   * @returns {Promise<number>} - Number of notifications marked as read
   */
  static async markAllAsRead(userId) {
    const query = 'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false';
    const result = await pool.query(query, [userId]);
    return result.rowCount;
  }

  /**
   * Delete notification
   * @param {string} notificationId - Notification ID
   * @returns {Promise<boolean>} - Success status
   */
  static async delete(notificationId, userId) {
    const query = `
      DELETE FROM notifications
      WHERE notification_id = $1 AND user_id = $2
    `;
    const result = await pool.query(query, [notificationId, userId]);
    return result.rowCount > 0;
  }

  /**
   * Find notification by ID for a specific user
   * @param {string} notificationId - Notification ID
   * @param {string} userId - User ID
   * @returns {Promise<object|null>} - Notification or null
   */
  static async findByIdForUser(notificationId, userId) {
    const query = `
      SELECT * FROM notifications
      WHERE notification_id = $1 AND user_id = $2
    `;
    const result = await pool.query(query, [notificationId, userId]);
    return result.rows[0] || null;
  }

  /**
   * Get unread notification count for a user
   * @param {string} userId - User ID
   * @returns {Promise<number>} - Unread notification count
   */
  static async getUnreadCount(userId) {
    const query = 'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false';
    const result = await pool.query(query, [userId]);
    return parseInt(result.rows[0].count);
  }

  /**
   * Create booking confirmation notification
   * @param {string} userId - User ID
   * @param {object} appointmentDetails - Appointment details
   * @returns {Promise<object>} - Created notification
   */
  static async createBookingConfirmation(userId, appointmentDetails) {
    const message = `Your booking for ${appointmentDetails.service_name} on ${new Date(appointmentDetails.start_time).toLocaleDateString()} at ${new Date(appointmentDetails.start_time).toLocaleTimeString()} has been confirmed.`;
    
    return await this.create({
      user_id: userId,
      message,
      type: 'booking_confirmation'
    });
  }

  /**
   * Create booking update notification
   * @param {string} userId - User ID
   * @param {object} appointmentDetails - Appointment details
   * @param {string} updateType - Type of update (cancelled, rescheduled, etc.)
   * @returns {Promise<object>} - Created notification
   */
  static async createBookingUpdate(userId, appointmentDetails, updateType) {
    let message;
    
    switch (updateType) {
      case 'cancelled':
        message = `Your booking for ${appointmentDetails.service_name} on ${new Date(appointmentDetails.start_time).toLocaleDateString()} has been cancelled.`;
        break;
      case 'rescheduled':
        message = `Your booking for ${appointmentDetails.service_name} has been rescheduled to ${new Date(appointmentDetails.start_time).toLocaleDateString()} at ${new Date(appointmentDetails.start_time).toLocaleTimeString()}.`;
        break;
      case 'completed':
        message = `Your booking for ${appointmentDetails.service_name} has been completed. Thank you for choosing our service!`;
        break;
      default:
        message = `Your booking for ${appointmentDetails.service_name} has been updated.`;
    }

    return await this.create({
      user_id: userId,
      message,
      type: 'booking_update'
    });
  }

  /**
   * Create new booking notification for business owner
   * @param {string} businessOwnerUserId - Business owner user ID
   * @param {object} appointmentDetails - Appointment details
   * @returns {Promise<object>} - Created notification
   */
  static async createNewBookingNotification(businessOwnerUserId, appointmentDetails) {
    const message = `New booking received for ${appointmentDetails.service_name} on ${new Date(appointmentDetails.start_time).toLocaleDateString()} at ${new Date(appointmentDetails.start_time).toLocaleTimeString()} from ${appointmentDetails.customer_name}.`;
    
    return await this.create({
      user_id: businessOwnerUserId,
      message,
      type: 'new_booking'
    });
  }

  /**
   * Delete old notifications (older than specified days)
   * @param {number} days - Number of days
   * @returns {Promise<number>} - Number of deleted notifications
   */
  static async deleteOldNotifications(days = 30) {
    const query = `
      DELETE FROM notifications 
      WHERE created_at < NOW() - INTERVAL '${days} days'
    `;
    const result = await pool.query(query);
    return result.rowCount;
  }
}

module.exports = Notification;
