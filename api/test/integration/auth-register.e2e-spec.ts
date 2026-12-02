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
 * Verifies request validation, data normalization, user persistence,
 * password hashing, and duplicate email handling through HTTP integration tests.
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
   * Removes records registered by the test suite and releases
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
        email: email.toUpperCase(),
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

    expect(response.body).toEqual({
      statusCode: 409,
      message: 'Usuário já cadastrado.',
      detail: 'Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login.',
    });
  });

  it('rejects an existing email regardless of letter casing', async () => {
    const email = uniqueTestEmail('duplicate-case');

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
      .send({
        ...payload,
        email: email.toUpperCase(),
      })
      .expect(409);

    expect(response.body).toEqual({
      statusCode: 409,
      message: 'Usuário já cadastrado.',
      detail: 'Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login.',
    });

    await expect(
      context!.prisma.user.count({
        where: { email },
      }),
    ).resolves.toBe(1);
  });

  it('rejects an invalid email before persisting a user', async () => {
    const email = uniqueTestEmail('invalid').replace('@', '-');

    trackTestEmail(context!, email);

    const response = await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Maria',
        email,
        password: 'Password123',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });

    expect(response.body.detail).toEqual(
      expect.arrayContaining(['email must be an email']),
    );

    await expect(
      context!.prisma.user.findUnique({
        where: { email },
      }),
    ).resolves.toBeNull();
  });

  it('rejects an email containing surrounding whitespace', async () => {
    const email = uniqueTestEmail('whitespace-email');

    trackTestEmail(context!, email);
    trackTestEmail(context!, ` ${email} `);

    const response = await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Maria',
        email: ` ${email} `,
        password: 'Password123',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });

    expect(response.body.detail).toEqual(
      expect.arrayContaining(['email must be an email']),
    );

    await expect(
      context!.prisma.user.count({
        where: {
          email: {
            in: [email, ` ${email} `],
          },
        },
      }),
    ).resolves.toBe(0);
  });

  it('rejects a name containing only whitespace', async () => {
    const email = uniqueTestEmail('whitespace-name');

    trackTestEmail(context!, email);

    const response = await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: '   ',
        email,
        password: 'Password123',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });

    expect(response.body.detail).toEqual(
      expect.arrayContaining([expect.stringMatching(/^name\b/)]),
    );

    await expect(
      context!.prisma.user.findUnique({
        where: { email },
      }),
    ).resolves.toBeNull();
  });

  it('rejects a password shorter than eight characters', async () => {
    const email = uniqueTestEmail('short');

    trackTestEmail(context!, email);

    const response = await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Maria',
        email,
        password: 'short',
      })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });

    expect(response.body.detail).toEqual(
      expect.arrayContaining([
        'password must be longer than or equal to 8 characters',
      ]),
    );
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

      const response = await request(context!.app.getHttpServer())
        .post('/auth/cadastro')
        .send(payload)
        .expect(400);

      expect(response.body.statusCode).toBe(400);
      expect(response.body.message).toBe('Dados inválidos.');
      expect(Array.isArray(response.body.detail)).toBe(true);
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

  it('preserves the original password when hashing credentials', async () => {
    const email = uniqueTestEmail('password-whitespace');
    const password = ' Demo Password ';

    trackTestEmail(context!, email);

    await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Maria',
        email,
        password,
      })
      .expect(201);

    const user = await context!.prisma.user.findUniqueOrThrow({
      where: { email },
    });

    const passwordHasher = new Argon2PasswordHasher();

    await expect(
      passwordHasher.verify(password, user.passwordHash),
    ).resolves.toBe(true);

    await expect(
      passwordHasher.verify(password.trim(), user.passwordHash),
    ).resolves.toBe(false);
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

    expect(conflict?.body).toEqual({
      statusCode: 409,
      message: 'Usuário já cadastrado.',
      detail: 'Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login.',
    });

    await expect(
      context!.prisma.user.count({
        where: { email },
      }),
    ).resolves.toBe(1);
  });

  it('rejects properties outside the registration contract', async () => {
    const email = uniqueTestEmail('extra');

    trackTestEmail(context!, email);

    const response = await request(context!.app.getHttpServer())
      .post('/auth/cadastro')
      .send({
        name: 'Unexpected Property',
        email,
        password: 'Password123',
        isAdmin: true,
      })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });

    expect(response.body.detail).toEqual(
      expect.arrayContaining(['property isAdmin should not exist']),
    );
  });
});
