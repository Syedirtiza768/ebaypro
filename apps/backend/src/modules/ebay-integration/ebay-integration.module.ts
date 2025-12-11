import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EbayApiService } from './ebay-api.service';
import { EbayIntegrationService } from './ebay-integration.service';
import { EbayMetadataService } from './ebay-metadata.service';

@Module({
  imports: [ConfigModule],
  providers: [EbayApiService, EbayIntegrationService, EbayMetadataService],
  exports: [EbayApiService, EbayIntegrationService, EbayMetadataService],
})
export class EbayIntegrationModule {}
