import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { JwtAuthGuard } from './jwt-auth.guard';

/**
 * Represents the HTTP request structure inspected and modified
 * by the JWT authentication guard during unit tests.
 */
interface TestRequest {
  /** Incoming HTTP headers containing authentication credentials. */
  headers: {
    /** Authorization header containing the access token. */
    authorization?: string;
  };

  /** Authenticated identity attached to the request by the guard. */
  user?: {
    /** User email extracted from the verified JWT subject claim. */
    email: string;
  };
}

/**
 * Verifies the JWT authentication guard independently of the HTTP
 * server, database, and cryptographic token verification implementation.
 *
 * Covers public route access, authorization header validation,
 * token verification failures, subject claim validation, and
 * authenticated identity propagation.
 */
describe('JwtAuthGuard', () => {
  /** Authentication guard under test. */
  let guard: JwtAuthGuard;

  /** Mocked reflector used to control public route metadata. */
  let reflector: Reflector;

  /** Mocked JWT verification method used to simulate token validation. */
  let verifyAsync: jest.Mock;

  /**
   * Creates a new guard instance with isolated dependencies before
   * each test, preventing shared mock state between scenarios.
   */
  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;

    verifyAsync = jest.fn();

    const jwtService = {
      verifyAsync,
    } as unknown as JwtService;

    guard = new JwtAuthGuard(reflector, jwtService);
  });

  it('allows a public route without checking a token', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);

    await expect(
      guard.canActivate(createContext({ headers: {} })),
    ).resolves.toBe(true);

    expect(verifyAsync).not.toHaveBeenCalled();
  });

  it('allows a valid token and attaches its user identity', async () => {
    verifyAsync.mockResolvedValue({
      sub: 'maria@example.com',
      iat: 1,
      exp: 3601,
    });

    const request: TestRequest = {
      headers: {
        authorization: 'Bearer signed-token',
      },
    };

    await expect(
      guard.canActivate(createContext(request)),
    ).resolves.toBe(true);

    expect(request.user).toEqual({
      email: 'maria@example.com',
    });

    expect(verifyAsync).toHaveBeenCalledWith('signed-token', {
      algorithms: ['HS256'],
    });
  });

  it.each([
    undefined,
    '',
    'Bearer',
    'Bearer ',
    'Basic signed-token',
    'signed-token',
    'Bearer first-token second-token',
  ])('rejects an invalid authorization header: %p', async (authorization) => {
    const request: TestRequest = {
      headers: { authorization },
    };

    await expect(
      guard.canActivate(createContext(request)),
    ).rejects.toMatchObject({
      status: 401,
    });

    expect(verifyAsync).not.toHaveBeenCalled();
  });

  it.each([
    'invalid signature',
    'jwt expired',
    'jwt malformed',
    'invalid algorithm',
  ])('rejects a token when verification fails: %s', async (message) => {
    verifyAsync.mockRejectedValue(new Error(message));

    const request: TestRequest = {
      headers: {
        authorization: 'Bearer invalid-token',
      },
    };

    await expect(
      guard.canActivate(createContext(request)),
    ).rejects.toMatchObject({
      status: 401,
    });

    expect(request.user).toBeUndefined();
  });

  it.each([
    null,
    undefined,
    'invalid-payload',
    {},
    { sub: null },
    { sub: undefined },
    { sub: '' },
    { sub: '   ' },
    { sub: 24 },
    { sub: 0 },
    { sub: -1 },
    { sub: 1.5 },
    { sub: NaN },
    { sub: Infinity },
    { sub: true },
    { sub: {} },
    { sub: [] },
  ])('rejects a verified token with an invalid payload: %p', async (payload) => {
    verifyAsync.mockResolvedValue(payload);

    const request: TestRequest = {
      headers: {
        authorization: 'Bearer malformed-subject',
      },
    };

    await expect(
      guard.canActivate(createContext(request)),
    ).rejects.toMatchObject({
      status: 401,
    });

    expect(request.user).toBeUndefined();
  });
});

/**
 * Creates a minimal HTTP execution context for isolated guard testing.
 *
 * Provides handler and controller references for route metadata inspection
 * and exposes the mutable request through the HTTP context.
 *
 * @param request HTTP request inspected and modified by the guard.
 * @returns Mocked NestJS execution context containing the supplied request.
 */
function createContext(request: TestRequest): ExecutionContext {
  const handler = function protectedHandler(): void {};

  class TestController {}

  return {
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}
