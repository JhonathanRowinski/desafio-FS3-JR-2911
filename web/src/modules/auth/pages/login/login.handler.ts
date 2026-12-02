import { authSession } from '../../../../core/auth/auth.session';
import { getApiError } from '../../../../core/http/api-error';
import { authRepository } from '../../../../data/auth/auth.repository';
import type { LoginRequestDto } from '../../../../data/auth/dto/login-request.dto';
import type { LoginResultModel } from '../models/login-result.model';

/**
 * Coordinates the authentication flow through the repository and establishes
 * the user session consumed by the authentication context and route guards.
 *
 * Handles authentication failures by exposing only expected unauthorized
 * messages from the API, keeping unexpected errors and HTTP implementation
 * details outside the presentation layer.
 *
 * @param credentials Validated credentials provided by the login page.
 * @returns The authentication outcome and, in case of failure, a message
 * suitable for presentation to the user.
 */
export async function login(
  credentials: LoginRequestDto,
): Promise<LoginResultModel> {
  try {
    const { accessToken, name } = await authRepository.login(credentials);

    authSession.setSession(accessToken, name);

    return {
      success: true,
    };
  } catch (error) {
    const apiError = getApiError(error);

    if (apiError?.statusCode === 401) {
      return {
        success: false,
        message: apiError.message,
      };
    }

    return {
      success: false,
      message: 'Não foi possível entrar. Tente novamente.',
    };
  }
}