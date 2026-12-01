import { PrismaClient } from '@prisma/client';
import { Argon2PasswordHasher } from '../../src/infra/security/argon2-password-hasher';

/** Inserts the development demonstration user without changing existing records.
 * @param prisma Prisma client shared by the seed runner.
 * @returns Whether the demo user is permitted in this environment.
 */
export async function seedDemoUser(prisma: PrismaClient): Promise<boolean> {
  if (process.env.NODE_ENV === 'production') {
    console.log('Skipping the demonstration user in production.');
    return false;
  }

  const passwordHash = await new Argon2PasswordHasher().hash('JusCash@123');

  await prisma.user.upsert({
    where: { email: 'teste@juscash.com' },
    create: { name: 'Usuário Teste', email: 'teste@juscash.com', passwordHash },
    update: {},
  });
  
  return true;
}
