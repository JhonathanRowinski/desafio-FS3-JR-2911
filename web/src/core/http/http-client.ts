import axios from 'axios';

import { envConfig } from '../config/env.config';
import { registerAuthInterceptors } from './interceptors/auth.interceptor';

/** Shared Axios instance used by feature repositories to communicate with the API. */
export const httpClient = axios.create({
  baseURL: envConfig.apiUrl,
  timeout: 15_000,
});

registerAuthInterceptors(httpClient, envConfig.apiUrl);
