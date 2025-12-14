const test = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeCustomerStatsRow,
  normalizeBusinessStatsRow,
} = require('../utils/stats');

test('normalizeCustomerStatsRow handles numeric strings and nulls', () => {
  const row = {
    total_bookings: '5',
    pending_bookings: '2',
    confirmed_bookings: '1',
    completed_bookings: '2',
    cancelled_bookings: null,
    upcoming_appointments: undefined,
  };

  const normalized = normalizeCustomerStatsRow(row);

  assert.deepEqual(normalized, {
    total_bookings: 5,
    pending_bookings: 2,
    confirmed_bookings: 1,
    completed_bookings: 2,
    cancelled_bookings: 0,
    upcoming_appointments: 0,
    total_spent: 0,
  });
});

test('normalizeBusinessStatsRow handles floats and missing fields', () => {
  const row = {
    total_bookings: '12',
    pending_bookings: '3',
    confirmed_bookings: '4',
    completed_bookings: '5',
    cancelled_bookings: '1',
    upcoming_appointments: '6',
    today_appointments: '2',
    total_revenue: '450.75',
    today_revenue: null,
  };

  const normalized = normalizeBusinessStatsRow(row);

  assert.deepEqual(normalized, {
    total_bookings: 12,
    pending_bookings: 3,
    confirmed_bookings: 4,
    completed_bookings: 5,
    cancelled_bookings: 1,
    upcoming_appointments: 6,
    today_appointments: 2,
    total_revenue: 450.75,
    today_revenue: 0,
  });
});
