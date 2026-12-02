import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../../src/app.module';
import { configureValidation } from '../../../src/config/validation.config';
import { PrismaService } from '../../../src/infra/database/prisma.service';
import { AuthTestController } from '../controllers/auth-test.controller';

/** Email domain used to generate isolated integration test identities. */
const TEST_EMAIL_DOMAIN = 'example.com';

/**
 * Represents the application context used throughout the integration
 * test lifecycle, providing access to the application, database,
 * and records tracked for cleanup.
 */
export interface IntegrationApp {
  /** NestJS application instance used to execute HTTP requests. */
  app: INestApplication;

  /** Database service used to access and manage integration test records. */
  prisma: PrismaService;

  /** Email addresses identifying user records registered for test cleanup. */
  ownedEmails: Set<string>;

  /** Acronyms of courts created by the integration suite. */
  ownedCourtAcronyms: Set<string>;

  /** IDs of communications created by the integration suite. */
  ownedCommunicationIds: Set<number>;
}

/**
 * Creates and initializes the NestJS application for integration testing.
 *
 * Loads the application module, registers the test-specific authentication
 * controller, and applies the same request validation configuration
 * used by the main application.
 *
 * Closes the application if initialization fails to release its resources.
 *
 * @returns Initialized application context with database access and cleanup tracking.
 * @throws If module compilation or application initialization fails.
 */
export async function createIntegrationApp(): Promise<IntegrationApp> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [AuthTestController],
  }).compile();

  const app = moduleRef.createNestApplication();

  try {
    configureValidation(app);
    await app.init();

    return {
      app,
      prisma: app.get(PrismaService),
      ownedEmails: new Set<string>(),
      ownedCourtAcronyms: new Set<string>(),
      ownedCommunicationIds: new Set<number>(),
    };
  } catch (error) {
    await closeApplication(app, [error]);

    throw error;
  }
}

/**
 * Cleans up records registered by the integration tests and closes
 * the application after test execution.
 *
 * Removes tracked communications before their courts and attempts user
 * cleanup and application shutdown even if communication cleanup fails.
 *
 * @param context Integration test application context.
 * @returns A promise that resolves when cleanup and shutdown are complete.
 * @throws If database cleanup or application shutdown fails.
 */
export async function closeIntegrationApp(
  context: IntegrationApp,
): Promise<void> {
  const errors: unknown[] = [];

  try {
    if (context.ownedCommunicationIds.size > 0) {
      await context.prisma.communication.deleteMany({
        where: { id: { in: [...context.ownedCommunicationIds] } },
      });
    }

    if (context.ownedCourtAcronyms.size > 0) {
      await context.prisma.court.deleteMany({
        where: {
          acronym: { in: [...context.ownedCourtAcronyms] },
          communications: { none: {} },
        },
      });
    }
  } catch (error) {
    errors.push(error);
  }

  try {
    if (context.ownedEmails.size > 0) {
      await context.prisma.user.deleteMany({
        where: {
          email: {
            in: [...context.ownedEmails],
          },
        },
      });
    }
  } catch (error) {
    errors.push(error);
  }

  await closeApplication(context.app, errors);
}

/**
 * Registers a user email address for cleanup after test execution.
 *
 * Allows integration tests to identify their own user records without
 * affecting unrelated records stored in the test database.
 *
 * @param context Integration test application context.
 * @param email Email address identifying the user record to be removed.
 */
export function trackTestEmail(
  context: IntegrationApp,
  email: string,
): void {
  context.ownedEmails.add(email);
}

/**
 * Generates a unique email address for an integration test.
 *
 * Combines a descriptive test identifier with a randomly generated UUID
 * to prevent conflicts between test executions and existing user records.
 *
 * @param label Descriptive identifier of the test scenario.
 * @returns Unique email address for the integration test.
 */
export function uniqueTestEmail(label: string): string {
  return `${label}.${randomUUID()}@${TEST_EMAIL_DOMAIN}`;
}

/**
 * Closes the integration test application and propagates errors
 * captured during initialization, cleanup, or shutdown.
 *
 * Preserves the original error when only one failure occurs and
 * combines multiple failures into an AggregateError to prevent
 * secondary errors from masking earlier failures.
 *
 * @param app Integration test application to be closed.
 * @param errors Previously captured errors, extended with shutdown errors.
 * @returns A promise that resolves when shutdown completes without errors.
 * @throws The original error if a single failure occurs.
 * @throws {AggregateError} If multiple failures occur.
 */
async function closeApplication(
  app: INestApplication,
  errors: unknown[],
): Promise<void> {
  try {
    await app.close();
  } catch (error) {
    errors.push(error);
  }

  if (errors.length === 1) {
    throw errors[0];
  }

  if (errors.length > 1) {
    throw new AggregateError(
      errors,
      'Falha no encerramento da aplicação de testes.',
      { cause: errors[0] },
    );
  }
}
