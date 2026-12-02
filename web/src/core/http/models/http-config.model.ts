import 'axios';

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Marks endpoints that must be called without an Authorization header. */
    skipAuth?: boolean;
  }
}
