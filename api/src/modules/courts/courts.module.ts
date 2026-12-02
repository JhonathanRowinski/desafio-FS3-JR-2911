import { Module } from '@nestjs/common';

import { PrismaModule } from '../../infra/database/prisma.module';
import { CourtController } from './controllers/court.controller';
import { CourtRepository } from './repositories/court.repository';
import { PrismaCourtRepository } from './repositories/prisma-court.repository';
import { CourtService } from './services/court.service';

/** Registers the court lookup endpoint and its persistence provider. */
@Module({
  imports: [PrismaModule],
  controllers: [CourtController],
  providers: [
    CourtService,
    { provide: CourtRepository, useClass: PrismaCourtRepository },
  ],
})
export class CourtsModule {}
