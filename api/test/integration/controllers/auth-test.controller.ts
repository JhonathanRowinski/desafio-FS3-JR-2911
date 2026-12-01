import { Controller, Get, Req } from '@nestjs/common';
import { Public } from '../../../src/common/decorators/public.decorator';

/**
 * Represents the authenticated request structure required by
 * the test controller after JWT validation.
 */
interface TestAuthenticatedRequest {
  /** Verified user identity attached to the request by JwtAuthGuard. */
  user: {
    /** User identifier extracted from the verified JWT subject claim. */
    id: number;
  };
}

/**
 * Provides test-specific endpoints for validating the behavior
 * of the global JWT authentication guard.
 *
 * Registered exclusively in the integration test application to verify
 * public route access, protected route authentication, and authenticated
 * identity propagation.
 */
@Controller('integration')
export class AuthTestController {
  /**
   * Provides a public endpoint to verify that routes decorated
   * with Public can be accessed without an authentication token.
   *
   * @returns Response indicating successful access to a public route.
   */
  @Public()
  @Get('public')
  publicRoute(): { access: string } {
    return { access: 'public' };
  }

  /**
   * Provides a protected endpoint to verify JWT authentication
   * and the propagation of the authenticated user identity.
   *
   * @param request HTTP request populated by the global JWT guard.
   * @returns Response containing the verified user identifier.
   */
  @Get('protected')
  protectedRoute(@Req() request: TestAuthenticatedRequest): { userId: number } {
    return { userId: request.user.id };
  }
}