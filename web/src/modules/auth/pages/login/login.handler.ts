import type { NavigateFunction } from 'react-router';
import { authService } from '../../../../core/auth/auth.service';
import { getApiError } from '../../../../core/http/api-error';
import type { LoginRequestDto } from '../../../../data/auth/dto/login-request.dto';

/**
 * Coordinates the authentication flow and redirects the user to the
 * communications page once the authenticated session is established.
 *
 * Handles authentication failures by exposing API messages exclusively
 * for unauthorized responses and providing generic feedback for
 * unexpected errors.
 *
 * @param credentials Validated credentials collected by the login page.
 * @param navigate Navigation function used to complete the authentication flow.
 * @returns A user-facing error message when authentication fails;
 * otherwise, no value is returned.
 */
export async function login(
  credentials: LoginRequestDto,
  navigate: NavigateFunction,
): Promise<string | void> {
  try {
    await authService.login(credentials);
    navigate('/comunicacoes', { replace: true });
  } catch (error) {
    const apiError = getApiError(error);

    if (apiError?.statusCode === 401) {
      const msgDetail = apiError.detail ? ` ${apiError.detail}` : '';
      return apiError.message + msgDetail;
    }

    return 'Não foi possível entrar. Tente novamente.';
  }
}
