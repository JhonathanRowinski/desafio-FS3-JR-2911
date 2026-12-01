/** Name of the integration test database. */
export const TEST_DATABASE_NAME: string;

/** Environments allowing automatic test database creation. */
export const ALLOWED_CREATION_ENVIRONMENTS: readonly string[];

/** Returns the validated test database connection string. */
export function getTestDatabaseUrl(): string;