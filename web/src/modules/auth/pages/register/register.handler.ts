import { authService } from '../../../../core/auth/auth.service';
import { getApiError } from '../../../../core/http/api-error';
import type { RegisterRequestDto } from '../../../../data/auth/dto/register-request.dto';

/**
 * Coordinates account creation and automatically authenticates the user
 * after successful registration, establishing the session consumed by
 * the authentication context and route guards.
 *
 * Handles registration and authentication failures independently,
 * exposing API messages only for registration conflicts and ensuring
 * that a failed automatic login does not misrepresent a successfully
 * created account.
 *
 * @param credentials Validated account details collected by the registration
 * page and reused during automatic authentication.
 * @returns A user-facing message when registration or authentication fails;
 * otherwise, no value is returned after the session is established.
 */
export async function register(
  credentials: RegisterRequestDto,
): Promise<string | void> {
  try {
    await authService.register(credentials);
  } catch (error) {
    const apiError = getApiError(error);

    if (apiError?.statusCode === 409) {
      return apiError.message;
    }

    return 'Não foi possível criar sua conta. Tente novamente.';
  }

  try {
    await authService.login({
      email: credentials.email,
      password: credentials.password,
    });
  } catch {
    return 'Sua conta foi criada, mas não foi possível entrar automaticamente. Realize o login por favor.';
  }
}
