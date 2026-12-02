import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infra/database/prisma.module';
import { CommunicationController } from './controllers/communication.controller';
import { CommunicationRepository } from './repositories/communication.repository';
import { PrismaCommunicationRepository } from './repositories/prisma-communication.repository';
import { CommunicationService } from './services/communication.service';

/** Registers communication search and exposes the shared query repository. */
@Module({
  imports: [PrismaModule],
  controllers: [CommunicationController],
  providers: [
    CommunicationService,
    {
      provide: CommunicationRepository,
      useClass: PrismaCommunicationRepository,
    },
  ],
  exports: [CommunicationRepository],
})
export class CommunicationsModule {}
