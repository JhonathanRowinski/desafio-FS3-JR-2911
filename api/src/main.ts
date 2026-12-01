import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureValidation } from './config/validation.config';

/** Creates and starts the HTTP application and its shutdown hooks. */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureValidation(app);
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
