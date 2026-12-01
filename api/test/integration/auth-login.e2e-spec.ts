import request from 'supertest';
import { JwtService } from '@nestjs/jwt';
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
  /** Persisted user identifier associated with the authenticated identity. */
  sub: number;

  /** Token issuance timestamp in Unix seconds. */
  iat: number;

  /** Token expiration timestamp in Unix seconds. */
  exp: number;
}

/**
 * Verifies the login endpoint through HTTP integration tests.
 *
 * Covers credential authentication, request validation, email normalization,
 * response contract, generic authentication errors, and the integrity
 * and lifetime of issued access tokens.
 */
describe('POST /auth/login', () => {
  /** Application context shared throughout the test suite. */
  let context: IntegrationApp | undefined;

  /** Unique email address identifying the test user. */
  let email: string;

  /** Plain-text password containing intentional surrounding whitespace. */
  let password: string;

  /** Persisted user identifier used to validate the JWT subject claim. */
  let userId: number;

  /**
   * Initializes the test application and creates a dedicated user
   * with hashed credentials for login scenarios.
   *
   * Preserves surrounding password whitespace to verify that authentication
   * accepts the original password without unintended normalization.
   *
   * Registers the user email for cleanup after test execution.
   */
  beforeAll(async () => {
    context = await createIntegrationApp();

    email = uniqueTestEmail('login');
    password = ' Verbatim Password! ';

    trackTestEmail(context, email);

    const passwordHash = await new Argon2PasswordHasher().hash(password);

    const user = await context.prisma.user.create({
      data: {
        name: 'Login Test User',
        email,
        passwordHash,
      },
      select: {
        id: true,
      },
    });

    userId = user.id;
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

    const message =
      'E-mail ou senha incorretos. Verifique os dados e tente novamente.';

    expect(unknown.body.message).toBe(message);
    expect(wrongPassword.body.message).toBe(message);
  });

  it('rejects an invalid email format', async () => {
    await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'not-an-email',
        password,
      })
      .expect(400);
  });

  it.each(['email', 'password'])('rejects login without %s', async (field) => {
    const payload: Record<string, string> = { email, password };

    delete payload[field];

    await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send(payload)
      .expect(400);
  });

  it('returns exactly accessToken and name', async () => {
    const response = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: ` ${email.toUpperCase()} `,
        password,
      })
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
      sub: expect.any(Number),
    });
  });

  it('places the persisted user identifier in the subject claim', async () => {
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

    expect(payload.sub).toBe(userId);
  });

  it('sets a token lifetime of exactly 3600 seconds', async () => {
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

    expect(payload.exp - payload.iat).toBe(3600);
  });
});