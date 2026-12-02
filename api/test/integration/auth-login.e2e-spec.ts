import { JwtService } from '@nestjs/jwt';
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
 * Represents the JWT claims inspected after cryptographic verification
 * of an access token issued by the authentication service.
 */
interface VerifiedAccessToken {
  /** Normalized email address associated with the authenticated identity. */
  sub: string;

  /** Token issuance timestamp in Unix seconds. */
  iat: number;

  /** Token expiration timestamp in Unix seconds. */
  exp: number;
}

/**
 * Verifies credential authentication, request validation, email normalization,
 * response contracts, and access token integrity through HTTP integration tests.
 */
describe('POST /auth/login', () => {
  /** Application context shared throughout the test suite. */
  let context: IntegrationApp | undefined;

  /** Unique email address identifying the test user. */
  let email: string;

  /** Original password containing intentional surrounding whitespace. */
  let password: string;

  /**
   * Initializes the test application and creates a dedicated user
   * with hashed credentials for authentication scenarios.
   */
  beforeAll(async () => {
    context = await createIntegrationApp();

    email = uniqueTestEmail('login');
    password = ' Verbatim Password! ';

    trackTestEmail(context, email);

    const passwordHash = await new Argon2PasswordHasher().hash(password);

    await context.prisma.user.create({
      data: {
        name: 'Login Test User',
        email,
        passwordHash,
      },
      select: {
        id: true,
      },
    });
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

  it('authenticates a user with valid credentials', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    expect(response.body.name).toBe('Login Test User');
    expect(typeof response.body.accessToken).toBe('string');
  });

  it('authenticates a user with an uppercase email address', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: email.toUpperCase(),
        password,
      })
      .expect(200);

    expect(response.body.name).toBe('Login Test User');
    expect(typeof response.body.accessToken).toBe('string');
  });

  it('returns the same generic error for an unknown email and a wrong password', async () => {
    const unknown = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: uniqueTestEmail('unknown'),
        password,
      })
      .expect(401);

    const wrongPassword = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email,
        password: 'wrong-password',
      })
      .expect(401);

    const errorResponse = {
      statusCode: 401,
      message: 'E-mail ou senha incorretos.',
      detail: 'Verifique os dados e tente novamente.',
    };

    expect(unknown.body).toEqual(errorResponse);
    expect(wrongPassword.body).toEqual(errorResponse);
  });

  it('rejects an invalid email format', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'not-an-email',
        password,
      })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });

    expect(response.body.detail).toEqual(
      expect.arrayContaining(['email must be an email']),
    );
  });

  it('rejects an email containing surrounding whitespace', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: ` ${email} `,
        password,
      })
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });

    expect(response.body.detail).toEqual(
      expect.arrayContaining(['email must be an email']),
    );
  });

  it('rejects a password that differs from the original whitespace', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email,
        password: password.trim(),
      })
      .expect(401);

    expect(response.body).toEqual({
      statusCode: 401,
      message: 'E-mail ou senha incorretos.',
      detail: 'Verifique os dados e tente novamente.',
    });
  });

  it.each(['email', 'password'])('rejects login without %s', async (field) => {
    const payload: Record<string, string> = { email, password };

    delete payload[field];

    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send(payload)
      .expect(400);

    expect(response.body.statusCode).toBe(400);
    expect(response.body.message).toBe('Dados inválidos.');
    expect(Array.isArray(response.body.detail)).toBe(true);
  });

  it('returns exactly accessToken and name', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    expect(Object.keys(response.body).sort()).toEqual(['accessToken', 'name']);
    expect(response.body.name).toBe('Login Test User');
  });

  it('cryptographically verifies the returned token using the configured secret', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const jwtService = context!.app.get(JwtService);

    await expect(
      jwtService.verifyAsync<VerifiedAccessToken>(response.body.accessToken, {
        algorithms: ['HS256'],
      }),
    ).resolves.toMatchObject({
      sub: expect.any(String),
    });
  });

  it('places the normalized user email in the subject claim', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: email.toUpperCase(),
        password,
      })
      .expect(200);

    const jwtService = context!.app.get(JwtService);

    const payload = await jwtService.verifyAsync<VerifiedAccessToken>(
      response.body.accessToken,
      {
        algorithms: ['HS256'],
      },
    );

    expect(payload.sub).toBe(email);
  });

  it('sets the token lifetime according to the configured expiration', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const jwtService = context!.app.get(JwtService);

    const payload = await jwtService.verifyAsync<VerifiedAccessToken>(
      response.body.accessToken,
      {
        algorithms: ['HS256'],
      },
    );

    const expiresInSeconds = Number(process.env.JWT_EXPIRES_IN_SECONDS);
    expect(payload.exp - payload.iat).toBe(expiresInSeconds);
  });
});
