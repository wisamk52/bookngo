const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Service {
  /**
   * Create a new service
   * @param {object} serviceData - Service data
   * @returns {Promise<object>} - Created service
   */
  static async create(serviceData) {
    const {
      business_owner_id,
      name,
      description,
      price,
      duration_minutes,
      image_url,
      image_storage_path
    } = serviceData;

    const serviceId = uuidv4();

    const query = `
      INSERT INTO services (
        service_id, business_owner_id, name, description, price, duration_minutes, image_url, image_storage_path
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    const result = await pool.query(query, [
      serviceId,
      business_owner_id,
      name,
      description,
      price,
      duration_minutes,
      image_url,
      image_storage_path
    ]);

    return result.rows[0];
  }

  /**
   * Find service by ID
   * @param {string} serviceId - Service ID
   * @returns {Promise<object|null>} - Service or null
   */
  static async findById(serviceId) {
    const query = `
      SELECT s.*, bo.business_name, bo.contact_info, bo.profile_image_url as business_profile_image_url
      FROM services s
      JOIN business_owners bo ON s.business_owner_id = bo.business_owner_id
      WHERE s.service_id = $1
    `;
    const result = await pool.query(query, [serviceId]);
    return result.rows[0] || null;
  }

  /**
   * Find services by business owner ID
   * @param {string} businessOwnerId - Business owner ID
   * @returns {Promise<Array>} - Array of services
   */
  static async findByBusinessOwnerId(businessOwnerId) {
    const query = `
      SELECT
        s.*,
        bo.business_name,
        bo.location,
        bo.profile_image_url,
        bo.rating,
        bo.rating_count,
        bo.contact_info,
        bo.description AS business_description,
        c.name AS category_name
      FROM services s
      JOIN business_owners bo ON s.business_owner_id = bo.business_owner_id
      LEFT JOIN categories c ON bo.category_id = c.category_id
      WHERE s.business_owner_id = $1
      ORDER BY s.name ASC
    `;
    const result = await pool.query(query, [businessOwnerId]);
    return result.rows;
  }

  /**
   * Update service
   * @param {string} serviceId - Service ID
   * @param {object} updateData - Data to update
   * @returns {Promise<object|null>} - Updated service or null
   */
  static async update(serviceId, updateData) {
    const allowedFields = [
      'name',
      'description',
      'price',
      'duration_minutes',
      'image_url',
      'image_storage_path'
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
    values.push(serviceId);

    const query = `
      UPDATE services 
      SET ${updateFields.join(', ')}
      WHERE service_id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }

  /**
   * Delete service
   * @param {string} serviceId - Service ID
   * @returns {Promise<boolean>} - Success status
   */
  static async delete(serviceId) {
    const query = 'DELETE FROM services WHERE service_id = $1';
    const result = await pool.query(query, [serviceId]);
    return result.rowCount > 0;
  }

  /**
   * Search services by filters
   * @param {object} filters - Search filters
   * @returns {Promise<Array>} - Array of services
   */
  static async search(filters = {}) {
    let query = `
      SELECT s.*, bo.business_name, bo.rating, bo.location,
             bo.profile_image_url as business_profile_image_url,
             c.name as category_name
      FROM services s
      JOIN business_owners bo ON s.business_owner_id = bo.business_owner_id
      LEFT JOIN categories c ON bo.category_id = c.category_id
      WHERE 1=1
    `;

    const values = [];
    let paramCount = 1;

    // Helper to avoid repeating the null/undefined guards while keeping parameter
    // indexes correct. `allowZero` lets us keep 0 as a valid number filter.
    const append = (clause, value, allowZero = false) => {
      if (value === undefined || value === null || (!allowZero && value === '')) {
        return;
      }
      query += clause.replace('?', `$${paramCount}`);
      values.push(value);
      paramCount++;
    };

    append(' AND bo.category_id = ?', filters.category_id);
    append(' AND s.business_owner_id = ?', filters.business_owner_id);
    append(' AND s.price >= ?', filters.min_price, true);
    append(' AND s.price <= ?', filters.max_price, true);
    append(' AND s.name ILIKE ?', filters.service_name ? `%${filters.service_name}%` : undefined);
    append(' AND bo.business_name ILIKE ?', filters.business_name ? `%${filters.business_name}%` : undefined);
    append(' AND COALESCE(bo.rating,0) >= ?', filters.min_rating, true);

    query += ' ORDER BY bo.rating DESC, s.price ASC';

    append(' LIMIT ?', filters.limit);
    append(' OFFSET ?', filters.offset);

    const result = await pool.query(query, values);
    return result.rows;
  }

  /**
   * Check if service belongs to business owner
   * @param {string} serviceId - Service ID
   * @param {string} businessOwnerId - Business owner ID
   * @returns {Promise<boolean>} - True if service belongs to business owner
   */
  static async belongsToBusinessOwner(serviceId, businessOwnerId) {
    const query = `
      SELECT 1 FROM services 
      WHERE service_id = $1 AND business_owner_id = $2
    `;
    const result = await pool.query(query, [serviceId, businessOwnerId]);
    return result.rows.length > 0;
  }
}

module.exports = Service;
