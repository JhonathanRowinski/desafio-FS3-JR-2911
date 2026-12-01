import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

interface CourtInput {
  sigla: string;
  nome: string | null;
}

const courtsFile = resolve(__dirname, '../../../dados/tribunais.json');

export async function seedCourts(prisma: PrismaClient): Promise<number> {
  const courts = JSON.parse(await readFile(courtsFile, 'utf8')) as CourtInput[];

  for (const court of courts) {
    await prisma.court.upsert({
      where: { acronym: court.sigla },
      create: { acronym: court.sigla, name: court.nome ?? null },
      update: {},
    });
  }

  return courts.length;
}
