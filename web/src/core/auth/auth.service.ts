import { authRepository } from '../../data/auth/auth.repository';
import type { LoginRequestDto } from '../../data/auth/dto/login-request.dto';
import { authSession } from './auth.session';

export const authService = {
  /**
   * Authenticates the user through the authentication repository
   * and establishes the session consumed by the application's
   * authentication context and route protection mechanisms.
   *
   * @param credentials Credentials provided by the authentication flow.
   */
  async login(credentials: LoginRequestDto): Promise<void> {
    const { accessToken, name } = await authRepository.login(credentials);

    authSession.setSession(accessToken, name);
  },
};
