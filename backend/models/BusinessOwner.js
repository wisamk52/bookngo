const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { resolveExecutor } = require('../utils/db');

class BusinessOwner {
  /**
   * Create a new business owner profile
   * @param {object} profileData - Business owner profile data
   * @returns {Promise<object>} - Created business owner profile
   */
  static async create(profileData, executor) {
    const {
      user_id,
      business_name,
      category_id,
      location,
      profile_image_url,
      profile_image_storage_path,
      contact_info,
      description
    } = profileData;

    const businessOwnerId = uuidv4();
    const db = resolveExecutor(executor);

    const query = `
      INSERT INTO business_owners (
        business_owner_id, user_id, business_name, category_id, 
        location, profile_image_url, profile_image_storage_path,
        contact_info, description, rating, rating_count
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;

    const result = await db.query(query, [
      businessOwnerId,
      user_id,
      business_name,
      category_id,
      location || null,
      profile_image_url || null,
      profile_image_storage_path || null,
      contact_info || null,
      description || null,
      0.0, // Default rating
      0
    ]);

    return result.rows[0];
  }

  /**
   * Find business owner by user ID
   * @param {string} userId - User ID
   * @returns {Promise<object|null>} - Business owner or null
   */
  static async findByUserId(userId, executor) {
    const query = `
      SELECT bo.*, c.name as category_name
      FROM business_owners bo
      LEFT JOIN categories c ON bo.category_id = c.category_id
      WHERE bo.user_id = $1
    `;
    const db = resolveExecutor(executor);
    const result = await db.query(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Find business owner by ID
   * @param {string} businessOwnerId - Business owner ID
   * @returns {Promise<object|null>} - Business owner or null
   */
  static async findById(businessOwnerId, executor) {
    const query = `
      SELECT bo.*, c.name as category_name
      FROM business_owners bo
      LEFT JOIN categories c ON bo.category_id = c.category_id
      WHERE bo.business_owner_id = $1
    `;
    const db = resolveExecutor(executor);
    const result = await db.query(query, [businessOwnerId]);
    return result.rows[0] || null;
  }

  /**
   * Update business owner profile
   * @param {string} businessOwnerId - Business owner ID
   * @param {object} updateData - Data to update
   * @returns {Promise<object|null>} - Updated business owner or null
   */
  static async update(businessOwnerId, updateData, executor) {
    const allowedFields = [
      'business_name',
      'category_id',
      'location',
      'profile_image_url',
      'profile_image_storage_path',
      'contact_info',
      'description'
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
    values.push(businessOwnerId);

    const query = `
      UPDATE business_owners 
      SET ${updateFields.join(', ')}
      WHERE business_owner_id = $${paramCount}
      RETURNING *
    `;

    const db = resolveExecutor(executor);
    const result = await db.query(query, values);
    return result.rows[0] || null;
  }

  /**
   * Search business owners by filters
   * @param {object} filters - Search filters
   * @returns {Promise<Array>} - Array of business owners
   */
  static async search(filters = {}, executor) {
    let query = `
      SELECT bo.*, c.name as category_name,
             COUNT(s.service_id) as service_count
      FROM business_owners bo
      LEFT JOIN categories c ON bo.category_id = c.category_id
      LEFT JOIN services s ON bo.business_owner_id = s.business_owner_id
      WHERE 1=1
    `;

    const values = [];
    let paramCount = 1;

    if (filters.category_id) {
      query += ` AND bo.category_id = $${paramCount}`;
      values.push(filters.category_id);
      paramCount++;
    }

    if (filters.business_name) {
      query += ` AND bo.business_name ILIKE $${paramCount}`;
      values.push(`%${filters.business_name}%`);
      paramCount++;
    }

    if (filters.min_rating !== undefined) {
      query += ` AND COALESCE(bo.rating,0) >= $${paramCount}`;
      values.push(filters.min_rating);
      paramCount++;
    }

    query += `
      GROUP BY bo.business_owner_id, c.name
      ORDER BY bo.rating DESC, bo.business_name ASC
    `;

    if (filters.limit) {
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
      paramCount++;
    }

    if (filters.offset) {
      query += ` OFFSET $${paramCount}`;
      values.push(filters.offset);
    }

    const db = resolveExecutor(executor);
    const result = await db.query(query, values);
    return result.rows;
  }

  /**
   * Update business owner rating
   * @param {string} businessOwnerId - Business owner ID
   * @param {number} newRating - New rating
   * @returns {Promise<boolean>} - Success status
   */
  static async updateRating(businessOwnerId, newRating, ratingCount, executor) {
    const query = `
      UPDATE business_owners 
      SET rating = $1,
          rating_count = $2,
          updated_at = CURRENT_TIMESTAMP
      WHERE business_owner_id = $3
    `;
    const db = resolveExecutor(executor);
    const result = await db.query(query, [newRating, ratingCount, businessOwnerId]);
    return result.rowCount > 0;
  }
}

module.exports = BusinessOwner;
