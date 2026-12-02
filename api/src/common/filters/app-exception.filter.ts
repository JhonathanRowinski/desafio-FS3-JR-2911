import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';

import { ErrorResponseDto } from '../dto/error-response.dto';

/**
 * Converts uncaught exceptions into standardized HTTP error responses.
 */
@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  /** Logger responsible for recording unexpected failures. */
  private readonly logger = new Logger(AppExceptionFilter.name);

  /**
   * Initializes the global exception filter.
   *
   * @param httpAdapterHost Provides access to the application's HTTP adapter.
   */
  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  /**
   * Captures exceptions and sends standardized HTTP error responses.
   *
   * @param exception Exception raised during request processing.
   * @param host Current request execution context.
   */
  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const response = host.switchToHttp().getResponse<unknown>();
    const error = this.createErrorResponse(exception);

    if (httpAdapter.isHeadersSent(response)) {
      httpAdapter.end(response);
      return;
    }

    httpAdapter.reply(response, error, error.statusCode);
  }

  /**
   * Converts an exception into the public error contract.
   *
   * Preserves friendly messages explicitly thrown as HttpException instances
   * and only falls back to a generic message for unexpected failures.
   *
   * @param exception Exception raised by the application.
   * @returns Standardized HTTP error response.
   */
  private createErrorResponse(exception: unknown): ErrorResponseDto {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const response = exception.getResponse();

      if (typeof response === 'string') {
        return {
          statusCode,
          message: response,
        };
      }

      const body = response as Partial<ErrorResponseDto>;

      return {
        statusCode,
        message: body.message ?? exception.message,
        detail: body.detail,
      };
    }

    this.logger.error('Unexpected internal server failure.');

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Ocorreu um erro interno.',
      detail: 'Tente novamente mais tarde.',
    };
  }
}
