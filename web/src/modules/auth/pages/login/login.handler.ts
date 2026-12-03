import type { NavigateFunction } from 'react-router';

import { authService } from '../../../../core/auth/auth.service';
import { getApiError } from '../../../../core/http/api-error';
import type { LoginRequestDto } from '../../../../data/auth/dto/login-request.dto';

/**
 * Coordinates authentication and navigation after session establishment,
 * returning unauthorized authentication messages to the form and
 * reporting unexpected failures through the global error toast.
 *
 * @param credentials Validated credentials collected by the login page.
 * @param navigate Navigation function used after successful authentication.
 * @param showError Callback used to present unexpected authentication failures.
 * @returns An unauthorized authentication message, or no value otherwise.
 */
export async function login(
  credentials: LoginRequestDto,
  navigate: NavigateFunction,
  showError: (message: string, detail?: string) => void,
): Promise<string | void> {
  try {
    await authService.login(credentials);

    navigate('/comunicacoes', { replace: true });
  } catch (error) {
    const apiError = getApiError(error);

    if (apiError?.statusCode === 401) {
      const messageDetail = apiError.detail ? ` ${apiError.detail}` : '';

      return apiError.message + messageDetail;
    }

    showError('Não foi possível entrar. Tente novamente.');
  }
}
