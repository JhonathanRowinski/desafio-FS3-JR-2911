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

/** Verifies communication search, filtering, and serialization through HTTP. */
describe('GET /comunicacoes', () => {
  /** Application context used to create and retrieve communication fixtures. */
  let context: IntegrationApp | undefined;

  /** Access tokens issued for the suite's dedicated user. */
  let credentials: QueryCredentials;

  /** Alphabetic court acronym used for the main search fixtures. */
  let courtAcronym: string;

  /** Alphanumeric court acronym used to distinguish court filters. */
  let otherCourtAcronym: string;

  /** Stored number of the primary process used by the search filters. */
  let processNumber: string;

  /** Display number returned for the primary process. */
  let maskedNumber: string;

  /** Display value of the other process number. */
  let otherMaskedNumber: string;

  /** Structurally valid CNJ without associated communication fixtures. */
  let missingProcessNumber: string;

  /** The full published text used to detect truncation in search results. */
  const fullContent =
    'Íntegra da comunicação. '.repeat(45) + 'Último parágrafo.';

  /** Number of communications matching the unfiltered request. */
  let totalItems: number;

  /** Number of communications on or after the lower date boundary. */
  let totalFromStart: number;

  /** Number of communications on or before the upper date boundary. */
  let totalUntilEnd: number;

  /** Creates two courts and communication fixtures that isolate each query criterion. */
  beforeAll(async () => {
    context = await createIntegrationApp();
    credentials = await createQueryCredentials(context, 'communication-list');
    [courtAcronym, otherCourtAcronym] = uniqueCourtAcronyms();

    await createTestCourts(context, [
      { acronym: courtAcronym, name: 'Tribunal principal' },
      { acronym: otherCourtAcronym, name: 'Outro tribunal' },
    ]);

    const prefix = randomInt(1_000_000, 10_000_000);
    processNumber = `${prefix}0020268260001`;
    maskedNumber = `${prefix}-00.2026.8.26.0001`;
    otherMaskedNumber = `${prefix}-00.2026.8.26.0002`;
    missingProcessNumber = `${prefix}0020268260003`;

    const [existingTotal, existingFromStart, existingUntilEnd] =
      await Promise.all([
        context.prisma.communication.count(),
        context.prisma.communication.count({
          where: { availableAt: { gte: new Date('2026-11-24') } },
        }),
        context.prisma.communication.count({
          where: { availableAt: { lt: new Date('2026-11-27') } },
        }),
      ]);

    const id = randomInt(-2_000_000_000, -1_000_000_000);
    const base = {
      processNumber,
      courtAcronym,
      type: 'Intimação',
      recipients: [],
    };
    const otherProcessNumber = `${prefix}0020268260002`;
    const communications: Prisma.CommunicationCreateManyInput[] = [
      {
        ...base,
        id,
        availableAt: new Date('2026-11-23'),
        content: 'Before range',
      },
      {
        ...base,
        id: id + 1,
        availableAt: new Date('2026-11-24'),
        content: 'Start day',
      },
      {
        ...base,
        id: id + 2,
        availableAt: new Date('2026-11-25'),
        content: 'Lower ID',
      },
      {
        ...base,
        id: id + 3,
        availableAt: new Date('2026-11-25'),
        content: fullContent,
        recipients: [
          { name: 'Maria', pole: 'A' },
          { name: 'João', pole: 'P' },
        ],
      },
      {
        ...base,
        id: id + 4,
        availableAt: new Date('2026-11-26'),
        content: null,
        recipients: Prisma.DbNull,
        type: null,
      },
      {
        ...base,
        id: id + 5,
        availableAt: new Date('2026-11-27'),
        content: 'After range',
      },
      {
        ...base,
        id: id + 6,
        availableAt: new Date('2026-11-25'),
        content: 'Other court',
        courtAcronym: otherCourtAcronym,
      },
      ...[1, 2, 3, 4, 5].map((index) => ({
        ...base,
        id: id + 6 + index,
        availableAt: new Date('2026-11-20'),
        content: `Earlier ${index}`,
      })),
      {
        ...base,
        id: id + 12,
        availableAt: new Date('2026-11-25'),
        content: 'Other process',
        processNumber: otherProcessNumber,
      },
      {
        ...base,
        id: id + 13,
        availableAt: new Date('2026-11-20'),
        content: 'Other process and court',
        processNumber: otherProcessNumber,
        courtAcronym: otherCourtAcronym,
      },
    ];

    await createTestCommunications(context, communications);

    totalItems = existingTotal + 14;
    totalFromStart = existingFromStart + 7;
    totalUntilEnd = existingUntilEnd + 13;
  });

  /** Removes registered fixtures and releases the integration application. */
  afterAll(async () => {
    if (context) {
      await closeIntegrationApp(context);
    }
  });

  /**
   * Prepares an authenticated request to the communication search route.
   *
   * @param query Filters and page parameters sent in the query string.
   * @returns Supertest request awaiting its expected status and response.
   */
  function sendQuery(
    query: Record<string, string | number> = {},
  ): request.Test {
    return request(context!.app.getHttpServer())
      .get('/comunicacoes')
      .set('Authorization', `Bearer ${credentials.accessToken}`)
      .query(query);
  }

  it('lists communications without filters using the default pagination', async () => {
    const response = await sendQuery().expect(200);

    expect(response.body).toEqual({
      items: expect.any(Array),
      page: 1,
      pageSize: 10,
      totalItems,
      totalPages: Math.ceil(totalItems / 10),
    });
    expect(response.body.items).toHaveLength(10);
  });

  it.each(['masked', 'unmasked'])(
    'filters and sorts communications for a %s process number',
    async (format) => {
      const response = await sendQuery({
        numeroProcesso: format === 'masked' ? maskedNumber : processNumber,
        pageSize: 50,
      }).expect(200);

      expect(response.body).toEqual({
        items: expect.any(Array),
        page: 1,
        pageSize: 50,
        totalItems: 12,
        totalPages: 1,
      });
      expect(
        response.body.items.map(
          ({ processNumber }: { processNumber: string }) => processNumber,
        ),
      ).toEqual(Array(12).fill(maskedNumber));
      expect(
        response.body.items.map(
          ({ content }: { content: string | null }) => content,
        ),
      ).toEqual([
        'After range',
        null,
        'Other court',
        fullContent,
        'Lower ID',
        'Start day',
        'Before range',
        'Earlier 5',
        'Earlier 4',
        'Earlier 3',
        'Earlier 2',
        'Earlier 1',
      ]);
    },
  );

  it.each(['uppercase', 'lowercase', 'alphanumeric'])(
    'filters by a %s court acronym',
    async (format) => {
      const acronym =
        format === 'alphanumeric' ? otherCourtAcronym : courtAcronym;
      const response = await sendQuery({
        tribunal: format === 'lowercase' ? acronym.toLowerCase() : acronym,
        pageSize: 50,
      }).expect(200);
      const expected = format === 'alphanumeric' ? 2 : 12;

      expect(response.body.totalItems).toBe(expected);
      expect(
        response.body.items.map(
          ({ courtAcronym }: { courtAcronym: string }) => courtAcronym,
        ),
      ).toEqual(Array(expected).fill(acronym));
      expect(response.body.items).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ processNumber: otherMaskedNumber }),
        ]),
      );
    },
  );

  it.each(['court', 'process'])(
    'returns zero results for an unknown %s with valid format',
    async (filter) => {
      const query: Record<string, string> =
        filter === 'court'
          ? { tribunal: `Z${courtAcronym}` }
          : { numeroProcesso: missingProcessNumber };

      const response = await sendQuery(query).expect(200);

      expect(response.body).toEqual({
        items: [],
        page: 1,
        pageSize: 10,
        totalItems: 0,
        totalPages: 0,
      });
    },
  );

  it('applies a start date or end date independently of the other filters', async () => {
    const from = await sendQuery({ dataInicio: '2026-11-24' }).expect(200);
    const until = await sendQuery({ dataFim: '2026-11-26' }).expect(200);

    expect(from.body.totalItems).toBe(totalFromStart);
    expect(until.body.totalItems).toBe(totalUntilEnd);
    expect(from.body.items.length).toBeGreaterThan(0);
    expect(until.body.items.length).toBeGreaterThan(0);
    for (const { availableAt } of from.body.items as {
      availableAt: string;
    }[]) {
      expect(availableAt >= '2026-11-24').toBe(true);
    }
    for (const { availableAt } of until.body.items as {
      availableAt: string;
    }[]) {
      expect(availableAt <= '2026-11-26').toBe(true);
    }
  });

  it('combines all filters and includes both boundaries of a date range', async () => {
    const response = await sendQuery({
      numeroProcesso: maskedNumber,
      tribunal: courtAcronym.toLowerCase(),
      dataInicio: '2026-11-24',
      dataFim: '2026-11-26',
      pageSize: 4,
    }).expect(200);

    expect(response.body).toEqual({
      items: [
        {
          availableAt: '2026-11-26',
          recipients: [],
          content: null,
          processNumber: maskedNumber,
          courtAcronym,
          type: null,
          className: null,
        },
        {
          availableAt: '2026-11-25',
          recipients: ['Maria', 'João'],
          content: fullContent,
          processNumber: maskedNumber,
          courtAcronym,
          type: 'Intimação',
          className: null,
        },
        {
          availableAt: '2026-11-25',
          recipients: [],
          content: 'Lower ID',
          processNumber: maskedNumber,
          courtAcronym,
          type: 'Intimação',
          className: null,
        },
        {
          availableAt: '2026-11-24',
          recipients: [],
          content: 'Start day',
          processNumber: maskedNumber,
          courtAcronym,
          type: 'Intimação',
          className: null,
        },
      ],
      page: 1,
      pageSize: 4,
      totalItems: 4,
      totalPages: 1,
    });
  });

  it('includes the shared boundary when both date filters specify the same day', async () => {
    const response = await sendQuery({
      numeroProcesso: processNumber,
      dataInicio: '2026-11-25',
      dataFim: '2026-11-25',
    }).expect(200);

    expect(response.body.totalItems).toBe(3);
    expect(
      response.body.items.map(({ content }: { content: string }) => content),
    ).toEqual(['Other court', fullContent, 'Lower ID']);
  });

  it('accepts a valid leap day in both date filters', async () => {
    const response = await sendQuery({
      numeroProcesso: processNumber,
      dataInicio: '2024-02-29',
      dataFim: '2024-02-29',
    }).expect(200);

    expect(response.body).toEqual({
      items: [],
      page: 1,
      pageSize: 10,
      totalItems: 0,
      totalPages: 0,
    });
  });

  it('returns consecutive pages without repeating records', async () => {
    const first = await sendQuery({
      numeroProcesso: processNumber,
      page: 1,
      pageSize: 7,
    }).expect(200);
    const second = await sendQuery({
      numeroProcesso: processNumber,
      page: 2,
      pageSize: 7,
    }).expect(200);

    expect(first.body).toEqual({
      items: expect.any(Array),
      page: 1,
      pageSize: 7,
      totalItems: 12,
      totalPages: 2,
    });
    expect(second.body).toEqual({
      items: expect.any(Array),
      page: 2,
      pageSize: 7,
      totalItems: 12,
      totalPages: 2,
    });
    expect(first.body.items).toHaveLength(7);
    expect(second.body.items).toHaveLength(5);
    expect(
      [...first.body.items, ...second.body.items].map(
        ({ content }: { content: string | null }) => content,
      ),
    ).toEqual([
      'After range',
      null,
      'Other court',
      fullContent,
      'Lower ID',
      'Start day',
      'Before range',
      'Earlier 5',
      'Earlier 4',
      'Earlier 3',
      'Earlier 2',
      'Earlier 1',
    ]);
  });

  it('accepts leading zeroes and a page size of one', async () => {
    const response = await sendQuery({
      numeroProcesso: processNumber,
      page: '01',
      pageSize: '01',
    }).expect(200);

    expect(response.body).toEqual({
      items: [
        {
          availableAt: '2026-11-27',
          recipients: [],
          content: 'After range',
          processNumber: maskedNumber,
          courtAcronym,
          type: 'Intimação',
          className: null,
        },
      ],
      page: 1,
      pageSize: 1,
      totalItems: 12,
      totalPages: 12,
    });
  });

  it.each([20, 1000, 1001])(
    'preserves metadata for empty page %i within the offset limit',
    async (page) => {
      const response = await sendQuery({
        numeroProcesso: processNumber,
        page,
        pageSize: 1,
      }).expect(200);

      expect(response.body).toEqual({
        items: [],
        page,
        pageSize: 1,
        totalItems: 12,
        totalPages: 12,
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

  it.each([
    '0001234562026826000',
    '000123456202682600012',
    'x0012345620268260001',
    '0001234.56-2026.8.26.0001',
    '',
    ' 00012345620268260001',
  ])('rejects an invalid process filter %j', async (numeroProcesso) => {
    const response = await sendQuery({ numeroProcesso }).expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      message: 'Dados inválidos.',
    });
    expect(response.body.detail).toEqual(
      expect.arrayContaining([expect.stringMatching(/^numeroProcesso /)]),
    );
  });

  it.each(['ABCDEFGHIJK', 'TRF 3', 'TRF@3', ''])(
    'rejects an invalid court acronym %j',
    async (tribunal) => {
      const response = await sendQuery({ tribunal }).expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        message: 'Dados inválidos.',
      });
      expect(response.body.detail).toEqual(
        expect.arrayContaining([expect.stringMatching(/^tribunal /)]),
      );
    },
  );

  it.each(
    ['dataInicio', 'dataFim'].flatMap((parameter) =>
      [
        '2026-02-29',
        '2026-02-30',
        '2026-13-01',
        '25/11/2026',
        '2026-11-25T00:00:00Z',
        '2026-1-5',
        '',
      ].map((value) => [parameter, value]),
    ),
  )('rejects an invalid date in %s=%j', async (parameter, value) => {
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

  it('returns the business error for a reversed date interval', async () => {
    const response = await sendQuery({
      dataInicio: '2026-11-26',
      dataFim: '2026-11-25',
    }).expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      message: 'Dados inválidos.',
      detail: 'A data inicial deve ser anterior ou igual à data final.',
    });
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
    ['unknown', 'value'],
    ['processNumber', '123'],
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
        '/comunicacoes',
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
