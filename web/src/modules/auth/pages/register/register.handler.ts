import { authService } from '../../../../core/auth/auth.service';
import { getApiError } from '../../../../core/http/api-error';
import type { RegisterRequestDto } from '../../../../data/auth/dto/register-request.dto';

/**
 * Coordinates account creation and subsequent automatic authentication,
 * returning registration conflicts to the form and reporting unexpected
 * failures through the global error toast.
 *
 * @param credentials Validated account details used for registration and authentication.
 * @param showError Callback used to present unexpected failures.
 * @returns A registration conflict message, or no value otherwise.
 */
export async function register(
  credentials: RegisterRequestDto,
  showError: (message: string, detail?: string) => void,
): Promise<string | void> {
  try {
    await authService.register(credentials);
  } catch (error) {
    const apiError = getApiError(error);

    if (apiError?.statusCode === 409) {
      return apiError.message;
    }

    showError('Não foi possível realizar o cadastro.');

    return;
  }

  try {
    await authService.login({
      email: credentials.email,
      password: credentials.password,
    });
  } catch {
    showError(
      'Não foi possível realizar o login automaticamente.',
      'Sua conta foi criada. Realize o login para continuar.',
    );
  }
}
