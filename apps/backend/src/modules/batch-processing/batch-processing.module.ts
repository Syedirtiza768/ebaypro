import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchProcessingController } from './batch-processing.controller';
import { BatchProcessingService } from './batch-processing.service';
import { Batch } from './batch.entity';
import { Image } from '../images/image.entity';
import { QueueClientModule } from '../queue/queue-client.module';

@Module({
  imports: [TypeOrmModule.forFeature([Batch, Image]), QueueClientModule],
  controllers: [BatchProcessingController],
  providers: [BatchProcessingService],
  exports: [BatchProcessingService],
})
export class BatchProcessingModule {}
