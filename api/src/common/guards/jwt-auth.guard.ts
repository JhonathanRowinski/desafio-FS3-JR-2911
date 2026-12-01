import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

/** Claims required from a verified access token. */
interface AccessTokenPayload extends Record<string, unknown> {
  /** Integer user identifier in the JWT subject claim. */
  sub: number;
}

/** Minimal HTTP request shape extended with the authenticated identity. */
interface AuthenticatedRequest {
  /** Incoming HTTP authorization headers. */
  headers: { authorization?: string };

  /** Verified identity attached by the guard. */
  user?: { id: number };
}

/** Enforces Bearer JWT authentication for all non-public HTTP endpoints. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  /**
   * Creates the guard with route metadata and JWT verification services.
   * @param reflector Reads public metadata from handlers and controllers.
   * @param jwtService Verifies token signatures and expiration.
   */
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Allows public routes or attaches a verified user identity to the request.
   * @param context Nest execution context for the current HTTP request.
   * @returns Whether request processing may continue.
   * @throws UnauthorizedException When the Bearer token is absent or invalid.
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const match = request.headers.authorization?.match(/^Bearer\s+([^\s]+)$/i);

    if (!match) {
      throw new UnauthorizedException();
    }

    try {
      const payload: unknown = await this.jwtService.verifyAsync<Record<string, unknown>>(
        match[1],
        {
          algorithms: ['HS256'],
        },
      );

      if (!isAccessTokenPayload(payload)) {
        throw new UnauthorizedException();
      }

      request.user = { id: payload.sub };

      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}

/**
 * Confirms a verified payload has a positive integer subject.
 * @param value Payload returned by the signature-verifying JWT service.
 * @returns Whether the payload has the required subject claim.
 */
function isAccessTokenPayload(value: unknown): value is AccessTokenPayload {
  if (typeof value !== 'object' || value === null || !('sub' in value)) {
    return false;
  }

  const subject = value.sub;

  return typeof subject === 'number' && Number.isInteger(subject) && subject > 0;
}