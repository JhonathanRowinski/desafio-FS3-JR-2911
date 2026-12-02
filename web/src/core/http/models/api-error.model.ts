export interface ApiErrorModel {
  statusCode: number
  message: string
  detail?: string | string[]
}
