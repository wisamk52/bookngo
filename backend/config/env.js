const path = require('path');
const dotenv = require('dotenv');

const envFileName = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
const projectRoot = path.resolve(__dirname, '..', '..');
const attemptedPaths = [
  path.resolve(projectRoot, envFileName),
  path.resolve(__dirname, '..', envFileName)
];

let loaded = false;
for (const envPath of attemptedPaths) {
  const result = dotenv.config({ path: envPath });
  if (!result.error) {
    loaded = true;
    break;
  }
}

if (!loaded && process.env.NODE_ENV !== 'production') {
  console.warn('⚠️  Environment file not found; relying on process environment variables.');
}

const requiredVariables = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER',
  'DB_PASSWORD',
  'JWT_SECRET'
];

const missing = requiredVariables.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

const parsedPort = parseInt(process.env.DB_PORT, 10);
if (Number.isNaN(parsedPort)) {
  throw new Error('DB_PORT environment variable must be a valid integer');
}

process.env.DB_PORT = parsedPort;

if (!process.env.JWT_EXPIRES_IN) {
  process.env.JWT_EXPIRES_IN = '1d';
}

module.exports = process.env;
