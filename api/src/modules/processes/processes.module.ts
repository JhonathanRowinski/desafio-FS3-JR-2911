import { Module } from '@nestjs/common';

import { CommunicationsModule } from '../communications/communications.module';
import { ProcessController } from './controllers/process.controller';
import { ProcessService } from './services/process.service';

/** Registers process details using the shared communication repository. */
@Module({
  imports: [CommunicationsModule],
  controllers: [ProcessController],
  providers: [ProcessService],
})
export class ProcessesModule {}
