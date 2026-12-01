import request from 'supertest';
import { Argon2PasswordHasher } from '../../src/infra/security/argon2-password-hasher';
import {
  closeIntegrationApp,
  createIntegrationApp,
  IntegrationApp,
  trackTestEmail,
  uniqueTestEmail,
} from './helpers/integration-app.helper';

/**
 * Verifies the user registration endpoint through HTTP integration tests.
 *
 * Covers request validation, data normalization, database persistence,
 * password hashing, duplicate email handling, response contract,
 * and concurrent registration attempts.
 */
describe('POST /auth/cadastro', () => {
  /** Application context shared throughout the test suite. */
  let context: IntegrationApp | undefined;

  /**
   * Initializes the application and establishes the database connection
   * required by the registration scenarios.
   */
  beforeAll(async () => {
    context = await createIntegrationApp();
  });

  /**
   * Removes user records registered by the test suite and releases
   * application resources after test execution.
   */
  afterAll(async () => {
    if (context) {
      await closeIntegrationApp(context);
    }
  });

  it('creates a normalized user and returns no response body', async () => {
    const email = uniqueTestEmail('register');

    trackTestEmail(context!, email);

    const response = await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: '  Maria da Silva  ',
        email: ` ${email.toUpperCase()} `,
        password: ' Demo Password ',
      })
      .expect(201);

    expect(response.text).toBe('');

    const user = await context!.prisma.user.findUnique({
      where: { email },
    });

    expect(user).toMatchObject({
      name: 'Maria da Silva',
      email,
    });
  });

  it('rejects an existing email with the documented conflict message', async () => {
    const email = uniqueTestEmail('duplicate');

    trackTestEmail(context!, email);

    const payload = {
      name: 'Maria',
      email,
      password: 'Password123',
    };

    await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send(payload)
      .expect(201);

    const response = await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send(payload)
      .expect(409);

    expect(response.body.message).toBe('Usuário já cadastrado.');
  });

  it('rejects an invalid email before persisting a user', async () => {
    const email = uniqueTestEmail('invalid').replace('@', '-');

    trackTestEmail(context!, email);

    await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Maria',
        email,
        password: 'Password123',
      })
      .expect(400);

    await expect(
      context!.prisma.user.findUnique({
        where: { email },
      }),
    ).resolves.toBeNull();
  });

  it('rejects a password shorter than eight characters', async () => {
    const email = uniqueTestEmail('short');

    trackTestEmail(context!, email);

    await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Maria',
        email,
        password: 'short',
      })
      .expect(400);
  });

  it.each(['name', 'email', 'password'])(
    'rejects a request without %s',
    async (field) => {
      const email = uniqueTestEmail('missing');

      trackTestEmail(context!, email);

      const payload: Record<string, string> = {
        name: 'Maria',
        email,
        password: 'Password123',
      };

      delete payload[field];

      await request(context!.app.getHttpServer())
        .post('/auth/cadastro')
        .send(payload)
        .expect(400);
    },
  );

  it('stores a verifiable Argon2id hash instead of the plaintext password', async () => {
    const email = uniqueTestEmail('hash');
    const password = 'Case Sensitive Password';

    trackTestEmail(context!, email);

    await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Hash Test',
        email,
        password,
      })
      .expect(201);

    const user = await context!.prisma.user.findUniqueOrThrow({
      where: { email },
    });

    expect(user.passwordHash).not.toBe(password);
    expect(user.passwordHash).toContain('$argon2id$');

    await expect(
      new Argon2PasswordHasher().verify(password, user.passwordHash),
    ).resolves.toBe(true);
  });

  it('never includes password, hash, or token fields in its response', async () => {
    const email = uniqueTestEmail('response');

    trackTestEmail(context!, email);

    const response = await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Safe Response',
        email,
        password: 'Password123',
      })
      .expect(201);

    expect(response.body).toEqual({});
    expect(response.text).toBe('');
  });

  it('allows exactly one of two concurrent registrations with the same email', async () => {
    const email = uniqueTestEmail('concurrent');

    trackTestEmail(context!, email);

    const payload = {
      name: 'Concurrent User',
      email,
      password: 'Password123',
    };

    // Sends simultaneous requests to verify duplicate email handling
    // when both registration attempts compete for the same database record.
    const responses = await Promise.all([
      request(context!.app.getHttpServer())
        .post('/auth/cadastro')
        .send(payload),
      request(context!.app.getHttpServer())
        .post('/auth/cadastro')
        .send(payload),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);

    const conflict = responses.find(({ status }) => status === 409);

    expect(conflict?.body.message).toBe('Usuário já cadastrado.');

    await expect(
      context!.prisma.user.count({
        where: { email },
      }),
    ).resolves.toBe(1);
  });

  it('rejects properties outside the registration contract', async () => {
    const email = uniqueTestEmail('extra');

    trackTestEmail(context!, email);

    await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Unexpected Property',
        email,
        password: 'Password123',
        isAdmin: true,
      })
      .expect(400);
  });
});