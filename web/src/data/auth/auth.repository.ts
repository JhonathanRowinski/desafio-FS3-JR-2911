import { httpClient } from '../../core/http/http-client';
import type { LoginRequestDto } from './dto/login-request.dto';
import type { LoginResponseDto } from './dto/login-response.dto';
import type { RegisterRequestDto } from './dto/register-request.dto';

/** Provides public API calls for login and account registration. */
export const authRepository = {
  /**
   * Authenticates an account and returns the data required to establish a session.
   * @param data Credentials sent to the login endpoint.
   */
  async login(data: LoginRequestDto): Promise<LoginResponseDto> {
    const response = await httpClient.post<LoginResponseDto>('/auth/login', data, {
      skipAuth: true,
    });

    return response.data;
  },

  /**
   * Creates an account through the public registration endpoint.
   * @param data Account details sent to the registration endpoint.
   */
  async register(data: RegisterRequestDto): Promise<void> {
    await httpClient.post<void>('/auth/cadastro', data, { skipAuth: true });
  },
};
