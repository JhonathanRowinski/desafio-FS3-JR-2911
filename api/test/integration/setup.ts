import { resolve } from 'node:path';
import { config } from 'dotenv';
import { getTestDatabaseUrl } from '../../scripts/test-database-url.cjs';

/** Loads the environment settings for integration tests. */
config({
  path: resolve(__dirname, '../../.env'),
  quiet: true,
});

/** Configures Prisma to use the validated test database. */
process.env.DATABASE_URL = getTestDatabaseUrl();