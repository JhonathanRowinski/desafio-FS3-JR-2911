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
 * Verifies the global JWT authentication guard through HTTP integration tests.
 *
 * Covers public route access, protected route authentication, authenticated
 * email propagation, token expiration, and signature integrity using
 * the initialized application and integration test database.
 */
describe('global JWT guard', () => {
  /** Application context shared throughout the test suite. */
  let context: IntegrationApp | undefined;

  /** Unique email address identifying the test user. */
  let email: string;

  /** Plain-text password used to authenticate the test user. */
  let password: string;

  /**
   * Initializes the test application and creates a dedicated user
   * with hashed credentials for authentication scenarios.
   *
   * Registers the user email for cleanup after test execution.
   */
  beforeAll(async () => {
    context = await createIntegrationApp();

    email = uniqueTestEmail('guard');
    password = 'Guard Password!';

    trackTestEmail(context, email);

    const passwordHash = await new Argon2PasswordHasher().hash(password);

    await context.prisma.user.create({
      data: {
        name: 'Guard Test User',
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

  it('allows a public route without a token', async () => {
    await request(context!.app.getHttpServer())
      .get('/integration/public')
      .expect(200, { access: 'public' });
  });

  it('allows a protected route with a valid token and exposes its verified email', async () => {
    const login = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    await request(context!.app.getHttpServer())
      .get('/integration/protected')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200, { email });
  });

  it('rejects a protected route without a token', async () => {
    const response = await request(context!.app.getHttpServer())
      .get('/integration/protected')
      .expect(401);

    expect(response.body).toEqual({
      statusCode: 401,
      message: 'Unauthorized',
    });
  });

  it('rejects a cryptographically valid but expired token', async () => {
    const jwtService = context!.app.get(JwtService);

    const expiredToken = await jwtService.signAsync(
      { sub: email },
      {
        algorithm: 'HS256',
        expiresIn: -1,
      },
    );

    const response = await request(context!.app.getHttpServer())
      .get('/integration/protected')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);

    expect(response.body).toEqual({
      statusCode: 401,
      message: 'Unauthorized',
    });
  });

  it('rejects a token with an altered signature', async () => {
    const login = await request(context!.app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const [header, payload, signature] = login.body.accessToken.split('.') as [
      string,
      string,
      string,
    ];

    // Alters the signature while preserving the original header and payload.
    const firstSignatureCharacter = signature[0] === 'A' ? 'B' : 'A';
    const alteredSignature = `${firstSignatureCharacter}${signature.slice(1)}`;
    const alteredToken = `${header}.${payload}.${alteredSignature}`;

    const response = await request(context!.app.getHttpServer())
      .get('/integration/protected')
      .set('Authorization', `Bearer ${alteredToken}`)
      .expect(401);

    expect(response.body).toEqual({
      statusCode: 401,
      message: 'Unauthorized',
    });
  });
});