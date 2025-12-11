import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Listing } from '../listings/listing.entity';
import { ListingVersion } from '../listings/listing-version.entity';
import { Store } from '../stores/store.entity';
import { Job } from '../jobs/job.entity';
import { PublishingService } from './publishing.service';
import { PublishingController } from './publishing.controller';
import { EbayApiClient } from './ebay-api-client.service';
import { StoresModule } from '../stores/stores.module';
import { QueueClientModule } from '../queue/queue-client.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Listing, ListingVersion, Store, Job]),
    StoresModule,
    QueueClientModule,
  ],
  controllers: [PublishingController],
  providers: [PublishingService, EbayApiClient],
  exports: [PublishingService, EbayApiClient],
})
export class PublishingModule {}
