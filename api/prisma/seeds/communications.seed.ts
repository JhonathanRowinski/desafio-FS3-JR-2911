import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Prisma, PrismaClient } from '@prisma/client';

/** Source shape of one recipient entry. */
interface RecipientInput {
  /** Recipient name from the source file. */
  nome: string;
  /** Recipient's procedural pole from the source file. */
  polo: string;
}

/** Source shape of one lawyer entry. */
interface LawyerRecipientInput {
  /** Nested lawyer details as supplied by the source file. */
  advogado: {
    /** Lawyer's full name. */
    nome: string;
    /** Lawyer's bar registration number. */
    numero_oab: string;
    /** State of the lawyer's bar registration. */
    uf_oab: string;
  };
}

/** Source fields mapped into a communication record. */
interface CommunicationInput {
  /** Original communication identifier. */
  id: number;
  /** Publication date in YYYY-MM-DD format. */
  data_disponibilizacao: string;
  /** Acronym of the source court. */
  siglaTribunal: string;
  /** Optional communication type. */
  tipoComunicacao: string | null;
  /** Optional court unit name. */
  nomeOrgao: string | null;
  /** Optional published content. */
  texto: string | null;
  /** Process number stored as text. */
  numero_processo: string;
  /** Optional process class name. */
  nomeClasse: string | null;
  /** Optional channel code. */
  meio: string | null;
  /** Optional channel display name. */
  meiocompleto: string | null;
  /** Optional recipient entries. */
  destinatarios: RecipientInput[] | null;
  /** Optional lawyer recipient entries. */
  destinatarioadvogados: LawyerRecipientInput[] | null;
}

/** Top-level envelope of the source communications file. */
interface CommunicationsFile {
  /** Communications to import. */
  items: CommunicationInput[];
}

/** Path to the original communications file relative to this seed. */
const communicationsFile = resolve(__dirname, '../../../dados/comunicacoes.json');

/** Imports communications idempotently while preserving existing records.
 * @param prisma Shared Prisma client.
 * @returns Number of source communications processed.
 */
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
