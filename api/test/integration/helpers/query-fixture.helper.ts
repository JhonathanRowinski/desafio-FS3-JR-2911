import { randomBytes } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import request from 'supertest';

import { Argon2PasswordHasher } from '../../../src/infra/security/argon2-password-hasher';
import {
  IntegrationApp,
  trackTestEmail,
  uniqueTestEmail,
} from './integration-app.helper';

/** Access tokens used by authenticated and expired query scenarios. */
export interface QueryCredentials {
  /** Access token issued by the HTTP login endpoint. */
  accessToken: string;

  /** Signed token whose expiration is already in the past. */
  expiredToken: string;
}

/**
 * Creates a dedicated user and obtains credentials for protected query tests.
 *
 * @param context Initialized integration test application.
 * @param label Prefix identifying the suite that owns the user.
 * @returns Valid and expired tokens for the dedicated user.
 * @throws If the user cannot be persisted, authenticated, or issued a token.
 */
export async function createQueryCredentials(
  context: IntegrationApp,
  label: string,
): Promise<QueryCredentials> {
  const email = uniqueTestEmail(label);
  const password = 'Query Test Password!';

  trackTestEmail(context, email);

  const passwordHash = await new Argon2PasswordHasher().hash(password);

  await context.prisma.user.create({
    data: { name: 'Query Test User', email, passwordHash },
    select: { id: true },
  });

  const response = await request(context.app.getHttpServer())
    .post('/auth/login')
    .send({ email, password })
    .expect(200);

  const expiredToken = await context.app
    .get(JwtService)
    .signAsync({ sub: email }, { algorithm: 'HS256', expiresIn: -1 });

  return { accessToken: response.body.accessToken as string, expiredToken };
}

/**
 * Generates two court acronyms with known sort order and distinct formats.
 *
 * @returns An alphabetic acronym and a ten-character alphanumeric acronym.
 */
export function uniqueCourtAcronyms(): [string, string] {
  const suffix = [...randomBytes(5)]
    .map((byte) => String.fromCharCode(65 + (byte % 26)))
    .join('');

  return [`A${suffix}`, `B${suffix}TRF1`];
}

/**
 * Persists a suite's court options and registers their acronyms for cleanup.
 *
 * @param context Initialized integration test application.
 * @param courts Court records owned by the suite.
 * @returns Promise resolved after the courts are registered for cleanup.
 * @throws If the court fixtures cannot be persisted.
 */
export async function createTestCourts(
  context: IntegrationApp,
  courts: Prisma.CourtCreateManyInput[],
): Promise<void> {
  await context.prisma.court.createMany({ data: courts });

  for (const { acronym } of courts) {
    context.ownedCourtAcronyms.add(acronym);
  }
}

/**
 * Persists deterministic communication fixtures and tracks only their IDs.
 *
 * @param context Initialized integration test application.
 * @param communications Communication records owned by the suite.
 * @returns Promise resolved after the communications are registered for cleanup.
 * @throws If the communication fixtures cannot be persisted.
 */
export async function createTestCommunications(
  context: IntegrationApp,
  communications: Prisma.CommunicationCreateManyInput[],
): Promise<void> {
  await context.prisma.communication.createMany({ data: communications });

  for (const { id } of communications) {
    context.ownedCommunicationIds.add(id);
  }
}
