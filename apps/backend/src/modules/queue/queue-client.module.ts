import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueService } from './queue.service';
import { QUEUE_NAMES } from './queue.module';

@Module({
  imports: [
    BullModule.registerQueue(
      // Legacy queues
      { name: QUEUE_NAMES.IMAGE_PROCESSING },
      { name: QUEUE_NAMES.LISTING_GENERATION },
      // New pipeline queues
      { name: QUEUE_NAMES.IMAGE_ANALYSIS },
      { name: QUEUE_NAMES.CATEGORY_ROUTING },
      { name: QUEUE_NAMES.LISTING_PUBLISH },
      { name: QUEUE_NAMES.LISTING_REVISION },
      { name: QUEUE_NAMES.MONITORING },
      { name: QUEUE_NAMES.OPTIMIZATION_ANALYSIS },
      { name: QUEUE_NAMES.LEARNING },
    ),
  ],
  providers: [QueueService],
  exports: [QueueService, BullModule],
})
export class QueueClientModule {}
