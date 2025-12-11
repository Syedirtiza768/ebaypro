import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { ListingSpecific, ItemSpecificSource } from '../listings/listing-specific.entity';
import { ListingMeasurements, MeasurementUnit } from '../listings/listing-measurements.entity';
import { EbayMetadataService, EbayCategoryMetadata } from '../ebay-integration/ebay-metadata.service';
import { OpenAIService, ProductAnalysis } from './openai.service';
import { VerticalType } from '../../common/enums/vertical-type.enum';
import {
  REQUIRED_CLOTHING_FIELDS,
  RECOMMENDED_CLOTHING_FIELDS,
  CLOTHING_CONDITION_VALUES,
  CLOTHING_MEASUREMENTS,
  EBAY_CLOTHING_CATEGORIES,
} from '../ebay-integration/ebay-clothing-requirements';

export interface ClothingAttributes {
  productType: string; // T-Shirt, Jeans, Jacket, Dress, etc.
  gender: string; // Men, Women, Unisex, Boys, Girls
  size: string; // tag size (XS, S, M, L, XL or numeric)
  sizeType: string; // Regular, Petite, Plus, Big & Tall, Maternity, Juniors
  brand: string;
  material: string[]; // Cotton, Polyester, Wool, etc.
  color: string[]; // Primary color(s)
  pattern: string; // Solid, Striped, Plaid, etc.
  style: string; // Casual, Formal, Vintage, etc.
  fit: string; // Regular, Slim, Relaxed, etc.
  sleeveLength?: string; // Short Sleeve, Long Sleeve, etc.
  neckline?: string; // Crew Neck, V-Neck, etc.
  occasion?: string; // Casual, Formal, Party, etc.
  season?: string; // Spring, Summer, Fall, Winter, All Seasons
  theme?: string; // Graphic, Logo, Plain, etc.
  vintage: boolean; // Yes/No
  vintageEra?: string; // 1980s, 1990s, etc. (if vintage)
  countryOfManufacture?: string; // USA, China, etc.
  condition: string; // eBay condition code
  conditionLabel: string; // eBay condition label
  defects: string[];
  measurements: ClothingMeasurements;
}

export interface ClothingMeasurements {
  chest?: number;
  waist?: number;
  hips?: number;
  length?: number;
  inseam?: number;
  sleeve?: number;
  shoulders?: number;
  bust?: number;
  rise?: number;
  hem?: number;
  unit: 'INCHES' | 'CM';
}

@Injectable()
export class ThriftClothingService {
  private readonly logger = new Logger(ThriftClothingService.name);

  constructor(
    @InjectRepository(Listing)
    private listingRepo: Repository<Listing>,
    @InjectRepository(ListingSpecific)
    private listingSpecificRepo: Repository<ListingSpecific>,
    @InjectRepository(ListingMeasurements)
    private measurementsRepo: Repository<ListingMeasurements>,
    private ebayMetadataService: EbayMetadataService,
    private openaiService: OpenAIService,
  ) {}

  /**
   * Analyze clothing image and extract clothing-specific attributes
   */
  async analyzeClothingImage(imageUrl: string): Promise<ClothingAttributes> {
    this.logger.log('Analyzing clothing image with vertical-specific prompts');

    // Use custom OpenAI prompt for clothing
    const prompt = this.buildClothingAnalysisPrompt();
    const response = await this.openaiService.analyzeWithCustomPrompt(imageUrl, prompt);

    return this.parseClothingAnalysis(response);
  }

  /**
   * Generate clothing-specific listing with measurements and item specifics
   */
  async generateClothingListing(
    listingId: string,
    attributes: ClothingAttributes,
    ebayCategory: EbayCategoryMetadata,
  ): Promise<void> {
    this.logger.log(`Generating clothing listing for ${attributes.productType}`);

    // 1. Map attributes to eBay required item specifics
    await this.mapClothingSpecifics(listingId, attributes, ebayCategory);

    // 2. Create measurements record
    await this.saveMeasurements(listingId, attributes.measurements);

    // 3. Save extra attributes to JSONB fields for rich UI display
    await this.saveExtraAttributesToListing(listingId, attributes);

    // 4. Validate all required fields are populated
    await this.validateRequiredFields(listingId, ebayCategory);
  }

  /**
   * Build AI prompt specifically for clothing analysis using real eBay requirements
   */
  private buildClothingAnalysisPrompt(): string {
    return `You are an expert vintage and thrift clothing analyst specializing in eBay-compliant listings.
Analyze the input clothing image and extract ALL required information accurately, using visual inference and clothing knowledge.

Return ONLY a JSON object — no explanations, no extra text.

🎯 REQUIRED OUTPUT FORMAT

Return a JSON object EXACTLY with the following structure:

{
  "product_type": "",
  "brand": "",
  "size_type": "",
  "size": "",
  "color": "",
  "material": "",
  "style": "",
  "fit_type": "",
  "sleeve_length": "",
  "neckline": "",
  "pattern": "",
  "occasion": "",
  "season": "",
  "theme": "",
  "vintage": "",
  "vintage_era": "",
  "department": "",
  "country_of_manufacture": "",

  "condition_code": "",
  "condition_label": "",

  "measurements": {
    "chest_bust": "",
    "length": "",
    "shoulder_width": "",
    "sleeve_length": "",
    "waist": "",
    "inseam": "",
    "rise": "",
    "hip": ""
  },

  "defects": []
}

📌 FIELD RULES & GUIDELINES

PRODUCT TYPE (REQUIRED)
Identify the exact garment type: T-Shirt, Hoodie, Sweatshirt, Jeans, Pants, Shorts, Dress, Skirt, Jacket, Coat, Blazer, Sweater, Cardigan, Tank Top, Blouse, Shirt, Polo, Romper, Jumpsuit, Vest, Leggings, etc.

BRAND
- If visible → use exact brand text.
- If not visible → infer from tag style OR set "Unknown".

SIZE TYPE
Choose one: Regular, Petite, Plus, Big & Tall, Maternity, Juniors

SIZE
Choose one: XXS, XS, S, M, L, XL, XXL, XXXL, 4XL, 5XL
Or numeric: 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, etc.

COLOR
Choose the dominant visible color from: Black, White, Gray, Blue, Red, Green, Yellow, Orange, Purple, Pink, Brown, Beige, Navy, Burgundy, Olive, etc.

DEPARTMENT (REQUIRED)
Men, Women, Unisex, Boys, Girls

🧵 RECOMMENDED FIELDS (Infer whenever possible)

Material
Choose one or more: Cotton, Polyester, Wool, Silk, Linen, Denim, Leather, Nylon, Spandex, Rayon, Acrylic, Blend

Style
Examples: Casual, Formal, Business, Vintage, Retro, Bohemian, Athletic

Fit Type
Regular, Slim, Relaxed, Athletic, Classic, Loose, Fitted, Oversized

Sleeve Length
Short Sleeve, Long Sleeve, 3/4 Sleeve, Sleeveless, Cap Sleeve, Tank

Neckline
Crew Neck, V-Neck, Scoop Neck, Boat Neck, Turtleneck, Collar, Off Shoulder

Pattern
Solid, Striped, Plaid, Floral, Animal Print, Graphic, Polka Dot, Paisley, Checkered

Occasion
Casual, Formal, Business, Party, Athletic, Beach

Season
Spring, Summer, Fall, Winter, All Seasons

Theme
Examples: Graphic, Logo, Plain, Embroidered, Embellished, Printed, Character, Sports Team, Band/Music, Holiday, Patriotic, etc.

Vintage
Yes or No (20+ years old by visual cues)

Vintage Era (if Vintage = "Yes")
Specify the decade: 1950s, 1960s, 1970s, 1980s, 1990s, 2000s, etc.
If not vintage, leave empty "".

Country of Manufacture
If visible on label: USA, China, Vietnam, Bangladesh, Mexico, India, etc.
If not visible, leave empty "".

🛠 CONDITION GRADING (Choose ONE)

Use eBay condition codes:

Code | Label
-----|------
1000 | New with tags
1500 | New without tags
1750 | New with defects
2750 | Like New
3000 | Pre-owned
4000 | Good
5000 | Acceptable

Pick the most accurate condition based solely on visible wear.

📏 MEASUREMENTS (IN INCHES)

If not provided → leave as empty string "".

- Chest/Bust: Armpit to armpit measurement
- Length: Top of shoulder to bottom hem
- Shoulder Width: Seam to seam across shoulders
- Sleeve Length: Shoulder seam to cuff
- Waist: Side to side at natural waist
- Inseam: Crotch seam to bottom hem (pants only)
- Rise: Crotch seam to top of waistband (pants only) - can be "Low", "Mid", or "High"
- Hip: Side to side at widest point

⚠️ DEFECTS / FLAWS

Return an array of strings.
List ALL visible issues, such as:
- Stains, discoloration
- Tears, holes, rips
- Fading
- Pilling
- Missing buttons
- Broken zipper
- Loose threads

If no defects: []

📸 WHEN IMAGE IS PROVIDED

Analyze carefully:
- Identify garment type
- Infer size, style, decade
- Identify fabric texture
- Detect wear
- Extract brand from label
- Detect pattern, fit, neckline
- Estimate vintage age

🔥 FINAL INSTRUCTIONS

- Return ONLY the JSON object.
- Every field MUST be present.
- Never hallucinate brand names—only use visible information.
- If unsure, use "Unknown" or best-guess based on image.`;
  }

  /**
   * Parse OpenAI response into ClothingAttributes
   */
  private parseClothingAnalysis(response: any): ClothingAttributes {
    // Extract and validate clothing attributes from AI response
    // Handle new field names with underscores
    return {
      productType: response.product_type || response.productType || 'Unknown Apparel',
      gender: response.department || response.gender || 'Unisex',
      size: response.size || 'Unknown',
      sizeType: response.size_type || response.sizeType || 'Regular',
      brand: response.brand || 'Unbranded',
      material: Array.isArray(response.material) 
        ? response.material 
        : (typeof response.material === 'string' ? [response.material] : []),
      color: Array.isArray(response.color) 
        ? response.color 
        : (typeof response.color === 'string' ? [response.color] : []),
      pattern: response.pattern || 'Solid',
      style: response.style || 'Casual',
      fit: response.fit_type || response.fit || 'Regular',
      sleeveLength: response.sleeve_length || response.sleeveLength,
      neckline: response.neckline,
      occasion: response.occasion,
      season: response.season,
      theme: response.theme,
      vintage: response.vintage === 'Yes' || response.vintage === true,
      vintageEra: response.vintage_era || response.vintageEra,
      countryOfManufacture: response.country_of_manufacture || response.countryOfManufacture,
      condition: response.condition_code || response.condition || '3000',
      conditionLabel: response.condition_label || response.conditionLabel || 'Pre-owned',
      defects: Array.isArray(response.defects) ? response.defects : [],
      measurements: this.parseMeasurements(response.measurements),
    };
  }

  /**
   * Parse measurements from response, handling both old and new formats
   */
  private parseMeasurements(measurements: any): ClothingMeasurements {
    if (!measurements || typeof measurements !== 'object') {
      return { unit: 'INCHES' };
    }

    return {
      chest: measurements.chest || measurements.chest_bust || undefined,
      waist: measurements.waist || undefined,
      hips: measurements.hips || measurements.hip || undefined,
      length: measurements.length || undefined,
      inseam: measurements.inseam || undefined,
      sleeve: measurements.sleeve || measurements.sleeve_length || undefined,
      shoulders: measurements.shoulders || measurements.shoulder_width || undefined,
      bust: measurements.bust || measurements.chest_bust || undefined,
      rise: measurements.rise || undefined,
      hem: measurements.hem || undefined,
      unit: measurements.unit || 'INCHES',
    };
  }

  /**
   * Map clothing attributes to eBay item specifics based on metadata
   */
  private async mapClothingSpecifics(
    listingId: string,
    attributes: ClothingAttributes,
    ebayCategory: EbayCategoryMetadata,
  ): Promise<void> {
    const specifics: Partial<ListingSpecific>[] = [];

    // Map required specifics from eBay metadata
    for (const requiredSpec of ebayCategory.requiredItemSpecifics) {
      let value = this.getAttributeValue(attributes, requiredSpec.name);

      if (!value && requiredSpec.possibleValues?.length > 0) {
        // Try to match closest value
        value = this.findClosestMatch(
          this.getAttributeValue(attributes, requiredSpec.name),
          requiredSpec.possibleValues,
        );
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
      const value = this.getAttributeValue(attributes, recSpec.name);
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

    // Save all specifics
    await this.listingSpecificRepo.save(specifics);
  }

  /**
   * Get attribute value by eBay field name
   */
  private getAttributeValue(attributes: ClothingAttributes, fieldName: string): string {
    const fieldMap: Record<string, any> = {
      Brand: attributes.brand,
      Size: attributes.size,
      'Size Type': attributes.sizeType,
      Department: attributes.gender,
      Color: attributes.color.join(', '),
      Material: attributes.material.join(', '),
      Pattern: attributes.pattern,
      Style: attributes.style,
      Fit: attributes.fit,
      'Fit Type': attributes.fit,
      Type: attributes.productType,
      'Product Type': attributes.productType,
      'Sleeve Length': attributes.sleeveLength,
      Neckline: attributes.neckline,
      Occasion: attributes.occasion,
      Season: attributes.season,
      Theme: attributes.theme,
      Vintage: attributes.vintage ? 'Yes' : 'No',
      'Vintage Era': attributes.vintageEra,
      'Country/Region of Manufacture': attributes.countryOfManufacture,
      Condition: attributes.conditionLabel,
    };

    return fieldMap[fieldName] || '';
  }

  /**
   * Find closest matching value from allowed values
   */
  private findClosestMatch(value: string, allowedValues: string[]): string {
    if (!value) return allowedValues[0] || '';

    const lowerValue = value.toLowerCase();
    const match = allowedValues.find((v) => v.toLowerCase().includes(lowerValue));

    return match || allowedValues[0] || '';
  }

  /**
   * Save measurements to database
   */
  private async saveMeasurements(
    listingId: string,
    measurements: ClothingMeasurements,
  ): Promise<void> {
    if (!measurements || Object.keys(measurements).length === 0) {
      return;
    }

    const measurementRecord = this.measurementsRepo.create({
      listingId,
      unit: measurements.unit === 'CM' ? MeasurementUnit.CENTIMETERS : MeasurementUnit.INCHES,
      chest: measurements.chest,
      waist: measurements.waist,
      hips: measurements.hips,
      length: measurements.length,
      inseam: measurements.inseam,
      sleeve: measurements.sleeve,
      shoulders: measurements.shoulders,
      bust: measurements.bust,
      rise: measurements.rise,
      hem: measurements.hem,
    });

    await this.measurementsRepo.save(measurementRecord);
  }

  /**
   * Save extra clothing attributes to JSONB fields for rich UI display
   */
  private async saveExtraAttributesToListing(
    listingId: string,
    attributes: ClothingAttributes,
  ): Promise<void> {
    const listing = await this.listingRepo.findOne({ where: { id: listingId } });
    if (!listing) {
      this.logger.warn(`Listing ${listingId} not found for saving extra attributes`);
      return;
    }

    // Build extra item specifics for fields not in standard columns
    const extraItemSpecifics = [];
    if (attributes.sleeveLength) {
      extraItemSpecifics.push({ name: 'Sleeve Length', value: attributes.sleeveLength });
    }
    if (attributes.neckline) {
      extraItemSpecifics.push({ name: 'Neckline', value: attributes.neckline });
    }
    if (attributes.occasion) {
      extraItemSpecifics.push({ name: 'Occasion', value: attributes.occasion });
    }
    if (attributes.season) {
      extraItemSpecifics.push({ name: 'Season', value: attributes.season });
    }
    if (attributes.theme) {
      extraItemSpecifics.push({ name: 'Theme', value: attributes.theme });
    }
    if (attributes.vintage) {
      extraItemSpecifics.push({ name: 'Vintage', value: 'Yes' });
      if (attributes.vintageEra) {
        extraItemSpecifics.push({ name: 'Vintage Era', value: attributes.vintageEra });
      }
    }
    if (attributes.countryOfManufacture) {
      extraItemSpecifics.push({ name: 'Country/Region of Manufacture', value: attributes.countryOfManufacture });
    }

    // Save clothing measurements to JSONB for easy frontend access
    const clothingMeasurements = {
      chest: attributes.measurements.chest,
      waist: attributes.measurements.waist,
      hips: attributes.measurements.hips,
      length: attributes.measurements.length,
      inseam: attributes.measurements.inseam,
      sleeve: attributes.measurements.sleeve,
      shoulders: attributes.measurements.shoulders,
      bust: attributes.measurements.bust,
      rise: attributes.measurements.rise,
      hem: attributes.measurements.hem,
      unit: attributes.measurements.unit,
    };

    // Save batch metadata
    const batchMetadata = {
      extractedAt: new Date().toISOString(),
      productType: attributes.productType,
      conditionCode: attributes.condition,
      conditionLabel: attributes.conditionLabel,
      defects: attributes.defects,
      vintage: attributes.vintage,
      vintageEra: attributes.vintageEra,
    };

    // Update listing with JSONB data
    await this.listingRepo.update(listingId, {
      extraItemSpecifics: extraItemSpecifics.length > 0 ? extraItemSpecifics : null as any,
      clothingMeasurements: clothingMeasurements as any,
      batchMetadata: batchMetadata as any,
    });

    this.logger.log(`Saved extra clothing attributes to JSONB for listing ${listingId}`);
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

    if (missing.length > 0) {
      this.logger.warn(`Missing required fields for listing ${listingId}: ${missing.join(', ')}`);
    }

    return missing;
  }

  /**
   * Generate SEO-optimized title for clothing
   */
  generateClothingTitle(attributes: ClothingAttributes): string {
    const parts: string[] = [];

    if (attributes.brand && attributes.brand !== 'Unbranded') {
      parts.push(attributes.brand);
    }

    parts.push(attributes.productType);

    if (attributes.size && attributes.size !== 'Unknown') {
      parts.push(`Size ${attributes.size}`);
    }

    if (attributes.color.length > 0) {
      parts.push(attributes.color[0]);
    }

    if (attributes.style && attributes.style !== 'Casual') {
      parts.push(attributes.style);
    }

    return parts.join(' ').substring(0, 80);
  }

  /**
   * Generate clothing description with measurements and flaws
   */
  generateClothingDescription(attributes: ClothingAttributes): string {
    let description = `<h2>${attributes.productType}</h2>\n\n`;

    // Overview section
    description += `<h3>Overview</h3>\n`;
    description += `<ul>\n`;
    description += `<li><strong>Brand:</strong> ${attributes.brand}</li>\n`;
    description += `<li><strong>Size:</strong> ${attributes.size} (${attributes.sizeType})</li>\n`;
    description += `<li><strong>Material:</strong> ${attributes.material.join(', ')}</li>\n`;
    description += `<li><strong>Color:</strong> ${attributes.color.join(', ')}</li>\n`;
    description += `<li><strong>Pattern:</strong> ${attributes.pattern}</li>\n`;
    description += `<li><strong>Style:</strong> ${attributes.style}</li>\n`;
    description += `</ul>\n\n`;

    // Condition section
    description += `<h3>Condition</h3>\n`;
    description += `<p>${this.formatCondition(attributes.condition)}</p>\n`;

    if (attributes.defects.length > 0) {
      description += `<p><strong>Please note the following:</strong></p>\n`;
      description += `<ul>\n`;
      attributes.defects.forEach((defect) => {
        description += `<li>${defect}</li>\n`;
      });
      description += `</ul>\n`;
    }

    // Measurements section
    if (attributes.measurements && Object.keys(attributes.measurements).length > 1) {
      description += `\n<h3>Measurements (${attributes.measurements.unit || 'INCHES'})</h3>\n`;
      description += `<ul>\n`;

      const measurements = attributes.measurements;
      if (measurements.chest) description += `<li>Chest: ${measurements.chest}"</li>\n`;
      if (measurements.waist) description += `<li>Waist: ${measurements.waist}"</li>\n`;
      if (measurements.hips) description += `<li>Hips: ${measurements.hips}"</li>\n`;
      if (measurements.length) description += `<li>Length: ${measurements.length}"</li>\n`;
      if (measurements.inseam) description += `<li>Inseam: ${measurements.inseam}"</li>\n`;
      if (measurements.sleeve) description += `<li>Sleeve: ${measurements.sleeve}"</li>\n`;

      description += `</ul>\n`;
    }

    return description;
  }

  private formatCondition(condition: string): string {
    const conditionMap: Record<string, string> = {
      NEW: 'Brand new with tags',
      LIKE_NEW: 'Like new, gently worn',
      USED_EXCELLENT: 'Pre-owned, excellent condition',
      USED_GOOD: 'Pre-owned, good condition with normal wear',
      USED_ACCEPTABLE: 'Pre-owned, acceptable condition with visible wear',
    };

    return conditionMap[condition] || 'Pre-owned';
  }
}
