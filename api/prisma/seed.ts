import { PrismaClient } from '@prisma/client';
import { seedCourts } from './seeds/courts.seed';
import { seedCommunications } from './seeds/communications.seed';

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
    console.log('Seed concluído.');
  } catch (error) {
    console.error('Falha ao executar o seed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

void main();
