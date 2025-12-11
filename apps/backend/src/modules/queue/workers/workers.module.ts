import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';

// Workers
import { ImageProcessorWorker } from './image-processor.worker';
import { ListingGeneratorWorker } from './listing-generator.worker';
import { MonitoringWorker } from './monitoring.worker';
import { OptimizationWorker } from './optimization.worker';
import { ListingPublishWorker } from './listing-publish.worker';
import { ListingRevisionWorker } from './listing-revision.worker';
import { LearningWorker } from './learning.worker';

// Entities
import { Image } from '../../images/image.entity';
import { Batch } from '../../batch-processing/batch.entity';
import { Listing } from '../../listings/listing.entity';
import { ListingVariation } from '../../listings/listing-variation.entity';
import { ListingSpecific } from '../../listings/listing-specific.entity';
import { ListingFitment } from '../../listings/listing-fitment.entity';
import { ListingMeasurements } from '../../listings/listing-measurements.entity';
import { ListingVersion } from '../../listings/listing-version.entity';
import { PerformanceMetricSnapshot } from '../../listings/performance-metric-snapshot.entity';
import { OptimizationAction } from '../../listings/optimization-action.entity';
import { Store } from '../../stores/store.entity';
import { Job } from '../../jobs/job.entity';

// Modules
import { AIProcessingModule } from '../../ai-processing/ai-processing.module';
import { DatabaseModule } from '../../database/database.module';
import { EbayIntegrationModule } from '../../ebay-integration/ebay-integration.module';
import { MonitoringModule } from '../../monitoring/monitoring.module';
import { OptimizationModule } from '../../optimization/optimization.module';
import { PublishingModule } from '../../publishing/publishing.module';
import { JobsModule } from '../../jobs/jobs.module';

import { QUEUE_NAMES } from '../queue.module';

@Module({
  imports: [
    DatabaseModule,
    BullModule.registerQueue(
      // Original queues
      { name: QUEUE_NAMES.IMAGE_PROCESSING },
      { name: QUEUE_NAMES.LISTING_GENERATION },
      // New pipeline queues
      { name: QUEUE_NAMES.MONITORING },
      { name: QUEUE_NAMES.OPTIMIZATION_ANALYSIS },
      { name: QUEUE_NAMES.LISTING_PUBLISH },
      { name: QUEUE_NAMES.LISTING_REVISION },
      { name: QUEUE_NAMES.LEARNING },
      // DLQs
      { name: QUEUE_NAMES.LISTING_PUBLISH_DLQ },
    ),
    TypeOrmModule.forFeature([
      Image,
      Batch,
      Listing,
      ListingVariation,
      ListingSpecific,
      ListingFitment,
      ListingMeasurements,
      ListingVersion,
      PerformanceMetricSnapshot,
      OptimizationAction,
      Store,
      Job,
    ]),
    AIProcessingModule,
    EbayIntegrationModule,
    MonitoringModule,
    OptimizationModule,
    PublishingModule,
    JobsModule,
  ],
  providers: [
    ImageProcessorWorker,
    ListingGeneratorWorker,
    MonitoringWorker,
    OptimizationWorker,
    ListingPublishWorker,
    ListingRevisionWorker,
    LearningWorker,
  ],
})
export class WorkersModule {}
