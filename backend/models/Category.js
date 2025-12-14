const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Category {
  /**
   * Create a new category
   * @param {object} categoryData - Category data
   * @returns {Promise<object>} - Created category
   */
  static async create(categoryData) {
    const { name, description } = categoryData;
    const categoryId = uuidv4();

    const query = `
      INSERT INTO categories (category_id, name, description)
      VALUES ($1, $2, $3)
      RETURNING *
    `;

    const result = await pool.query(query, [categoryId, name, description]);
    return result.rows[0];
  }

  /**
   * Find all categories
   * @returns {Promise<Array>} - Array of categories
   */
  static async findAll() {
    const query = `
      SELECT c.*, COUNT(bo.business_owner_id) as business_count
      FROM categories c
      LEFT JOIN business_owners bo ON c.category_id = bo.category_id
      GROUP BY c.category_id, c.name, c.description, c.created_at, c.updated_at
      ORDER BY c.name ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  /**
   * Find category by ID
   * @param {string} categoryId - Category ID
   * @returns {Promise<object|null>} - Category or null
   */
  static async findById(categoryId) {
    const query = `
      SELECT c.*, COUNT(bo.business_owner_id) as business_count
      FROM categories c
      LEFT JOIN business_owners bo ON c.category_id = bo.category_id
      WHERE c.category_id = $1
      GROUP BY c.category_id, c.name, c.description, c.created_at, c.updated_at
    `;
    const result = await pool.query(query, [categoryId]);
    return result.rows[0] || null;
  }

  /**
   * Find category by name
   * @param {string} name - Category name
   * @returns {Promise<object|null>} - Category or null
   */
  static async findByName(name) {
    const query = 'SELECT * FROM categories WHERE name = $1';
    const result = await pool.query(query, [name]);
    return result.rows[0] || null;
  }

  /**
   * Update category
   * @param {string} categoryId - Category ID
   * @param {object} updateData - Data to update
   * @returns {Promise<object|null>} - Updated category or null
   */
  static async update(categoryId, updateData) {
    const allowedFields = ['name', 'description'];
    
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
    values.push(categoryId);

    const query = `
      UPDATE categories 
      SET ${updateFields.join(', ')}
      WHERE category_id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0] || null;
  }

  /**
   * Delete category
   * @param {string} categoryId - Category ID
   * @returns {Promise<boolean>} - Success status
   */
  static async delete(categoryId) {
    // Check if category has associated business owners
    const checkQuery = 'SELECT COUNT(*) FROM business_owners WHERE category_id = $1';
    const checkResult = await pool.query(checkQuery, [categoryId]);
    
    if (parseInt(checkResult.rows[0].count) > 0) {
      throw new Error('Cannot delete category with associated business owners');
    }

    const query = 'DELETE FROM categories WHERE category_id = $1';
    const result = await pool.query(query, [categoryId]);
    return result.rowCount > 0;
  }

  /**
   * Get categories with business count
   * @returns {Promise<Array>} - Array of categories with business counts
   */
  static async getCategoriesWithBusinessCount() {
    const query = `
      SELECT c.*, 
             COUNT(bo.business_owner_id) as business_count,
             AVG(bo.rating) as average_rating
      FROM categories c
      LEFT JOIN business_owners bo ON c.category_id = bo.category_id
      GROUP BY c.category_id, c.name, c.description, c.created_at, c.updated_at
      ORDER BY business_count DESC, c.name ASC
    `;
    const result = await pool.query(query);
    return result.rows;
  }
}

module.exports = Category;

