import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { TokenGenerator } from './token-generator';

/** Creates HS256 access tokens with a configured lifetime and the user identifier in sub. */
@Injectable()
export class JwtTokenGenerator extends TokenGenerator {
  /** Creates the token generator.
   * @param jwtService JWT service configured with the application signing key.
   */
  constructor(private readonly jwtService: JwtService) {
    super();
  }

  /** Signs an access token containing only the subject identifier.
   * @param email Formatted email address of the authenticated user.
   * @returns Signed JWT access token.
   */
  generateAccessToken(email: string): Promise<string> {
    const expiresIn = Number(process.env.JWT_EXPIRES_IN_SECONDS);
    return this.jwtService.signAsync({ sub: email }, { algorithm: 'HS256', expiresIn: expiresIn });
  }
}
