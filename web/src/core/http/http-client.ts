import axios from 'axios'
import { envConfig } from '../config/env.config'

export const httpClient = axios.create({
  baseURL: envConfig.apiUrl,
  timeout: 15_000,
})
