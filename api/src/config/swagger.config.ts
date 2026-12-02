import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { ErrorResponseDto } from '../common/dto/error-response.dto';

/**
 * Configures the application's OpenAPI documentation and Swagger UI.
 *
 * @param app Nest application receiving the Swagger configuration.
 */
export function configureSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('JusCash API')
    .setDescription(
      'API for user authentication and access to court communications.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token',
    )
    .addGlobalResponse({
      status: 500,
      description: 'Unexpected internal server error.',
      type: ErrorResponseDto,
    })
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup('api', app, document, {
    jsonDocumentUrl: 'api-json',
    swaggerOptions: {
      persistAuthorization: false,
    },
  });
}
