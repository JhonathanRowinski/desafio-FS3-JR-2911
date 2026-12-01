import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Configures shared request validation for production and integration tests.
 * @param app Nest application that receives the global validation pipe.
 */
export function configureValidation(app: INestApplication): void {
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    transformOptions: { enableImplicitConversion: false },
  }));
}
