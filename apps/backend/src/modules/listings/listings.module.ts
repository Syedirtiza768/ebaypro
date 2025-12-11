import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';
import { Listing } from './listing.entity';
import { ListingVariation } from './listing-variation.entity';
import { ListingSpecific } from './listing-specific.entity';
import { ListingFitment } from './listing-fitment.entity';
import { ListingMeasurements } from './listing-measurements.entity';
import { ListingMedia } from './listing-media.entity';
import { ListingVersion } from './listing-version.entity';
import { Image } from '../images/image.entity';
import { EbayMotorsCsvService } from '../csv-export/ebay-motors-csv.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Listing,
      ListingVariation,
      ListingSpecific,
      ListingFitment,
      ListingMeasurements,
      ListingMedia,
      ListingVersion,
      Image,
    ]),
  ],
  controllers: [ListingsController],
  providers: [ListingsService, EbayMotorsCsvService],
  exports: [ListingsService],
})
export class ListingsModule {}
