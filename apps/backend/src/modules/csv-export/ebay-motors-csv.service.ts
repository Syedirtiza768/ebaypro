import { Injectable } from '@nestjs/common';
import { Listing } from '../listings/listing.entity';
import { ListingMedia } from '../listings/listing-media.entity';
import { ListingFitment } from '../listings/listing-fitment.entity';
import { ListingSpecific } from '../listings/listing-specific.entity';

@Injectable()
export class EbayMotorsCsvService {
  /**
   * Generate CSV header row for eBay Motors listing
   */
  generateCsvHeader(): string {
    const headers = [
      'Action',
      'Category',
      'Title',
      'Subtitle',
      'Description',
      'ConditionID',
      'PicURL',
      'VideoURL',
      'Quantity',
      'Price',
      'Format',
      'Duration',
      'SKU',
      'UPC',
      'EAN',
      'Country',
      'ItemLocation',
      'StoreCategory',
      'Brand',
      'MPN',
      'OE/OEMNumber',
      'InterchangePartNumber',
      'PartType',
      'PlacementOnVehicle',
      'Warranty',
      'PerformancePart',
      'UniversalFitment',
      'VintagePart',
      'ClassicPart',
      'Material',
      'Finish',
      'Country/RegionOfManufacture',
      'CustomBundle',
      'BundleDescription',
      'Hazmat',
      'EPAWarnings',
      'Prop65Warnings',
      'CoreCharge',
      'UsedPartConditionNotes',
      'ShippingCost',
      'FreeShipping',
      'ShippingService',
      'HandlingTime',
      'ReturnsAccepted',
      'ReturnPeriod',
      'ReturnShippingPaidBy',
      'RestockingFee',
      'BestOfferEnabled',
      'BestOfferMinPrice',
      'BestOfferAutoAccept',
      'BestOfferAutoDecline',
      'Fitment_Year',
      'Fitment_Make',
      'Fitment_Model',
      'Fitment_Trim',
      'Fitment_Engine',
      'Fitment_Submodel',
      'Fitment_DriveType',
      'Fitment_BodyType',
      'Fitment_Notes',
      // Add custom item specifics as separate columns if needed
    ];

    return headers.map(h => this.escapeCsvField(h)).join(',');
  }

  /**
   * Generate CSV row for a single listing
   */
  generateCsvRow(listing: Listing): string {
    const fields = [
      'Add', // Action
      listing.ebayCategoryId || '',
      listing.title || '',
      listing.subtitle || '',
      this.cleanDescription(listing.description || ''),
      this.getConditionId(listing.condition),
      this.buildPicUrl(listing.media),
      this.buildVideoUrl(listing.media),
      listing.quantity?.toString() || '1',
      listing.price?.toString() || '',
      listing.listingFormat || 'FixedPrice',
      listing.duration?.toString() || '30',
      listing.sku || '',
      listing.upc || '',
      listing.ean || '',
      listing.country || '',
      listing.itemLocation || '',
      listing.storeCategory || '',
      listing.brand || '',
      listing.manufacturerPartNumber || '',
      listing.oeOemPartNumbers || '',
      listing.interchangePartNumbers || '',
      listing.partType || '',
      listing.placementOnVehicle || '',
      listing.warranty || '',
      listing.performancePart ? 'Yes' : 'No',
      listing.universalFitment ? 'Yes' : 'No',
      listing.vintagePart ? 'Yes' : 'No',
      listing.classicPart ? 'Yes' : 'No',
      listing.material || '',
      listing.finish || '',
      listing.countryOfManufacture || '',
      listing.customBundle ? 'Yes' : 'No',
      listing.bundleDescription || '',
      listing.hazmat ? 'Yes' : 'No',
      listing.epaWarnings || '',
      listing.prop65Warnings || '',
      listing.coreCharge?.toString() || '',
      listing.usedPartConditionNotes || '',
      listing.shippingCost?.toString() || '',
      listing.freeShipping ? 'Yes' : 'No',
      listing.shippingService || '',
      listing.handlingTime?.toString() || '3',
      listing.returnsAccepted ? 'Yes' : 'No',
      listing.returnPeriod?.toString() || '30',
      listing.returnShippingPaidBy || 'Buyer',
      listing.restockingFee?.toString() || '',
      listing.bestOfferEnabled ? 'Yes' : 'No',
      listing.bestOfferMinPrice?.toString() || '',
      listing.bestOfferAutoAccept?.toString() || '',
      listing.bestOfferAutoDecline?.toString() || '',
      // Fitment - for CSV, we'll include the first fitment row or combine multiple
      this.buildFitmentField(listing.fitment, 'year'),
      this.buildFitmentField(listing.fitment, 'make'),
      this.buildFitmentField(listing.fitment, 'model'),
      this.buildFitmentField(listing.fitment, 'trim'),
      this.buildFitmentField(listing.fitment, 'engine'),
      this.buildFitmentField(listing.fitment, 'submodel'),
      this.buildFitmentField(listing.fitment, 'driveType'),
      this.buildFitmentField(listing.fitment, 'bodyType'),
      this.buildFitmentField(listing.fitment, 'notes'),
    ];

    return fields.map(f => this.escapeCsvField(f)).join(',');
  }

  /**
   * Generate CSV rows for listings with multiple fitment rows
   * Returns array of CSV rows (one per fitment combination if needed)
   */
  generateCsvRowsWithFitment(listing: Listing): string[] {
    if (!listing.fitment || listing.fitment.length === 0) {
      return [this.generateCsvRow(listing)];
    }

    // For eBay Motors, you may need separate rows per fitment
    // or use pipe-separated values depending on eBay's CSV format
    return listing.fitment.map(fitment => {
      const tempListing = { ...listing };
      tempListing.fitment = [fitment];
      return this.generateCsvRow(tempListing);
    });
  }

  /**
   * Generate full CSV file content for multiple listings
   */
  generateCsvFile(listings: Listing[]): string {
    const rows = [this.generateCsvHeader()];

    for (const listing of listings) {
      const listingRows = this.generateCsvRowsWithFitment(listing);
      rows.push(...listingRows);
    }

    return rows.join('\n');
  }

  /**
   * Helper: Build PicURL field (pipe-separated image URLs)
   */
  private buildPicUrl(media: ListingMedia[]): string {
    if (!media || media.length === 0) return '';

    const images = media
      .filter(m => m.type === 'image')
      .sort((a, b) => a.position - b.position)
      .slice(0, 24) // eBay max 24 images
      .map(m => m.url);

    return images.join('|');
  }

  /**
   * Helper: Build VideoURL field
   */
  private buildVideoUrl(media: ListingMedia[]): string {
    if (!media || media.length === 0) return '';

    const video = media.find(m => m.type === 'video');
    return video ? video.url : '';
  }

  /**
   * Helper: Build fitment field value (pipe-separated if multiple)
   */
  private buildFitmentField(fitment: ListingFitment[], field: keyof ListingFitment): string {
    if (!fitment || fitment.length === 0) return '';

    // For single fitment row
    if (fitment.length === 1) {
      return (fitment[0][field] as string) || '';
    }

    // For multiple fitment rows, combine with pipe (or return first)
    const values = fitment.map(f => (f[field] as string) || '').filter(v => v);
    return values.join('|');
  }

  /**
   * Helper: Map condition enum to eBay condition ID
   */
  private getConditionId(condition: string): string {
    const conditionMap: Record<string, string> = {
      'New': '1000',
      'USED': '3000',
      'Remanufactured': '2000',
      'For Parts or Not Working': '7000',
      'NEW': '1000',
      'USED_EXCELLENT': '3000',
      'USED_GOOD': '3000',
      'USED_ACCEPTABLE': '3000',
      'FOR_PARTS': '7000',
    };

    return conditionMap[condition] || '3000';
  }

  /**
   * Helper: Clean HTML description for CSV
   */
  private cleanDescription(description: string): string {
    // Remove newlines and extra whitespace for CSV
    return description
      .replace(/\n/g, ' ')
      .replace(/\r/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Helper: Escape CSV field (wrap in quotes if contains comma, quote, or newline)
   */
  private escapeCsvField(field: string): string {
    if (!field) return '';

    const stringField = String(field);

    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
      return `"${stringField.replace(/"/g, '""')}"`;
    }

    return stringField;
  }
}
