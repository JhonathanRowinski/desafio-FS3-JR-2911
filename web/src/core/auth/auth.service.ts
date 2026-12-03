import { authRepository } from '../../data/auth/auth.repository';
import type { LoginRequestDto } from '../../data/auth/dto/login-request.dto';
import type { RegisterRequestDto } from '../../data/auth/dto/register-request.dto';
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

  /**
   * Creates an account through the authentication repository, leaving session
   * establishment to the subsequent sign-in.
   * @param credentials Account details collected by the registration form.
   * @returns A promise that resolves after the API has created the account.
   */
  async register(credentials: RegisterRequestDto): Promise<void> {
    await authRepository.register(credentials);
  },

  /**
   * Ends the current session through the shared store so route guards react to logout.
   */
  logout(): void {
    authSession.clearSession();
  },
};
