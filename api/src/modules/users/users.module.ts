import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infra/database/prisma.module';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { UserRepository } from './repositories/user.repository';

/** Exposes the user repository contract to feature modules. */
@Module({
  imports: [PrismaModule],
  providers: [{ provide: UserRepository, useClass: PrismaUserRepository }],
  exports: [UserRepository],
})
export class UsersModule {}
