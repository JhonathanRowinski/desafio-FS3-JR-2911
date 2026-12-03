import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureSwagger } from './config/swagger.config';
import { configureValidation } from './config/validation.config';

/** Creates the application, configures shared HTTP features, and starts listening.
 * @returns Promise resolved after the application begins listening.
 * @throws Error when application initialization or startup fails.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: process.env.CORS_ORIGIN,
  });

  configureValidation(app);
  configureSwagger(app);
  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();