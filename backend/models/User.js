const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { resolveExecutor } = require('../utils/db');

class User {
  /**
   * Create a new user
   * @param {object} userData - User data
   * @returns {Promise<object>} - Created user
   */
  static async create(userData, executor) {
    const { email, password_hash, role } = userData;
    const userId = uuidv4();
    const db = resolveExecutor(executor);

    const query = `
      INSERT INTO users (user_id, email, password_hash, role)
      VALUES ($1, $2, $3, $4)
      RETURNING user_id, email, role, created_at
    `;

    const result = await db.query(query, [userId, email, password_hash, role]);
    return result.rows[0];
  }

  /**
   * Find user by email
   * @param {string} email - User email
   * @returns {Promise<object|null>} - User or null
   */
  static async findByEmail(email, executor) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const db = resolveExecutor(executor);
    const result = await db.query(query, [email]);
    return result.rows[0] || null;
  }

  /**
   * Find user by ID
   * @param {string} userId - User ID
   * @returns {Promise<object|null>} - User or null
   */
  static async findById(userId, executor) {
    const query = 'SELECT user_id, email, role, created_at, updated_at FROM users WHERE user_id = $1';
    const db = resolveExecutor(executor);
    const result = await db.query(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Update user password
   * @param {string} userId - User ID
   * @param {string} newPasswordHash - New password hash
   * @returns {Promise<boolean>} - Success status
   */
  static async updatePassword(userId, newPasswordHash, executor) {
    const db = resolveExecutor(executor);
    const query = `
      UPDATE users 
      SET password_hash = $1, updated_at = CURRENT_TIMESTAMP 
      WHERE user_id = $2
    `;
    const result = await db.query(query, [newPasswordHash, userId]);
    return result.rowCount > 0;
  }

  /**
   * Delete user
   * @param {string} userId - User ID
   * @returns {Promise<boolean>} - Success status
   */
  static async delete(userId, executor) {
    const query = 'DELETE FROM users WHERE user_id = $1';
    const db = resolveExecutor(executor);
    const result = await db.query(query, [userId]);
    return result.rowCount > 0;
  }
}

module.exports = User;
