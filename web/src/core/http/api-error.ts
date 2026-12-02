import { isAxiosError } from 'axios'
import type { ApiErrorModel } from './models/api-error.model'

export function getApiError(error: unknown): ApiErrorModel | null {
  if (!isAxiosError<unknown>(error)) {
    return null
  }

  const data = error.response?.data

  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return null
  }

  const { statusCode, message, detail } = data as Record<string, unknown>

  if (typeof statusCode !== 'number' || typeof message !== 'string') {
    return null
  }

  if (
    detail !== undefined &&
    typeof detail !== 'string' &&
    !(Array.isArray(detail) && detail.every((item) => typeof item === 'string'))
  ) {
    return null
  }

  return data as ApiErrorModel
}
