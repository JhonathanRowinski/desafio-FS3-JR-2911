const { spawnSync } = require('node:child_process');
const { resolve } = require('node:path');
const dotenv = require('dotenv');

const { getTestDatabaseUrl } = require('./test-database-url.cjs');

dotenv.config({
  path: resolve(__dirname, '../.env'),
  quiet: true,
});

/** Project root directory used as the Prisma CLI working directory. */
const ROOT_DIR = resolve(__dirname, '..');

/** Prisma schema path relative to the project root directory. */
const SCHEMA_PATH = 'prisma/schema.prisma';

/**
 * Applies pending Prisma migrations to the integration test database
 * after its creation and before the test suites are executed.
 *
 * Runs the Prisma CLI in a separate process, overriding its DATABASE_URL
 * with the validated test database connection string to ensure migrations
 * target the intended test database.
 *
 * @returns {void}
 * @throws {Error} If the test database URL is invalid, the Prisma CLI
 * cannot be executed, or the migration process fails.
 */
function main() {
  const databaseUrl = getTestDatabaseUrl();
  const prismaCli = require.resolve('prisma/build/index.js');

  const result = spawnSync(
    process.execPath,
    [prismaCli, 'migrate', 'deploy', '--schema', SCHEMA_PATH],
    {
      cwd: ROOT_DIR,
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
      },
      stdio: 'inherit',
    },
  );

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error('Falha na execução das migrations.');
  }
}

try {
  main();
} catch (error) {
  console.error(
    '[TestMigration]',
    error instanceof Error ? error.message : error,
  );

  process.exitCode = 1;
}