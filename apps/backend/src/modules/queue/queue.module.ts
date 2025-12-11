import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
// import { QueueService } from './queue.service';

export const QUEUE_NAMES = {
  // Original queues
  IMAGE_PROCESSING: 'image-processing',
  LISTING_GENERATION: 'listing-generation',
  
  // New pipeline queues
  IMAGE_ANALYSIS: 'image-analysis',
  CATEGORY_ROUTING: 'category-routing',
  LISTING_PUBLISH: 'listing-publish',
  LISTING_REVISION: 'listing-revision',
  MONITORING: 'monitoring',
  OPTIMIZATION_ANALYSIS: 'optimization-analysis',
  LEARNING: 'learning',
  
  // Dead Letter Queues
  IMAGE_ANALYSIS_DLQ: 'image-analysis-dlq',
  CATEGORY_ROUTING_DLQ: 'category-routing-dlq',
  LISTING_GENERATION_DLQ: 'listing-generation-dlq',
  LISTING_PUBLISH_DLQ: 'listing-publish-dlq',
  OPTIMIZATION_DLQ: 'optimization-dlq',
};

// Default job options with retry policy
export const DEFAULT_JOB_OPTIONS = {
  attempts: 3,
  backoff: {
    type: 'exponential' as const,
    delay: 5000,
  },
  removeOnComplete: {
    age: 24 * 3600, // Keep completed jobs for 24 hours
    count: 1000,    // Keep last 1000 completed jobs
  },
  removeOnFail: {
    age: 7 * 24 * 3600, // Keep failed jobs for 7 days
  },
};

@Module({
  imports: [
    BullModule.registerQueue(
      // Original queues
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
      
      // Dead Letter Queues
      { name: QUEUE_NAMES.IMAGE_ANALYSIS_DLQ },
      { name: QUEUE_NAMES.CATEGORY_ROUTING_DLQ },
      { name: QUEUE_NAMES.LISTING_GENERATION_DLQ },
      { name: QUEUE_NAMES.LISTING_PUBLISH_DLQ },
      { name: QUEUE_NAMES.OPTIMIZATION_DLQ },
    ),
  ],
  providers: [],
  exports: [],
})
export class QueueModule {}
