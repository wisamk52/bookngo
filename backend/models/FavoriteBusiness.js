const pool = require('../config/database');

let ensuredTable = false;

const ensureTable = async () => {
  if (ensuredTable) {
    return;
  }

  try {
    await pool.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  } catch (error) {
    if (error.code !== '42501') {
      throw error;
    }
  }

  const ddl = `
    CREATE TABLE IF NOT EXISTS favorite_businesses (
      favorite_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      customer_id UUID NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
      business_owner_id UUID NOT NULL REFERENCES business_owners(business_owner_id) ON DELETE CASCADE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (customer_id, business_owner_id)
    )
  `;

  await pool.query(ddl);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_favorite_businesses_customer_id
      ON favorite_businesses (customer_id)
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_favorite_businesses_owner_id
      ON favorite_businesses (business_owner_id)
  `);

  await pool.query(`
    ALTER TABLE business_owners
    ADD COLUMN IF NOT EXISTS rating NUMERIC(3, 2) DEFAULT 0
  `);

  await pool.query(`
    ALTER TABLE business_owners
    ADD COLUMN IF NOT EXISTS rating_count INTEGER DEFAULT 0
  `);

  await pool.query(`
    ALTER TABLE business_owners
    ALTER COLUMN rating SET DEFAULT 0
  `);

  await pool.query(`
    UPDATE business_owners
    SET rating = 0
    WHERE rating IS NULL
  `);

  await pool.query(`
    UPDATE business_owners
    SET rating_count = 0
    WHERE rating_count IS NULL
  `);

  ensuredTable = true;
};

class FavoriteBusiness {
  static async add({ customerId, businessOwnerId }) {
    await ensureTable();
    const query = `
      INSERT INTO favorite_businesses (customer_id, business_owner_id)
      VALUES ($1, $2)
      ON CONFLICT (customer_id, business_owner_id)
      DO NOTHING
      RETURNING *
    `;
    const result = await pool.query(query, [customerId, businessOwnerId]);
    return result.rows[0] || null;
  }

  static async remove({ customerId, businessOwnerId }) {
    await ensureTable();
    const query = `
      DELETE FROM favorite_businesses
      WHERE customer_id = $1 AND business_owner_id = $2
    `;
    const result = await pool.query(query, [customerId, businessOwnerId]);
    return result.rowCount > 0;
  }

  static async listByCustomer(customerId) {
    await ensureTable();
    const query = `
      SELECT
        fb.favorite_id,
        fb.created_at,
        bo.business_owner_id,
        bo.business_name,
        bo.rating,
        bo.rating_count,
        bo.profile_image_url,
        bo.contact_info,
        bo.location,
        c.name AS category_name
      FROM favorite_businesses fb
      JOIN business_owners bo ON fb.business_owner_id = bo.business_owner_id
      LEFT JOIN categories c ON bo.category_id = c.category_id
      WHERE fb.customer_id = $1
      ORDER BY fb.created_at DESC
    `;

    const result = await pool.query(query, [customerId]);
    return result.rows.map((row) => ({
      favorite_id: row.favorite_id,
      created_at: row.created_at,
      business_owner_id: row.business_owner_id,
      business_name: row.business_name,
      rating: row.rating !== null && row.rating !== undefined ? parseFloat(row.rating) : null,
      rating_count: Number(row.rating_count || 0),
      profile_image_url: row.profile_image_url,
      contact_info: row.contact_info,
      location: row.location,
      category_name: row.category_name,
    }));
  }

  static async isFavorited({ customerId, businessOwnerId }) {
    const query = `
      SELECT 1
      FROM favorite_businesses
      WHERE customer_id = $1 AND business_owner_id = $2
      LIMIT 1
    `;
    const result = await pool.query(query, [customerId, businessOwnerId]);
    return result.rowCount > 0;
  }
}

module.exports = FavoriteBusiness;
