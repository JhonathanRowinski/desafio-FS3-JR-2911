import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Prisma, PrismaClient } from '@prisma/client';

interface RecipientInput {
  nome: string;
  polo: string;
}

interface LawyerRecipientInput {
  advogado: {
    nome: string;
    numero_oab: string;
    uf_oab: string;
  };
}

interface CommunicationInput {
  id: number;
  data_disponibilizacao: string;
  siglaTribunal: string;
  tipoComunicacao: string | null;
  nomeOrgao: string | null;
  texto: string | null;
  numero_processo: string;
  nomeClasse: string | null;
  meio: string | null;
  meiocompleto: string | null;
  destinatarios: RecipientInput[] | null;
  destinatarioadvogados: LawyerRecipientInput[] | null;
}

interface CommunicationsFile {
  items: CommunicationInput[];
}

const communicationsFile = resolve(__dirname, '../../../dados/comunicacoes.json');

export async function seedCommunications(prisma: PrismaClient): Promise<number> {
  const source = JSON.parse(await readFile(communicationsFile, 'utf8')) as CommunicationsFile;

  for (const communication of source.items) {
    const recipients = communication.destinatarios == null
      ? Prisma.DbNull
      : communication.destinatarios.map(({ nome, polo }) => ({ name: nome, pole: polo }));
      
    const recipientLawyers = communication.destinatarioadvogados == null
      ? Prisma.DbNull
      : communication.destinatarioadvogados.map(({ advogado }) => ({
          name: advogado.nome,
          oabNumber: advogado.numero_oab,
          oabState: advogado.uf_oab,
        }));

    await prisma.communication.upsert({
      where: { id: communication.id },
      create: {
        id: communication.id,
        availableAt: new Date(`${communication.data_disponibilizacao}T00:00:00.000Z`),
        courtAcronym: communication.siglaTribunal,
        type: communication.tipoComunicacao ?? null,
        courtUnitName: communication.nomeOrgao ?? null,
        content: communication.texto ?? null,
        processNumber: communication.numero_processo,
        className: communication.nomeClasse ?? null,
        channelCode: communication.meio ?? null,
        channelName: communication.meiocompleto ?? null,
        recipients,
        recipientLawyers,
      },
      update: {},
    });
  }

  return source.items.length;
}
