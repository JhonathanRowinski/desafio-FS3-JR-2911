import request from 'supertest';

import {
  closeIntegrationApp,
  createIntegrationApp,
  IntegrationApp,
} from './helpers/integration-app.helper';
import {
  createQueryCredentials,
  createTestCourts,
  QueryCredentials,
  uniqueCourtAcronyms,
} from './helpers/query-fixture.helper';

/** Verifies court options and authentication through the registered HTTP route. */
describe('GET /tribunais', () => {
  /** Application context shared by the authenticated court requests. */
  let context: IntegrationApp | undefined;

  /** Access tokens issued for the suite's dedicated user. */
  let credentials: QueryCredentials;

  /** Initializes the application and signs in a dedicated user. */
  beforeAll(async () => {
    context = await createIntegrationApp();
    credentials = await createQueryCredentials(context, 'court-list');
  });

  /** Removes registered fixtures and releases the integration application. */
  afterAll(async () => {
    if (context) {
      await closeIntegrationApp(context);
    }
  });

  it('returns the courts in ascending acronym order with exactly the public fields', async () => {
    const existing = await context!.prisma.court.findMany({
      select: { acronym: true, name: true },
      orderBy: { acronym: 'asc' },
    });

    const initial = await request(context!.app.getHttpServer())
      .get('/tribunais')
      .set('Authorization', `Bearer ${credentials.accessToken}`)
      .expect(200);

    // Also checks the empty list when the integration schema starts empty.
    expect(initial.body).toEqual(existing);

    const [firstAcronym, secondAcronym] = uniqueCourtAcronyms();
    const first = { acronym: firstAcronym, name: 'Tribunal de Teste' };
    const second = { acronym: secondAcronym, name: null };

    await createTestCourts(context!, [second, first]);

    const expected = await context!.prisma.court.findMany({
      select: { acronym: true, name: true },
      orderBy: { acronym: 'asc' },
    });

    const response = await request(context!.app.getHttpServer())
      .get('/tribunais')
      .set('Authorization', `Bearer ${credentials.accessToken}`)
      .expect(200);

    expect(response.body).toHaveLength(existing.length + 2);
    expect(response.body).toEqual(expected);
    expect(response.body).toEqual(
      expect.arrayContaining([first, second]),
    );
  });

  it.each(['missing', 'invalid', 'expired'])(
    'rejects a %s access token',
    async (scenario) => {
      const response = request(context!.app.getHttpServer()).get('/tribunais');

      if (scenario !== 'missing') {
        const token =
          scenario === 'expired' ? credentials.expiredToken : 'invalid-token';
        response.set('Authorization', `Bearer ${token}`);
      }

      const result = await response.expect(401);

      expect(result.body).toEqual({ statusCode: 401, message: 'Unauthorized' });
    },
  );
});
