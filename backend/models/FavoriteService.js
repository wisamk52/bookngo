const pool = require('../config/database');

class FavoriteService {
  static async add({ customerId, serviceId }) {
    const query = `
      INSERT INTO favorite_services (customer_id, service_id)
      VALUES ($1, $2)
      ON CONFLICT (customer_id, service_id)
      DO NOTHING
      RETURNING *
    `;
    const result = await pool.query(query, [customerId, serviceId]);
    return result.rows[0] || null;
  }

  static async remove({ customerId, serviceId }) {
    const query = `
      DELETE FROM favorite_services
      WHERE customer_id = $1 AND service_id = $2
      RETURNING favorite_id
    `;
    const result = await pool.query(query, [customerId, serviceId]);
    return result.rowCount > 0;
  }

  static async listByCustomer(customerId) {
    const query = `
      SELECT
        fs.favorite_id,
        fs.created_at,
        s.service_id,
        s.name,
        s.description,
        s.price,
        s.duration_minutes,
        s.image_url,
        s.business_owner_id,
        bo.business_name,
        bo.profile_image_url,
        bo.contact_info,
        bo.location
      FROM favorite_services fs
      JOIN services s ON fs.service_id = s.service_id
      JOIN business_owners bo ON s.business_owner_id = bo.business_owner_id
      WHERE fs.customer_id = $1
      ORDER BY fs.created_at DESC
    `;

    const result = await pool.query(query, [customerId]);
    return result.rows.map((row) => ({
      favorite_id: row.favorite_id,
      created_at: row.created_at,
      service_id: row.service_id,
      name: row.name,
      description: row.description,
      price: row.price,
      duration_minutes: row.duration_minutes,
      image_url: row.image_url,
      business_owner_id: row.business_owner_id,
      business_name: row.business_name,
      business_profile_image_url: row.profile_image_url,
      business_contact_info: row.contact_info,
      business_location: row.location,
    }));
  }

  static async isFavorited({ customerId, serviceId }) {
    const query = `
      SELECT 1
      FROM favorite_services
      WHERE customer_id = $1 AND service_id = $2
      LIMIT 1
    `;
    const result = await pool.query(query, [customerId, serviceId]);
    return result.rowCount > 0;
  }
}

module.exports = FavoriteService;
