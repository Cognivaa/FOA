const prisma = require('../config/prisma');

/**
 * Check active database connectivity
 */
const checkDatabaseConnection = async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true };
  } catch (err) {
    return { connected: false, error: err.message };
  }
};

/**
 * Run operations within a PostgreSQL transaction
 * @param {Function} callback - (tx) => Promise<any>
 * @param {Object} [options] - transaction timeout and isolation options
 */
const withTransaction = async (callback, options = {}) => {
  return prisma.$transaction(async (tx) => {
    return callback(tx);
  }, options);
};

/**
 * Disconnect Prisma Client gracefully
 */
const disconnectDatabase = async () => {
  await prisma.$disconnect();
};

module.exports = {
  checkDatabaseConnection,
  withTransaction,
  disconnectDatabase,
};

