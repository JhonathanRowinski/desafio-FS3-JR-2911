/** Expected database name for integration test execution. */
const TEST_DATABASE_NAME = 'juscash_test';

/** Environments where automatic test database creation is permitted. */
const ALLOWED_CREATION_ENVIRONMENTS = ['local', 'development', 'test'];

/** Supported PostgreSQL connection URL protocols. */
const ALLOWED_PROTOCOLS = ['postgres:', 'postgresql:'];

/**
 * Validates and returns the integration test database connection string.
 *
 * Centralizes connection validation for database preparation, migration,
 * and integration test execution, preventing the use of unexpected
 * database names, unsupported protocols, or production environments.
 *
 * @returns {string} Validated test database connection string.
 * @throws {Error} If the environment is production or the connection
 * string is missing, malformed, or references an unsupported protocol
 * or unexpected database name.
 */
function getTestDatabaseUrl() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Testes de integração não permitidos em produção.');
  }

  const databaseUrl = process.env.TEST_DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('TEST_DATABASE_URL não configurada.');
  }

  let url;

  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error('TEST_DATABASE_URL inválida.');
  }

  if (!ALLOWED_PROTOCOLS.includes(url.protocol)) {
    throw new Error('Protocolo de conexão inválido.');
  }

  if (url.pathname !== `/${TEST_DATABASE_NAME}`) {
    throw new Error('Banco de testes inválido.');
  }

  return databaseUrl;
}

module.exports = {
  TEST_DATABASE_NAME,
  ALLOWED_CREATION_ENVIRONMENTS,
  getTestDatabaseUrl,
};