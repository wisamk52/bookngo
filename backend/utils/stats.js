const toInt = (value) => Number(value) || 0;
const toFloat = (value) => (value !== null && value !== undefined ? parseFloat(value) : 0);

const normalizeCustomerStatsRow = (row = {}) => ({
  total_bookings: toInt(row.total_bookings),
  pending_bookings: toInt(row.pending_bookings),
  confirmed_bookings: toInt(row.confirmed_bookings),
  completed_bookings: toInt(row.completed_bookings),
  cancelled_bookings: toInt(row.cancelled_bookings),
  upcoming_appointments: toInt(row.upcoming_appointments),
  total_spent: toFloat(row.total_spent),
});

const normalizeBusinessStatsRow = (row = {}) => ({
  total_bookings: toInt(row.total_bookings),
  pending_bookings: toInt(row.pending_bookings),
  confirmed_bookings: toInt(row.confirmed_bookings),
  completed_bookings: toInt(row.completed_bookings),
  cancelled_bookings: toInt(row.cancelled_bookings),
  upcoming_appointments: toInt(row.upcoming_appointments),
  today_appointments: toInt(row.today_appointments),
  total_revenue: toFloat(row.total_revenue),
  today_revenue: toFloat(row.today_revenue),
});

module.exports = {
  normalizeCustomerStatsRow,
  normalizeBusinessStatsRow,
};
