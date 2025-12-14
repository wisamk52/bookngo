const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { resolveExecutor } = require('../utils/db');

class Customer {
  /**
   * Create a new customer profile
   * @param {object} profileData - Customer profile data
   * @returns {Promise<object>} - Created customer profile
   */
  static async create(profileData, executor) {
    const {
      user_id,
      first_name,
      last_name,
      profile_image_url,
      profile_image_storage_path
    } = profileData;

    const customerId = uuidv4();
    const db = resolveExecutor(executor);

    const query = `
      INSERT INTO customers (
        customer_id, user_id, first_name, last_name, profile_image_url, profile_image_storage_path
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const result = await db.query(query, [
      customerId,
      user_id,
      first_name,
      last_name,
      profile_image_url || null,
      profile_image_storage_path || null
    ]);

    return result.rows[0];
  }

  /**
   * Find customer by user ID
   * @param {string} userId - User ID
   * @returns {Promise<object|null>} - Customer or null
   */
  static async findByUserId(userId, executor) {
    const query = 'SELECT * FROM customers WHERE user_id = $1';
    const db = resolveExecutor(executor);
    const result = await db.query(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Find customer by ID
   * @param {string} customerId - Customer ID
   * @returns {Promise<object|null>} - Customer or null
   */
  static async findById(customerId, executor) {
    const query = 'SELECT * FROM customers WHERE customer_id = $1';
    const db = resolveExecutor(executor);
    const result = await db.query(query, [customerId]);
    return result.rows[0] || null;
  }

  /**
   * Update customer profile
   * @param {string} customerId - Customer ID
   * @param {object} updateData - Data to update
   * @returns {Promise<object|null>} - Updated customer or null
   */
  static async update(customerId, updateData, executor) {
    const allowedFields = [
      'first_name',
      'last_name',
      'profile_image_url',
      'profile_image_storage_path'
    ];

    const updateFields = [];
    const values = [];
    let paramCount = 1;

    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key) && updateData[key] !== undefined) {
        updateFields.push(`${key} = $${paramCount}`);
        values.push(updateData[key]);
        paramCount++;
      }
    });

    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(customerId);

    const query = `
      UPDATE customers 
      SET ${updateFields.join(', ')}
      WHERE customer_id = $${paramCount}
      RETURNING *
    `;

    const db = resolveExecutor(executor);
    const result = await db.query(query, values);
    return result.rows[0] || null;
  }

  /**
   * Get customer booking history
   * @param {string} customerId - Customer ID
   * @param {object} options - Query options
   * @returns {Promise<Array>} - Array of appointments
   */
  static async getBookingHistory(customerId, options = {}, executor) {
    let query = `
      SELECT a.*, s.name as service_name, s.price, s.duration_minutes,
             bo.business_name, bo.contact_info
      FROM appointments a
      JOIN services s ON a.service_id = s.service_id
      JOIN business_owners bo ON a.business_owner_id = bo.business_owner_id
      WHERE a.customer_id = $1
    `;

    const values = [customerId];
    let paramCount = 2;

    if (options.status) {
      query += ` AND a.status = $${paramCount}`;
      values.push(options.status);
      paramCount++;
    }

    if (options.from_date) {
      query += ` AND a.start_time >= $${paramCount}`;
      values.push(options.from_date);
      paramCount++;
    }

    if (options.to_date) {
      query += ` AND a.start_time <= $${paramCount}`;
      values.push(options.to_date);
      paramCount++;
    }

    query += ` ORDER BY a.start_time DESC`;

    if (options.limit) {
      query += ` LIMIT $${paramCount}`;
      values.push(options.limit);
      paramCount++;
    }

    if (options.offset) {
      query += ` OFFSET $${paramCount}`;
      values.push(options.offset);
    }

    const db = resolveExecutor(executor);
    const result = await db.query(query, values);
    return result.rows;
  }
}

module.exports = Customer;
