import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CSVExportController } from './csv-export.controller';
import { CSVExportService } from './csv-export.service';
import { EbayMotorsCsvService } from './ebay-motors-csv.service';
import { Listing } from '../listings/listing.entity';
import { ListingSpecific } from '../listings/listing-specific.entity';
import { StorageModule } from '../storage/storage.module';
import { ListingsModule } from '../listings/listings.module';

@Module({
  imports: [TypeOrmModule.forFeature([Listing, ListingSpecific]), StorageModule, ListingsModule],
  controllers: [CSVExportController],
  providers: [CSVExportService, EbayMotorsCsvService],
  exports: [CSVExportService, EbayMotorsCsvService],
})
export class CSVExportModule {}
