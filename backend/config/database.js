const { Pool } = require('pg');
const env = require('./env');

const parseNumber = (value, fallback) => {
  if (value === undefined || value === null) return fallback;
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const pool = new Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  database: env.DB_NAME,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  ssl: env.NODE_ENV === 'production'
    ? { rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' }
    : false,
  max: parseNumber(env.DB_POOL_MAX, 10),
  idleTimeoutMillis: parseNumber(env.DB_IDLE_TIMEOUT, 30000),
  connectionTimeoutMillis: parseNumber(env.DB_CONNECTION_TIMEOUT, 5000),
});

// Test the connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Database connection error:', err);
});

module.exports = pool;
