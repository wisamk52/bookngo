const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { minutesToTimeString } = require('../utils/time');

class Availability {
  static async findByBusinessOwnerId(businessOwnerId) {
    const query = `
      SELECT availability_id, business_owner_id, day_of_week,
             start_time_minutes, end_time_minutes, is_holiday, date,
             created_at, updated_at
      FROM availability_slots
      WHERE business_owner_id = $1
      ORDER BY day_of_week ASC, start_time_minutes ASC
    `;

    const result = await pool.query(query, [businessOwnerId]);

    return result.rows.map((row) => ({
      availability_id: row.availability_id,
      business_owner_id: row.business_owner_id,
      day_of_week: row.day_of_week,
      start_time_minutes: row.start_time_minutes,
      end_time_minutes: row.end_time_minutes,
      start_time: minutesToTimeString(row.start_time_minutes),
      end_time: minutesToTimeString(row.end_time_minutes),
      is_holiday: row.is_holiday,
      date: row.date,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));
  }

  static async findById(availabilityId) {
    const query = `
      SELECT * FROM availability_slots WHERE availability_id = $1
    `;
    const result = await pool.query(query, [availabilityId]);
    return result.rows[0] || null;
  }

  static async hasOverlap({ businessOwnerId, dayOfWeek, startMinutes, endMinutes, excludeAvailabilityId }) {
    const values = [businessOwnerId, dayOfWeek, startMinutes, endMinutes];
    let query = `
      SELECT 1
      FROM availability_slots
      WHERE business_owner_id = $1
        AND day_of_week = $2
        AND $3 < end_time_minutes
        AND $4 > start_time_minutes
    `;

    if (excludeAvailabilityId) {
      values.push(excludeAvailabilityId);
      query += ' AND availability_id != $5';
    }

    const result = await pool.query(query, values);
    return result.rows.length > 0;
  }

  static async createSlot({ businessOwnerId, dayOfWeek, startMinutes, endMinutes }) {
    const availabilityId = uuidv4();

    const query = `
      INSERT INTO availability_slots (
        availability_id, business_owner_id, day_of_week,
        start_time_minutes, end_time_minutes
      ) VALUES ($1, $2, $3, $4, $5)
      RETURNING availability_id
    `;

    const result = await pool.query(query, [
      availabilityId,
      businessOwnerId,
      dayOfWeek,
      startMinutes,
      endMinutes,
    ]);

    return result.rows[0];
  }

  static async updateSlot({ availabilityId, businessOwnerId, dayOfWeek, startMinutes, endMinutes }) {
    const query = `
      UPDATE availability_slots
      SET day_of_week = $1,
          start_time_minutes = $2,
          end_time_minutes = $3,
          updated_at = CURRENT_TIMESTAMP
      WHERE availability_id = $4
        AND business_owner_id = $5
      RETURNING availability_id
    `;

    const result = await pool.query(query, [
      dayOfWeek,
      startMinutes,
      endMinutes,
      availabilityId,
      businessOwnerId,
    ]);

    return result.rows[0] || null;
  }

  static async deleteSlot({ availabilityId, businessOwnerId }) {
    const query = `
      DELETE FROM availability_slots
      WHERE availability_id = $1 AND business_owner_id = $2
    `;

    const result = await pool.query(query, [availabilityId, businessOwnerId]);
    return result.rowCount > 0;
  }
}

module.exports = Availability;
