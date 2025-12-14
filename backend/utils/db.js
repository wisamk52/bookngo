const pool = require('../config/database');

/**
 * Execute a callback within a database transaction.
 * Automatically begins, commits, or rolls back the transaction.
 *
 * @param {(client: import('pg').PoolClient) => Promise<T>} handler
 * @returns {Promise<T>}
 */
const withTransaction = async (handler) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await handler(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('Failed to rollback transaction:', rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
};

/**
 * Resolve a query executor, defaulting to the shared connection pool.
 * Allows models to support optional transactional clients without duplicating logic.
 *
 * @param {import('pg').PoolClient | typeof pool | undefined} executor
 * @returns {{ query: import('pg').PoolClient['query'] }}
 */
const resolveExecutor = (executor) => executor || pool;

module.exports = {
  withTransaction,
  resolveExecutor,
};
