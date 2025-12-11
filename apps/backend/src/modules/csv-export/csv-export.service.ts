import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { stringify } from 'csv-stringify/sync';
import { Listing } from '../listings/listing.entity';
import { ListingSpecific } from '../listings/listing-specific.entity';
import { StorageService } from '../storage/storage.service';
import { ListingsService } from '../listings/listings.service';
import { EbayMotorsCsvService } from './ebay-motors-csv.service';

interface EbayCSVRow {
  Action: string;
  CustomLabel: string;
  Category: string;
  Title: string;
  Subtitle?: string;
  Description: string;
  Condition: string;
  ConditionDescription?: string;
  Format: string;
  Duration: string;
  StartPrice: string;
  BuyItNowPrice?: string;
  Quantity: number;
  SKU?: string;
  PicURL: string;
  ShippingType: string;
  ShippingService1: string;
  ShippingService1Cost?: string;
  DispatchTimeMax: number;
  ReturnsAcceptedOption: string;
  ReturnsWithin?: string;
  ShippingCostPaidBy?: string;
  [key: string]: any; // For item specifics
}

@Injectable()
export class CSVExportService {
  private readonly logger = new Logger(CSVExportService.name);

  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(ListingSpecific)
    private specificsRepository: Repository<ListingSpecific>,
    private storageService: StorageService,
    private listingsService: ListingsService,
    private ebayMotorsCsvService: EbayMotorsCsvService,
  ) {}

  async generateCSVExport(listingIds: string[], userId: string) {
    this.logger.log(`Generating CSV export for ${listingIds.length} listings`);

    const listings = await this.listingsRepository.find({
      where: { id: In(listingIds), userId },
      relations: ['specifics', 'image', 'fitment', 'media'],
    });

    if (listings.length === 0) {
      throw new Error('No listings found');
    }

    // Use EbayMotorsCsvService for Motors listings, fallback to legacy for others
    const isMotorsListing = listings.some(l => l.verticalType === 'MOTOR_PARTS');
    
    let csvContent: string;
    if (isMotorsListing) {
      // Use the comprehensive eBay Motors CSV format
      csvContent = this.ebayMotorsCsvService.generateCsvFile(listings);
    } else {
      // Use legacy CSV format for other verticals
      const csvRows: EbayCSVRow[] = [];
      for (const listing of listings) {
        const row = await this.convertListingToCSVRow(listing);
        csvRows.push(row);
      }
      csvContent = stringify(csvRows, {
        header: true,
        columns: this.getCSVColumns(csvRows),
      });
    }

    const fileName = `exports/ebay-listings-${Date.now()}.csv`;
    const buffer = Buffer.from(csvContent, 'utf-8');

    const { key, url } = await this.storageService.uploadBuffer(
      buffer,
      fileName,
      'text/csv',
    );

    await this.listingsService.markListingsAsExported(listingIds, userId);

    this.logger.log(`CSV export generated: ${fileName}`);

    return {
      fileName: fileName.split('/').pop(),
      fileUrl: url,
      s3Key: key,
      listingCount: listings.length,
      generatedAt: new Date(),
    };
  }

  async generateBatchCSVExport(batchId: string, userId: string) {
    const listings = await this.listingsService.findByBatch(batchId, userId);

    const approvedListings = listings.filter((l) => l.status === 'approved');

    if (approvedListings.length === 0) {
      throw new Error('No approved listings in batch');
    }

    const listingIds = approvedListings.map((l) => l.id);

    return this.generateCSVExport(listingIds, userId);
  }

  private async convertListingToCSVRow(listing: Listing): Promise<EbayCSVRow> {
    const row: EbayCSVRow = {
      Action: 'Add',
      CustomLabel: listing.sku || listing.id,
      Category: listing.ebayCategoryId || '',
      Title: listing.title,
      Subtitle: listing.subtitle || '',
      Description: this.cleanDescriptionForCSV(listing.description),
      Condition: this.mapConditionToEbay(listing.condition),
      ConditionDescription: listing.conditionDescription || '',
      Format: 'FixedPrice',
      Duration: 'GTC',
      StartPrice: listing.price.toString(),
      BuyItNowPrice: listing.price.toString(),
      Quantity: listing.quantity,
      SKU: listing.sku || listing.id,
      PicURL: listing.imageUrls?.[0] || '',
      ShippingType: listing.freeShipping ? 'Free' : 'Flat',
      ShippingService1: listing.shippingService || 'USPSPriority',
      ShippingService1Cost: listing.freeShipping
        ? '0.00'
        : (listing.shippingCost || 0).toFixed(2),
      DispatchTimeMax: listing.handlingTime,
      ReturnsAcceptedOption: listing.returnsAccepted ? 'ReturnsAccepted' : 'ReturnsNotAccepted',
      ReturnsWithin: listing.returnsAccepted ? `Days_${listing.returnPeriod}` : '',
      ShippingCostPaidBy: listing.returnsAccepted ? (listing.returnShippingPaidBy || 'Buyer') : '',
    };

    if (listing.specifics && listing.specifics.length > 0) {
      for (const specific of listing.specifics) {
        row[`C:${specific.name}`] = specific.value;
      }
    }

    return row;
  }

  private getCSVColumns(rows: EbayCSVRow[]): string[] {
    const baseColumns = [
      'Action',
      'CustomLabel',
      'Category',
      'Title',
      'Subtitle',
      'Description',
      'Condition',
      'ConditionDescription',
      'Format',
      'Duration',
      'StartPrice',
      'BuyItNowPrice',
      'Quantity',
      'SKU',
      'PicURL',
      'ShippingType',
      'ShippingService1',
      'ShippingService1Cost',
      'DispatchTimeMax',
      'ReturnsAcceptedOption',
      'ReturnsWithin',
      'ShippingCostPaidBy',
    ];

    const specificColumns = new Set<string>();

    for (const row of rows) {
      Object.keys(row).forEach((key) => {
        if (key.startsWith('C:')) {
          specificColumns.add(key);
        }
      });
    }

    return [...baseColumns, ...Array.from(specificColumns).sort()];
  }

  private cleanDescriptionForCSV(description: string): string {
    let cleaned = description.replace(/"/g, '""');

    cleaned = cleaned.replace(/\r?\n/g, '<br>');

    return cleaned;
  }

  private mapConditionToEbay(condition: string): string {
    const conditionMap: Record<string, string> = {
      NEW: '1000',
      LIKE_NEW: '1500',
      USED_EXCELLENT: '3000',
      USED_GOOD: '4000',
      USED_ACCEPTABLE: '5000',
      FOR_PARTS: '7000',
    };

    return conditionMap[condition] || '4000';
  }
}
