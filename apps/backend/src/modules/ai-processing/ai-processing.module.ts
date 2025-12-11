import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AIProcessingService } from './ai-processing.service';
import { OpenAIService } from './openai.service';
import { OpenAIListingExtractorService } from './openai-listing-extractor.service';
import { ThriftClothingService } from './thrift-clothing.service';
import { MotorPartsService } from './motor-parts.service';
import { BatchListingsServiceV2 } from './batch-listings-v2.service';
import { MotorsExtractionController } from './motors-extraction.controller';
import { BatchListingsControllerV2 } from './batch-listings-v2.controller';
import { AIProcessingLog } from './ai-processing-log.entity';
import { Listing } from '../listings/listing.entity';
import { ListingSpecific } from '../listings/listing-specific.entity';
import { ListingFitment } from '../listings/listing-fitment.entity';
import { ListingMeasurements } from '../listings/listing-measurements.entity';
import { EbayIntegrationModule } from '../ebay-integration/ebay-integration.module';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([
      AIProcessingLog,
      Listing,
      ListingSpecific,
      ListingFitment,
      ListingMeasurements,
    ]),
    EbayIntegrationModule,
  ],
  controllers: [
    MotorsExtractionController,
    BatchListingsControllerV2,
  ],
  providers: [
    AIProcessingService,
    OpenAIService,
    OpenAIListingExtractorService,
    ThriftClothingService,
    MotorPartsService,
    BatchListingsServiceV2,
  ],
  exports: [
    AIProcessingService,
    OpenAIService,
    OpenAIListingExtractorService,
    ThriftClothingService,
    MotorPartsService,
    BatchListingsServiceV2,
  ],
})
export class AIProcessingModule {}
