const pool = require('../config/database');
const BusinessOwner = require('./BusinessOwner');

class BusinessRating {
  static async upsert({ businessOwnerId, customerId, rating, comment }) {
    const query = `
      INSERT INTO business_ratings (business_owner_id, customer_id, rating, comment)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (business_owner_id, customer_id)
      DO UPDATE SET rating = EXCLUDED.rating,
                    comment = EXCLUDED.comment,
                    updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    await pool.query(query, [businessOwnerId, customerId, rating, comment]);

    return this.getSummary({ businessOwnerId, customerId });
  }

  static async getSummary({ businessOwnerId, customerId }) {
    const summaryQuery = `
      SELECT
        AVG(rating)::numeric(10, 2) AS average_rating,
        COUNT(*) AS rating_count
      FROM business_ratings
      WHERE business_owner_id = $1
    `;

    const summaryResult = await pool.query(summaryQuery, [businessOwnerId]);
    const summaryRow = summaryResult.rows[0] || { average_rating: null, rating_count: 0 };

    const userRatingQuery = `
      SELECT rating
      FROM business_ratings
      WHERE business_owner_id = $1 AND customer_id = $2
      LIMIT 1
    `;

    let userRating = null;
    if (customerId) {
      const userRatingResult = await pool.query(userRatingQuery, [businessOwnerId, customerId]);
      userRating = userRatingResult.rows[0]?.rating || null;
    }

    const average = summaryRow.average_rating ? parseFloat(summaryRow.average_rating) : 0;
    const count = Number(summaryRow.rating_count || 0);

    await BusinessOwner.updateRating(businessOwnerId, average, count);

    return {
      average_rating: average,
      rating_count: count,
      user_rating: userRating ? parseFloat(userRating) : null,
    };
  }

  static async listByBusiness(businessOwnerId) {
    const query = `
      SELECT br.rating_id,
             br.rating,
             br.comment,
             br.created_at,
             br.updated_at,
             c.customer_id,
             c.first_name,
             c.last_name
      FROM business_ratings br
      JOIN customers c ON br.customer_id = c.customer_id
      WHERE br.business_owner_id = $1
      ORDER BY br.updated_at DESC
    `;

    const result = await pool.query(query, [businessOwnerId]);
    return result.rows.map((row) => ({
      rating_id: row.rating_id,
      rating: parseFloat(row.rating),
      comment: row.comment,
      created_at: row.created_at,
      updated_at: row.updated_at,
      customer_id: row.customer_id,
      customer_name: `${row.first_name} ${row.last_name}`.trim(),
    }));
  }
}

module.exports = BusinessRating;
