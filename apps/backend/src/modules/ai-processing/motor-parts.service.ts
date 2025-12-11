import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { ListingSpecific, ItemSpecificSource } from '../listings/listing-specific.entity';
import { ListingFitment } from '../listings/listing-fitment.entity';
import { EbayMetadataService, EbayCategoryMetadata } from '../ebay-integration/ebay-metadata.service';
import { OpenAIService } from './openai.service';

export interface MotorPartAttributes {
  partType: string; // alternator, bumper, headlight, brake pads, etc.
  brand: string; // OEM vs aftermarket brand
  manufacturerPartNumber: string; // MPN
  otherPartNumbers: string[]; // Interchange numbers
  condition: string;
  placement: string; // front, rear, left, right, etc.
  warranty: string;
  compatibility: VehicleCompatibility[];
  oem: boolean; // OEM vs aftermarket
  testing: string; // tested, untested, new
  notes: string;
}

export interface VehicleCompatibility {
  year: string;
  make: string;
  model: string;
  trim?: string;
  engine?: string;
  submodel?: string;
  notes?: string;
}

@Injectable()
export class MotorPartsService {
  private readonly logger = new Logger(MotorPartsService.name);

  constructor(
    @InjectRepository(ListingSpecific)
    private listingSpecificRepo: Repository<ListingSpecific>,
    @InjectRepository(ListingFitment)
    private fitmentRepo: Repository<ListingFitment>,
    private ebayMetadataService: EbayMetadataService,
    private openaiService: OpenAIService,
  ) {}

  /**
   * Analyze motor part image and extract part-specific attributes
   */
  async analyzeMotorPartImage(imageUrl: string): Promise<MotorPartAttributes> {
    this.logger.log('Analyzing motor part image with vertical-specific prompts');

    const prompt = this.buildMotorPartAnalysisPrompt();
    const response = await this.openaiService.analyzeWithCustomPrompt(imageUrl, prompt);

    return this.parseMotorPartAnalysis(response);
  }

  /**
   * Generate motor part listing with fitment and compatibility
   */
  async generateMotorPartListing(
    listingId: string,
    attributes: MotorPartAttributes,
    ebayCategory: EbayCategoryMetadata,
  ): Promise<void> {
    this.logger.log(`Generating motor part listing for ${attributes.partType}`);

    // 1. Map attributes to eBay Motors required item specifics
    await this.mapMotorPartSpecifics(listingId, attributes, ebayCategory);

    // 2. Create fitment/compatibility records
    await this.saveFitmentData(listingId, attributes.compatibility);

    // 3. Validate all required fields are populated
    await this.validateRequiredFields(listingId, ebayCategory);
  }

  /**
   * Build AI prompt specifically for motor parts analysis
   */
  private buildMotorPartAnalysisPrompt(): string {
    return `You are an expert automotive parts analyst for eBay Motors listings.
Analyze this auto part image and extract ALL the following information:

CRITICAL INFORMATION:
1. Part Type: Exact part name (e.g., "Front Bumper Cover", "Alternator", "Brake Rotors", "Headlight Assembly")
2. Brand/Manufacturer: OEM brand (Ford, GM, Toyota, etc.) OR aftermarket brand (Dorman, ACDelco, Bosch, etc.)
3. Manufacturer Part Number (MPN): Look for part numbers on labels, castings, or packaging
4. Other Part Numbers: Any interchange/superseded part numbers visible
5. Condition: NEW, USED, REMANUFACTURED, FOR_PARTS
6. Placement on Vehicle: Front, Rear, Left, Right, Upper, Lower, Driver Side, Passenger Side
7. OEM or Aftermarket: Is this original equipment or aftermarket?
8. Testing Status: Tested and working, Untested, New in box, etc.

VEHICLE COMPATIBILITY (extract from labels, packaging, or part markings):
- Year range (e.g., "2015-2020")
- Make (e.g., "Ford", "Chevrolet", "Toyota")
- Model (e.g., "F-150", "Silverado", "Camry")
- Trim level if visible
- Engine size if visible (e.g., "3.5L V6", "2.0L Turbo")

CONDITION DETAILS:
- For USED parts: Note any damage, wear, corrosion, cracks, missing hardware
- For NEW parts: Note if box is opened, packaging condition
- For REMANUFACTURED: Note warranty information if visible

WARRANTY:
- Look for warranty information on packaging or labels

Return JSON format:
{
  "partType": "Front Bumper Cover",
  "brand": "OEM Ford",
  "manufacturerPartNumber": "FL3Z-17D957-A",
  "otherPartNumbers": ["FL3Z17D957A", "supersedes: EL3Z-17D957-B"],
  "condition": "USED",
  "placement": "Front",
  "warranty": "None (used part)",
  "oem": true,
  "testing": "Removed from working vehicle",
  "notes": "Minor scratches on surface, all clips intact",
  "compatibility": [
    {
      "year": "2015-2017",
      "make": "Ford",
      "model": "F-150",
      "trim": "All trims",
      "engine": "All engines"
    }
  ]
}`;
  }

  /**
   * Parse OpenAI response into MotorPartAttributes
   */
  private parseMotorPartAnalysis(response: any): MotorPartAttributes {
    return {
      partType: response.partType || 'Unknown Auto Part',
      brand: response.brand || 'Unknown',
      manufacturerPartNumber: response.manufacturerPartNumber || '',
      otherPartNumbers: Array.isArray(response.otherPartNumbers) ? response.otherPartNumbers : [],
      condition: response.condition || 'USED',
      placement: response.placement || '',
      warranty: response.warranty || 'None',
      compatibility: Array.isArray(response.compatibility) ? response.compatibility : [],
      oem: response.oem !== false,
      testing: response.testing || 'Unknown',
      notes: response.notes || '',
    };
  }

  /**
   * Map motor part attributes to eBay Motors item specifics
   */
  private async mapMotorPartSpecifics(
    listingId: string,
    attributes: MotorPartAttributes,
    ebayCategory: EbayCategoryMetadata,
  ): Promise<void> {
    const specifics: Partial<ListingSpecific>[] = [];

    // Map required specifics from eBay metadata
    for (const requiredSpec of ebayCategory.requiredItemSpecifics) {
      let value = this.getMotorPartAttributeValue(attributes, requiredSpec.name);

      if (!value && requiredSpec.possibleValues?.length > 0) {
        value = this.findClosestMatch(value, requiredSpec.possibleValues);
      }

      if (value) {
        specifics.push({
          listingId,
          name: requiredSpec.name,
          value,
          isRequired: true,
          source: ItemSpecificSource.AI,
        });
      } else {
        this.logger.warn(`Missing required specific: ${requiredSpec.name}`);
      }
    }

    // Add recommended specifics
    for (const recSpec of ebayCategory.recommendedItemSpecifics.slice(0, 10)) {
      const value = this.getMotorPartAttributeValue(attributes, recSpec.name);
      if (value) {
        specifics.push({
          listingId,
          name: recSpec.name,
          value,
          isRequired: false,
          source: ItemSpecificSource.AI,
        });
      }
    }

    // Always add critical motor part specifics
    if (attributes.manufacturerPartNumber) {
      specifics.push({
        listingId,
        name: 'Manufacturer Part Number',
        value: attributes.manufacturerPartNumber,
        isRequired: true,
        source: ItemSpecificSource.AI,
      });
    }

    if (attributes.placement) {
      specifics.push({
        listingId,
        name: 'Placement on Vehicle',
        value: attributes.placement,
        isRequired: false,
        source: ItemSpecificSource.AI,
      });
    }

    await this.listingSpecificRepo.save(specifics);
  }

  /**
   * Get attribute value by eBay Motors field name
   */
  private getMotorPartAttributeValue(attributes: MotorPartAttributes, fieldName: string): string {
    const fieldMap: Record<string, any> = {
      Brand: attributes.brand,
      'Manufacturer Part Number': attributes.manufacturerPartNumber,
      MPN: attributes.manufacturerPartNumber,
      'Other Part Number': attributes.otherPartNumbers.join(', '),
      'Placement on Vehicle': attributes.placement,
      Warranty: attributes.warranty,
      Type: attributes.partType,
      'Part Type': attributes.partType,
    };

    return fieldMap[fieldName] || '';
  }

  /**
   * Save fitment/compatibility data
   */
  private async saveFitmentData(
    listingId: string,
    compatibility: VehicleCompatibility[],
  ): Promise<void> {
    if (!compatibility || compatibility.length === 0) {
      this.logger.warn(`No compatibility data for listing ${listingId}`);
      return;
    }

    const fitmentRecords = compatibility.map((compat) =>
      this.fitmentRepo.create({
        listingId,
        year: compat.year,
        make: compat.make,
        model: compat.model,
        trim: compat.trim,
        engine: compat.engine,
        submodel: compat.submodel,
        notes: compat.notes,
        isVerified: false, // AI-generated, not yet verified
      }),
    );

    await this.fitmentRepo.save(fitmentRecords);
  }

  /**
   * Validate all required fields are populated
   */
  private async validateRequiredFields(
    listingId: string,
    ebayCategory: EbayCategoryMetadata,
  ): Promise<string[]> {
    const existingSpecifics = await this.listingSpecificRepo.find({ where: { listingId } });
    const existingNames = new Set(existingSpecifics.map((s) => s.name));

    const missing: string[] = [];

    for (const required of ebayCategory.requiredItemSpecifics) {
      if (!existingNames.has(required.name)) {
        missing.push(required.name);
      }
    }

    // Check for fitment data
    const fitmentCount = await this.fitmentRepo.count({ where: { listingId } });
    if (fitmentCount === 0) {
      missing.push('Vehicle Compatibility');
    }

    if (missing.length > 0) {
      this.logger.warn(`Missing required fields for listing ${listingId}: ${missing.join(', ')}`);
    }

    return missing;
  }

  /**
   * Generate SEO-optimized title for motor parts
   */
  generateMotorPartTitle(attributes: MotorPartAttributes): string {
    const parts: string[] = [];

    // Add year range if available
    if (attributes.compatibility.length > 0) {
      const years = attributes.compatibility.map((c) => c.year).join(',');
      parts.push(years);
    }

    // Add make/model if available
    if (attributes.compatibility.length > 0) {
      const compat = attributes.compatibility[0];
      parts.push(compat.make);
      parts.push(compat.model);
    }

    // Add part type
    parts.push(attributes.partType);

    // Add OEM/Brand
    if (attributes.oem) {
      parts.push('OEM');
    } else if (attributes.brand) {
      parts.push(attributes.brand);
    }

    // Add condition indicator
    if (attributes.condition === 'NEW') {
      parts.push('New');
    }

    // Add MPN if space allows
    const title = parts.join(' ');
    if (title.length < 70 && attributes.manufacturerPartNumber) {
      parts.push(attributes.manufacturerPartNumber);
    }

    return parts.join(' ').substring(0, 80);
  }

  /**
   * Generate motor part description with fitment and disclaimers
   */
  generateMotorPartDescription(attributes: MotorPartAttributes): string {
    let description = `<h2>${attributes.partType}</h2>\n\n`;

    // Part details section
    description += `<h3>Part Details</h3>\n`;
    description += `<ul>\n`;
    description += `<li><strong>Part Type:</strong> ${attributes.partType}</li>\n`;
    description += `<li><strong>Brand:</strong> ${attributes.brand}</li>\n`;

    if (attributes.manufacturerPartNumber) {
      description += `<li><strong>Manufacturer Part Number (MPN):</strong> ${attributes.manufacturerPartNumber}</li>\n`;
    }

    if (attributes.otherPartNumbers.length > 0) {
      description += `<li><strong>Interchange Numbers:</strong> ${attributes.otherPartNumbers.join(', ')}</li>\n`;
    }

    description += `<li><strong>Type:</strong> ${attributes.oem ? 'OEM' : 'Aftermarket'}</li>\n`;

    if (attributes.placement) {
      description += `<li><strong>Placement:</strong> ${attributes.placement}</li>\n`;
    }

    description += `</ul>\n\n`;

    // Condition section
    description += `<h3>Condition</h3>\n`;
    description += `<p><strong>${this.formatMotorPartCondition(attributes.condition)}</strong></p>\n`;
    description += `<p>${attributes.testing}</p>\n`;

    if (attributes.notes) {
      description += `<p>${attributes.notes}</p>\n`;
    }

    if (attributes.warranty && attributes.warranty !== 'None') {
      description += `<p><strong>Warranty:</strong> ${attributes.warranty}</p>\n`;
    }

    // Compatibility/Fitment section
    if (attributes.compatibility.length > 0) {
      description += `\n<h3>Vehicle Compatibility</h3>\n`;
      description += `<p>This part fits the following vehicles:</p>\n`;
      description += `<table border="1" cellpadding="5">\n`;
      description += `<tr><th>Year</th><th>Make</th><th>Model</th><th>Trim</th><th>Engine</th></tr>\n`;

      attributes.compatibility.forEach((compat) => {
        description += `<tr>`;
        description += `<td>${compat.year}</td>`;
        description += `<td>${compat.make}</td>`;
        description += `<td>${compat.model}</td>`;
        description += `<td>${compat.trim || 'All'}</td>`;
        description += `<td>${compat.engine || 'All'}</td>`;
        description += `</tr>\n`;
      });

      description += `</table>\n`;
    }

    // Disclaimers
    description += `\n<h3>Important Notes</h3>\n`;
    description += `<ul>\n`;
    description += `<li>Please verify fitment with your vehicle's VIN before purchasing</li>\n`;
    description += `<li>Compatibility information is provided as a guide only</li>\n`;
    description += `<li>Installation should be performed by a qualified technician</li>\n`;

    if (attributes.condition === 'USED') {
      description += `<li>This is a used part - inspect photos carefully before purchasing</li>\n`;
    }

    description += `</ul>\n`;

    return description;
  }

  private formatMotorPartCondition(condition: string): string {
    const conditionMap: Record<string, string> = {
      NEW: 'Brand New - Never Installed',
      USED: 'Used - Removed from Vehicle',
      REMANUFACTURED: 'Remanufactured - Factory Rebuilt',
      FOR_PARTS: 'For Parts or Repair - Sold As-Is',
    };

    return conditionMap[condition] || 'Used';
  }

  private findClosestMatch(value: string, allowedValues: string[]): string {
    if (!value) return allowedValues[0] || '';

    const lowerValue = value.toLowerCase();
    const match = allowedValues.find((v) => v.toLowerCase().includes(lowerValue));

    return match || allowedValues[0] || '';
  }
}
