const { resolve } = require('node:path');
const { PrismaClient } = require('@prisma/client');
const dotenv = require('dotenv');

const {
  TEST_DATABASE_NAME,
  ALLOWED_CREATION_ENVIRONMENTS,
  getTestDatabaseUrl,
} = require('./test-database-url.cjs');

dotenv.config({
  path: resolve(__dirname, '../.env'),
  quiet: true,
});

/**
 * Ensures the integration test database exists before migrations
 * are applied and the test suites are executed.
 *
 * Connects to the PostgreSQL administrative database to verify whether
 * the test database exists and creates it only in authorized environments.
 *
 * @returns {Promise<void>} Resolves when the test database is available.
 * @throws {Error} If database creation is not authorized or a database operation fails.
 */
async function main() {
  const databaseUrl = new URL(getTestDatabaseUrl());
  databaseUrl.pathname = '/postgres';

  const prisma = new PrismaClient({
    datasources: {
      db: { url: databaseUrl.toString() },
    },
  });

  try {
    const [{ exists }] = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT 1
        FROM pg_database
        WHERE datname = ${TEST_DATABASE_NAME}
      )
    `;

    if (exists) {
      return;
    }

    if (!ALLOWED_CREATION_ENVIRONMENTS.includes(process.env.NODE_ENV)) {
      throw new Error('Criação do banco de testes não autorizada.');
    }

    // Database identifiers cannot be parameterized.
    // The database name is provided by a trusted application constant.
    await prisma.$executeRawUnsafe(
      `CREATE DATABASE "${TEST_DATABASE_NAME}"`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(
    '[TestDatabase]',
    error instanceof Error ? error.message : error,
  );

  process.exitCode = 1;
});