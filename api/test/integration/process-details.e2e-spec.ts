import { randomInt } from 'node:crypto';
import { Prisma } from '@prisma/client';
import request from 'supertest';

import {
  closeIntegrationApp,
  createIntegrationApp,
  IntegrationApp,
} from './helpers/integration-app.helper';
import {
  createQueryCredentials,
  createTestCommunications,
  createTestCourts,
  QueryCredentials,
  uniqueCourtAcronyms,
} from './helpers/query-fixture.helper';

/** Verifies process headers, movements, pagination, and final judgment through HTTP. */
describe('GET /processos/:numero', () => {
  /** Application context used to create and query process fixtures. */
  let context: IntegrationApp | undefined;

  /** Access tokens issued for the suite's dedicated user. */
  let credentials: QueryCredentials;

  /** Stored number of the process with more than one page of movements. */
  let processNumber: string;

  /** Display number returned in the primary process header. */
  let maskedNumber: string;

  /** Stored number of the process with null metadata in its newest movement. */
  let noJudgmentNumber: string;

  /** Display number of the process with no matching judgment phrase. */
  let noJudgmentMasked: string;

  /** Stored number of the process with the phrase in a negative sentence. */
  let negativeJudgmentNumber: string;

  /** Stored number of the process with a lowercase final judgment phrase. */
  let lowercaseJudgmentNumber: string;

  /** Structurally valid process number without any communication fixtures. */
  let missingProcessNumber: string;

  /** Court whose communication wins the newest publication date tie. */
  let latestCourtAcronym: string;

  /** Court used by earlier communications and the second process. */
  let otherCourtAcronym: string;

  /** Long published text used to verify that movements preserve their contents. */
  const fullContent = 'Íntegra da decisão. '.repeat(55) + 'Fim da publicação.';

  /** Old publication containing a final judgment phrase outside the default page. */
  const finalJudgment = 'O processo TRANSITOU EM JULGADO após o prazo.';

  /** Creates communication histories with differing headers and judgment text. */
  beforeAll(async () => {
    context = await createIntegrationApp();
    credentials = await createQueryCredentials(context, 'process-details');
    [latestCourtAcronym, otherCourtAcronym] = uniqueCourtAcronyms();

    await createTestCourts(context, [
      {
        acronym: latestCourtAcronym,
        name: 'Tribunal da publicação mais recente',
      },
      {
        acronym: otherCourtAcronym,
        name: 'Tribunal das publicações anteriores',
      },
    ]);

    const prefix = randomInt(1_000_000, 10_000_000);
    processNumber = `${prefix}0020268260001`;
    maskedNumber = `${prefix}-00.2026.8.26.0001`;
    noJudgmentNumber = `${prefix}0020268260002`;
    noJudgmentMasked = `${prefix}-00.2026.8.26.0002`;
    negativeJudgmentNumber = `${prefix}0020268260003`;
    lowercaseJudgmentNumber = `${prefix}0020268260004`;
    missingProcessNumber = `${prefix}0020268260005`;

    const id = randomInt(-2_000_000_000, -1_000_000_000);
    const base = {
      processNumber,
      courtAcronym: otherCourtAcronym,
      className: 'Classe anterior',
    };

    await createTestCommunications(context, [
      {
        ...base,
        id: id + 50,
        availableAt: new Date('2026-11-01'),
        content: finalJudgment,
        recipients: [{ name: 'Ana' }],
      },
      ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((day) => ({
        ...base,
        id: id + day,
        availableAt: new Date(Date.UTC(2026, 10, day)),
        content: `Movement ${day}`,
      })),
      {
        ...base,
        id: id + 11,
        availableAt: new Date('2026-11-25'),
        content: null,
        recipients: Prisma.DbNull,
      },
      {
        ...base,
        id: id + 12,
        availableAt: new Date('2026-11-25'),
        content: fullContent,
        className: 'Procedimento Comum Cível',
        courtAcronym: latestCourtAcronym,
        recipients: [{ name: 'João' }, { name: 'Maria' }],
      },
      {
        ...base,
        id: id + 13,
        processNumber: noJudgmentNumber,
        availableAt: new Date('2026-11-24'),
        content: 'Other process',
        recipients: [{ name: 'Pedro' }],
      },
      {
        ...base,
        id: id + 14,
        processNumber: noJudgmentNumber,
        availableAt: new Date('2026-11-26'),
        className: null,
        content: null,
        recipients: [],
      },
      {
        ...base,
        id: id + 15,
        processNumber: negativeJudgmentNumber,
        availableAt: new Date('2026-11-25'),
        content: 'O processo não transitou em julgado.',
      },
      {
        ...base,
        id: id + 16,
        processNumber: lowercaseJudgmentNumber,
        availableAt: new Date('2026-11-25'),
        content: 'O processo transitou em julgado.',
      },
    ]);
  });

  /** Removes registered fixtures and releases the integration application. */
  afterAll(async () => {
    if (context) {
      await closeIntegrationApp(context);
    }
  });

  /**
   * Prepares an authenticated request for a process and its movements.
   *
   * @param query Page parameters sent with the request.
   * @param number CNJ sent as a single encoded route segment.
   * @returns Supertest request awaiting its expected status and response.
   */
  function sendQuery(
    query: Record<string, string | number> = {},
    number: string = processNumber,
  ): request.Test {
    return request(context!.app.getHttpServer())
      .get(`/processos/${encodeURIComponent(number)}`)
      .set('Authorization', `Bearer ${credentials.accessToken}`)
      .query(query);
  }

  /**
   * Describes the expected header for the process with twelve movements.
   *
   * @returns Public fields sourced from the most recent communication and process totals.
   */
  function expectedHeader() {
    return {
      processNumber: maskedNumber,
      className: 'Procedimento Comum Cível',
      courtAcronym: latestCourtAcronym,
      recipients: ['João', 'Maria'],
      totalCommunications: 12,
      hasFinalJudgment: true,
    };
  }

  it.each(['masked', 'unmasked'])(
    'returns the latest header and default page for a %s CNJ',
    async (format) => {
      const response = await sendQuery(
        {},
        format === 'masked' ? maskedNumber : processNumber,
      ).expect(200);

      expect(response.body).toEqual({
        header: expectedHeader(),
        communications: {
          items: [
            {
              availableAt: '2026-11-25',
              recipients: ['João', 'Maria'],
              content: fullContent,
            },
            { availableAt: '2026-11-25', recipients: [], content: null },
            ...[10, 9, 8, 7, 6, 5, 4, 3].map((day) => ({
              availableAt: `2026-11-${String(day).padStart(2, '0')}`,
              recipients: [],
              content: `Movement ${day}`,
            })),
          ],
          page: 1,
          pageSize: 10,
          totalItems: 12,
          totalPages: 2,
        },
      });
    },
  );

  it('preserves null metadata and excludes final judgment mentions in other processes', async () => {
    const response = await sendQuery({}, noJudgmentNumber).expect(200);

    expect(response.body).toEqual({
      header: {
        processNumber: noJudgmentMasked,
        className: null,
        courtAcronym: otherCourtAcronym,
        recipients: [],
        totalCommunications: 2,
        hasFinalJudgment: false,
      },
      communications: {
        items: [
          { availableAt: '2026-11-26', recipients: [], content: null },
          {
            availableAt: '2026-11-24',
            recipients: ['Pedro'],
            content: 'Other process',
          },
        ],
        page: 1,
        pageSize: 10,
        totalItems: 2,
        totalPages: 1,
      },
    });
  });

  it.each(['affirmative', 'negative'])(
    'finds the judgment substring in a %s sentence',
    async (scenario) => {
      const number =
        scenario === 'negative'
          ? negativeJudgmentNumber
          : lowercaseJudgmentNumber;
      const response = await sendQuery({}, number).expect(200);

      expect(response.body.header.hasFinalJudgment).toBe(true);
      expect(response.body.header.totalCommunications).toBe(1);
    },
  );

  it('paginates distinct movements while preserving the latest header and total', async () => {
    const first = await sendQuery({ page: 1, pageSize: 7 }).expect(200);
    const second = await sendQuery({ page: 2, pageSize: 7 }).expect(200);
    const all = await sendQuery({ pageSize: 50 }).expect(200);

    expect(first.body).toEqual({
      header: expectedHeader(),
      communications: {
        items: expect.any(Array),
        page: 1,
        pageSize: 7,
        totalItems: 12,
        totalPages: 2,
      },
    });
    expect(second.body).toEqual({
      header: expectedHeader(),
      communications: {
        items: expect.any(Array),
        page: 2,
        pageSize: 7,
        totalItems: 12,
        totalPages: 2,
      },
    });
    expect(first.body.communications.items).toHaveLength(7);
    expect(second.body.communications.items).toHaveLength(5);
    expect(all.body).toEqual({
      header: expectedHeader(),
      communications: {
        items: [
          ...first.body.communications.items,
          ...second.body.communications.items,
        ],
        page: 1,
        pageSize: 50,
        totalItems: 12,
        totalPages: 1,
      },
    });
    expect(
      all.body.communications.items.map(
        ({ content }: { content: string | null }) => content,
      ),
    ).toEqual([
      fullContent,
      null,
      'Movement 10',
      'Movement 9',
      'Movement 8',
      'Movement 7',
      'Movement 6',
      'Movement 5',
      'Movement 4',
      'Movement 3',
      'Movement 2',
      finalJudgment,
    ]);
  });

  it('accepts leading zeroes and a page size of one', async () => {
    const response = await sendQuery({ page: '01', pageSize: '01' }).expect(
      200,
    );

    expect(response.body).toEqual({
      header: expectedHeader(),
      communications: {
        items: [
          {
            availableAt: '2026-11-25',
            recipients: ['João', 'Maria'],
            content: fullContent,
          },
        ],
        page: 1,
        pageSize: 1,
        totalItems: 12,
        totalPages: 12,
      },
    });
  });

  it.each([20, 1000, 1001])(
    'preserves the header for empty page %i within the offset limit',
    async (page) => {
      const response = await sendQuery({ page, pageSize: 1 }).expect(200);

      expect(response.body).toEqual({
        header: expectedHeader(),
        communications: {
          items: [],
          page,
          pageSize: 1,
          totalItems: 12,
          totalPages: 12,
        },
      });
    },
  );

  it.each([
    { page: 1002, pageSize: 1 },
    { page: Number.MAX_SAFE_INTEGER, pageSize: 10 },
  ])(
    'rejects a request beyond the offset limit with pagination %j',
    async (query) => {
      const response = await sendQuery(query).expect(400);

      expect(response.body).toEqual({
        statusCode: 400,
        message: 'Dados inválidos.',
        detail: 'O limite de paginação foi excedido.',
      });
    },
  );

  it('returns the not found contract for a valid mask structure without a process', async () => {
    const response = await sendQuery({}, missingProcessNumber).expect(404);

    expect(response.body).toEqual({
      statusCode: 404,
      message: 'Processo não encontrado.',
      detail: 'Não há comunicações cadastradas para o número informado.',
    });
  });

  it.each([
    '0001234562026826000',
    '000123456202682600012',
    'x0012345620268260001',
    '0001234.56-2026.8.26.0001',
    ' 00012345620268260001',
  ])('rejects an invalid process route parameter %j', async (number) => {
    const response = await sendQuery({}, number).expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });
    expect(response.body.detail).toEqual(
      expect.arrayContaining([expect.stringMatching(/^numero /)]),
    );
  });

  it.each([
    ['page', '0'],
    ['page', '-1'],
    ['page', '1.5'],
    ['page', 'abc'],
    ['page', ''],
    ['page', '1e1'],
    ['page', '1.0'],
    ['page', '9007199254740992'],
    ['pageSize', '0'],
    ['pageSize', '-1'],
    ['pageSize', '1.5'],
    ['pageSize', 'abc'],
    ['pageSize', ''],
    ['pageSize', '1e1'],
    ['pageSize', '1.0'],
    ['pageSize', '51'],
  ])('rejects %s=%j as invalid pagination', async (parameter, value) => {
    const response = await sendQuery({ [parameter]: value }).expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });
    expect(response.body.detail).toEqual(
      expect.arrayContaining([
        expect.stringMatching(new RegExp(`^${parameter} `)),
      ]),
    );
  });

  it.each([
    ['tribunal', 'TJSP'],
    ['unknown', 'value'],
  ])('rejects the unknown query parameter %s', async (parameter, value) => {
    const response = await sendQuery({ [parameter]: value }).expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });
    expect(response.body.detail).toEqual(
      expect.arrayContaining([`property ${parameter} should not exist`]),
    );
  });

  it.each(['missing', 'invalid', 'expired'])(
    'rejects a %s access token',
    async (scenario) => {
      const response = request(context!.app.getHttpServer()).get(
        `/processos/${processNumber}`,
      );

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
