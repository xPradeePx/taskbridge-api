const { PrismaClient } = require('@prisma/client');

/**
 * Singleton Prisma client shared across services to avoid exhausting
 * DB connections with multiple pools.
 */
const prisma = new PrismaClient();

module.exports = prisma;