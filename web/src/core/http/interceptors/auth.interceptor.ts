import { isAxiosError } from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

import { authSession } from '../../auth/auth.session';
import type { AuthSessionModel } from '../../auth/models/auth-session.model';

/**
 * Validates the effective request destination before attaching the access token.
 * Prevents authentication credentials from being exposed to external origins.
 *
 * @throws Error if the request targets an origin outside the configured API.
 */
function validateRequestOrigin(
  client: AxiosInstance,
  config: InternalAxiosRequestConfig,
  apiOrigin: string,
): void {
  const uri = client.getUri({
    url: config.url,
    baseURL: config.baseURL,
    allowAbsoluteUrls: config.allowAbsoluteUrls,
    params: null,
  });

  const destination = new URL(uri, document.baseURI);

  if (
    destination.origin !== apiOrigin ||
    (destination.protocol !== 'http:' && destination.protocol !== 'https:')
  ) {
    throw new Error('Authenticated requests must target the configured API origin.');
  }
}

/**
 * Registers authentication interceptors on the shared HTTP client.
 * Authorizes protected requests and handles sessions rejected by the API,
 * preserving the original exceptions for feature-level error handling.
 *
 * @param client Shared Axios instance used by feature repositories.
 * @param apiUrl Configured API URL used as the authentication boundary.
 */
export function registerAuthInterceptors(
  client: AxiosInstance,
  apiUrl: string,
): void {
  const apiOrigin = new URL(apiUrl).origin;

  /**
   * Associates authenticated requests with their originating sessions,
   * preventing delayed 401 responses from terminating subsequent logins.
   */
  const authorizedSessions = new WeakMap<
    InternalAxiosRequestConfig,
    AuthSessionModel
  >();

  /**
   * Attaches the active session token to protected API requests.
   * Public requests are dispatched without authentication credentials.
   */
  function authorizeRequest(
    config: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    config.headers.delete('Authorization');
    delete config.auth;

    if (config.skipAuth === true) {
      return config;
    }

    const session = authSession.getActiveSession();

    if (!session) {
      throw new Error('An active session is required for this API request.');
    }

    validateRequestOrigin(client, config, apiOrigin);

    config.headers.set('Authorization', `Bearer ${session.accessToken}`);
    authorizedSessions.set(config, session);

    return config;
  }

  /**
   * Handles unauthorized responses from protected API requests.
   * Terminates only the session associated with the rejected request
   * and preserves the original Axios exception for its consumers.
   */
  function handleResponseError(error: unknown): Promise<never> {
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      error.config
    ) {
      const requestSession = authorizedSessions.get(error.config);

      if (requestSession) {
        authSession.clearSession(requestSession);
      }
    }

    return Promise.reject(error);
  }

  client.interceptors.request.use(authorizeRequest);
  client.interceptors.response.use(undefined, handleResponseError);
}
