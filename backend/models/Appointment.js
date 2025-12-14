const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const {
  normalizeCustomerStatsRow,
  normalizeBusinessStatsRow,
} = require('../utils/stats');

class Appointment {
  /**
   * Create a new appointment
   * @param {object} appointmentData - Appointment data
   * @returns {Promise<object>} - Created appointment
   */
  static async create(appointmentData) {
    const {
      customer_id,
      service_id,
      business_owner_id,
      start_time,
      end_time
    } = appointmentData;

    const appointmentId = uuidv4();

    const query = `
      INSERT INTO appointments (
        appointment_id, customer_id, service_id, business_owner_id,
        start_time, end_time, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const result = await pool.query(query, [
      appointmentId,
      customer_id,
      service_id,
      business_owner_id,
      start_time,
      end_time,
      'pending'
    ]);

    return result.rows[0];
  }

  /**
   * Find appointment by ID
   * @param {string} appointmentId - Appointment ID
   * @returns {Promise<object|null>} - Appointment or null
   */
  static async findById(appointmentId) {
    const query = `
      SELECT a.*, 
             s.name as service_name, s.price, s.duration_minutes,
             c.first_name, c.last_name, c.profile_image_url as customer_image,
             c.user_id as customer_user_id,
             bo.business_name, bo.contact_info,
             bo.user_id as business_owner_user_id,
             br.rating as user_rating,
             br.comment as user_rating_comment,
             br.updated_at as user_rating_updated_at
      FROM appointments a
      JOIN services s ON a.service_id = s.service_id
      JOIN customers c ON a.customer_id = c.customer_id
      JOIN business_owners bo ON a.business_owner_id = bo.business_owner_id
      LEFT JOIN business_ratings br ON br.business_owner_id = a.business_owner_id
        AND br.customer_id = a.customer_id
      WHERE a.appointment_id = $1
    `;
    const result = await pool.query(query, [appointmentId]);
    return result.rows[0] || null;
  }

  /**
   * Find appointments by customer ID
   * @param {string} customerId - Customer ID
   * @param {object} options - Query options
   * @returns {Promise<Array>} - Array of appointments
   */
  static async findByCustomerId(customerId, options = {}) {
    let query = `
      SELECT a.*, 
             s.name as service_name, s.price, s.duration_minutes,
             bo.business_name, bo.contact_info, bo.profile_image_url as business_image,
             bo.user_id as business_owner_user_id,
             br.rating as user_rating,
             br.comment as user_rating_comment,
             br.updated_at as user_rating_updated_at
      FROM appointments a
      JOIN services s ON a.service_id = s.service_id
      JOIN business_owners bo ON a.business_owner_id = bo.business_owner_id
      LEFT JOIN business_ratings br ON br.business_owner_id = a.business_owner_id
        AND br.customer_id = a.customer_id
      WHERE a.customer_id = $1
    `;

    const values = [customerId];
    let paramCount = 2;

    const statuses = Array.isArray(options.statuses)
      ? options.statuses.filter(Boolean)
      : null;

    if (statuses && statuses.length > 0) {
      // Allow callers to pass an array of statuses (e.g. ['pending', 'confirmed']).
      query += ` AND a.status = ANY($${paramCount}::text[])`;
      values.push(statuses);
      paramCount++;
    } else if (options.status) {
      query += ` AND a.status = $${paramCount}`;
      values.push(options.status);
      paramCount++;
    }

    if (options.from_date) {
      query += ` AND a.start_time >= $${paramCount}`;
      values.push(options.from_date);
      paramCount++;
    }

    // Upcoming lists can request ascending order; otherwise default to newest first.
    const sortDirection = options.order === 'asc' ? 'ASC' : 'DESC';
    query += ` ORDER BY a.start_time ${sortDirection}`;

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
   * Find appointments by business owner ID
   * @param {string} businessOwnerId - Business owner ID
   * @param {object} options - Query options
   * @returns {Promise<Array>} - Array of appointments
   */
  static async findByBusinessOwnerId(businessOwnerId, options = {}) {
    let query = `
      SELECT a.*, 
             s.name as service_name, s.price, s.duration_minutes,
             c.first_name, c.last_name, c.profile_image_url as customer_image,
             c.user_id as customer_user_id
      FROM appointments a
      JOIN services s ON a.service_id = s.service_id
      JOIN customers c ON a.customer_id = c.customer_id
      WHERE a.business_owner_id = $1
    `;

    const values = [businessOwnerId];
    let paramCount = 2;

    const statuses = Array.isArray(options.statuses)
      ? options.statuses.filter(Boolean)
      : null;

    if (statuses && statuses.length > 0) {
      query += ` AND a.status = ANY($${paramCount}::text[])`;
      values.push(statuses);
      paramCount++;
    } else if (options.status) {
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

    query += ` ORDER BY a.start_time ASC`;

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
   * Get aggregated stats for a customer's appointments
   */
  static async getCustomerStats(customerId, referenceDate = new Date()) {
    const query = `
      SELECT
        COUNT(*)::int AS total_bookings,
        COUNT(*) FILTER (WHERE a.status = 'pending')::int AS pending_bookings,
        COUNT(*) FILTER (WHERE a.status = 'confirmed')::int AS confirmed_bookings,
        COUNT(*) FILTER (WHERE a.status = 'completed')::int AS completed_bookings,
        COUNT(*) FILTER (WHERE a.status = 'cancelled')::int AS cancelled_bookings,
        COUNT(*) FILTER (WHERE a.status IN ('pending','confirmed') AND a.start_time >= $2)::int AS upcoming_appointments,
        SUM(CASE WHEN a.status = 'completed' THEN COALESCE(s.price, 0) ELSE 0 END)::numeric AS total_spent
      FROM appointments a
      JOIN services s ON s.service_id = a.service_id
      WHERE a.customer_id = $1
    `;

    const result = await pool.query(query, [customerId, referenceDate]);
    return normalizeCustomerStatsRow(result.rows[0]);
  }

  /**
   * Get aggregated stats for a business owner's appointments
   */
  static async getBusinessOwnerStats(businessOwnerId, referenceDate = new Date()) {
    const startOfDay = new Date(referenceDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const query = `
      SELECT
        COUNT(*)::int AS total_bookings,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_bookings,
        COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed_bookings,
        COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_bookings,
        COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_bookings,
        COUNT(*) FILTER (WHERE status IN ('pending','confirmed') AND start_time >= $2)::int AS upcoming_appointments,
        COUNT(*) FILTER (WHERE start_time >= $3 AND start_time < $4)::int AS today_appointments,
        SUM(CASE WHEN status = 'completed' THEN COALESCE(s.price, 0) ELSE 0 END)::numeric AS total_revenue,
        SUM(CASE WHEN status = 'completed' AND start_time >= $3 AND start_time < $4 THEN COALESCE(s.price, 0) ELSE 0 END)::numeric AS today_revenue
      FROM appointments a
      JOIN services s ON s.service_id = a.service_id
      WHERE a.business_owner_id = $1
    `;

    const result = await pool.query(query, [
      businessOwnerId,
      referenceDate,
      startOfDay,
      endOfDay,
    ]);

    return normalizeBusinessStatsRow(result.rows[0]);
  }

  /**
   * Update appointment status
   * @param {string} appointmentId - Appointment ID
   * @param {string} status - New status
   * @returns {Promise<object|null>} - Updated appointment or null
   */
  static async updateStatus(appointmentId, status) {
    const query = `
      UPDATE appointments 
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE appointment_id = $2
      RETURNING *
    `;
    const result = await pool.query(query, [status, appointmentId]);
    return result.rows[0] || null;
  }

  /**
   * Check for conflicting appointments
   * @param {string} serviceId - Service ID
   * @param {string} startTime - Start time
   * @param {string} endTime - End time
   * @param {string} excludeAppointmentId - Appointment ID to exclude from check
   * @returns {Promise<boolean>} - True if conflict exists
   */
  static async hasConflict(serviceId, startTime, endTime, excludeAppointmentId = null) {
    let query = `
      SELECT 1 FROM appointments 
      WHERE service_id = $1 
      AND status NOT IN ('cancelled', 'completed')
      AND (
        (start_time <= $2 AND end_time > $2) OR
        (start_time < $3 AND end_time >= $3) OR
        (start_time >= $2 AND end_time <= $3)
      )
    `;

    const values = [serviceId, startTime, endTime];

    if (excludeAppointmentId) {
      query += ` AND appointment_id != $4`;
      values.push(excludeAppointmentId);
    }

    const result = await pool.query(query, values);
    return result.rows.length > 0;
  }

  /**
   * Get available time slots for a service on a specific date
   * @param {string} serviceId - Service ID
   * @param {string} date - Date (YYYY-MM-DD)
   * @param {number} durationMinutes - Service duration in minutes
   * @returns {Promise<Array>} - Array of available time slots
   */
  static async getAvailableSlots(serviceId, date, durationMinutes) {
    // First, get the business owner's availability for the day
    const dayOfWeek = new Date(date).getDay();
    
    // The availability table stores weekly recurring slots (day_of_week) and optional
    // date-specific overrides. A slot is valid for the requested date if it either
    // matches the weekday with no explicit date or has an exact date override.
    const availabilityQuery = `
      SELECT
        av.availability_id,
        av.start_time_minutes,
        av.end_time_minutes,
        av.date
      FROM availability_slots av
      JOIN services s ON av.business_owner_id = s.business_owner_id
      WHERE s.service_id = $1
        AND av.is_holiday = false
        AND (
          (av.date IS NULL AND av.day_of_week = $2)
          OR av.date = $3
        )
      ORDER BY av.start_time_minutes ASC
    `;

    const availabilityResult = await pool.query(availabilityQuery, [serviceId, dayOfWeek, date]);
    
    if (availabilityResult.rows.length === 0) {
      return []; // No availability for this day
    }

    // Get existing appointments for the date
    const appointmentsQuery = `
      SELECT start_time, end_time
      FROM appointments
      WHERE service_id = $1
      AND DATE(start_time) = $2
      AND status NOT IN ('cancelled', 'completed')
      ORDER BY start_time
    `;

    const appointmentsResult = await pool.query(appointmentsQuery, [serviceId, date]);
    const existingAppointments = appointmentsResult.rows;

    // Generate available slots
    const availableSlots = [];

    availabilityResult.rows.forEach((availabilityWindow) => {
      const windowStart = availabilityWindow.start_time_minutes;
      const windowEnd = availabilityWindow.end_time_minutes;

      for (let minutes = windowStart; minutes + durationMinutes <= windowEnd; minutes += 30) {
        const slotStart = new Date(`${date}T00:00:00`);
        slotStart.setMinutes(slotStart.getMinutes() + minutes);

        const slotEnd = new Date(slotStart);
        slotEnd.setMinutes(slotEnd.getMinutes() + durationMinutes);

        // Check if this slot conflicts with existing appointments
        const hasConflict = existingAppointments.some((appointment) => {
          const appointmentStart = new Date(appointment.start_time);
          const appointmentEnd = new Date(appointment.end_time);

          return slotStart < appointmentEnd && slotEnd > appointmentStart;
        });

        if (!hasConflict) {
          // Include the source availability id/date for traceability on the client.
          availableSlots.push({
            availability_id: availabilityWindow.availability_id,
            start_time: slotStart.toISOString(),
            end_time: slotEnd.toISOString(),
            source_date: availabilityWindow.date,
          });
        }
      }
    });

    return availableSlots.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
  }

  /**
   * Cancel appointment
   * @param {string} appointmentId - Appointment ID
   * @returns {Promise<boolean>} - Success status
   */
  static async cancel(appointmentId) {
    const query = `
      UPDATE appointments 
      SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE appointment_id = $1 AND status NOT IN ('completed', 'cancelled')
    `;
    const result = await pool.query(query, [appointmentId]);
    return result.rowCount > 0;
  }
}

module.exports = Appointment;
