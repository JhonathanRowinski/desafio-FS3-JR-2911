import { PrismaClient } from '@prisma/client';

import { seedCourts } from './seeds/courts.seed';
import { seedCommunications } from './seeds/communications.seed';
import { seedDemoUser } from './seeds/users.seed';

/** Runs all data imports and always closes the database connection. */
async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    console.log('Iniciando seed.');

    console.log('Iniciando importação dos tribunais.');
    const courtsCount = await seedCourts(prisma);
    console.log(`Importação dos tribunais concluída: ${courtsCount} processados.`);

    console.log('Iniciando importação das comunicações.');
    const communicationsCount = await seedCommunications(prisma);
    console.log(`Importação das comunicações concluída: ${communicationsCount} processadas.`);

    if (await seedDemoUser(prisma)) {
      console.log('Usuário de demonstração importado ou já existente.');
    }

    console.log('Seed concluído.');
  } catch (error) {
    console.error(
      'Falha ao executar o seed:',
      error instanceof Error ? error.message : error,
    );

    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();