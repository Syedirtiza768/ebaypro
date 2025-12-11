/**
 * Batch Listings Service v2
 * 
 * Handles AI-powered batch listing creation for:
 * - Motor Parts (eBay Motors)
 * - Thrift Clothing (Fashion/Clothing)
 * 
 * This service extends existing functionality without breaking current flows.
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import OpenAI from 'openai';
import { v4 as uuidv4 } from 'uuid';
import {
  BatchAnalysisRequestDto,
  BatchAnalysisResponseDto,
  CreateBatchListingsDto,
} from './dto/batch-listings-v2.dto';
import { ThriftClothingItem } from './types/thrift-clothing-batch.types';
import { MotorPartItem } from './types/motor-part-batch.types';
import { CONDITION_MAP } from './types/batch-listing-shared.types';
import { Listing, ListingStatus } from '../listings/listing.entity';
import { CreateListingDto } from '../listings/dto/create-listing.dto';
import { VerticalType } from '../../common/enums/vertical-type.enum';
import { ListingFormat } from '../../common/enums/ebay-motors.enum';

@Injectable()
export class BatchListingsServiceV2 {
  private readonly logger = new Logger(BatchListingsServiceV2.name);
  private openai: OpenAI;

  constructor(
    private configService: ConfigService,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
  ) {
    this.openai = new OpenAI({
      apiKey: this.configService.get('OPENAI_API_KEY'),
    });
  }

  /**
   * Analyze images and return structured batch items
   */
  async analyzeBatch(
    request: BatchAnalysisRequestDto,
  ): Promise<BatchAnalysisResponseDto> {
    const startTime = Date.now();
    const { images, batch_type, notes } = request;

    this.logger.log(
      `Analyzing batch: ${batch_type}, ${images.length} image(s)`,
    );

    try {
      if (batch_type === 'thrift_clothes') {
        const items = await this.analyzeThriftClothing(images, notes);
        return {
          batch_type: 'thrift_clothes',
          items,
          processing_time_ms: Date.now() - startTime,
          items_count: items.length,
        };
      } else {
        const items = await this.analyzeMotorParts(images, notes);
        return {
          batch_type: 'motor_parts',
          items,
          processing_time_ms: Date.now() - startTime,
          items_count: items.length,
        };
      }
    } catch (error) {
      this.logger.error('Batch analysis failed:', error);
      throw error;
    }
  }

  /**
   * Analyze images as thrift clothing items
   */
  private async analyzeThriftClothing(
    images: string[],
    notes?: string,
  ): Promise<ThriftClothingItem[]> {
    const prompt = this.buildThriftClothingPrompt(notes);

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: prompt,
      },
      {
        role: 'user',
        content: [
          ...images.map((imageUrl) => ({
            type: 'image_url' as const,
            image_url: {
              url: imageUrl,
              detail: 'high' as const,
            },
          })),
          {
            type: 'text' as const,
            text: notes
              ? `Additional seller notes: ${notes}\n\nAnalyze all images and return an array of clothing items found.`
              : 'Analyze all images and return an array of clothing items found.',
          },
        ],
      },
    ];

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4.1',
      messages,
      max_tokens: 4000,
      temperature: 0.2,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('OpenAI returned empty response');
    }

    const parsed = JSON.parse(content);
    const items: ThriftClothingItem[] = Array.isArray(parsed.items)
      ? parsed.items
      : [parsed];

    // Assign IDs and normalize
    return items.map((item) => ({
      ...item,
      id: item.id || uuidv4(),
      extra_item_specifics: item.extra_item_specifics || [],
      defects: item.defects || [],
    }));
  }

  /**
   * Analyze images as motor parts
   */
  private async analyzeMotorParts(
    images: string[],
    notes?: string,
  ): Promise<MotorPartItem[]> {
    const prompt = this.buildMotorPartsPrompt(notes);

    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      {
        role: 'system',
        content: prompt,
      },
      {
        role: 'user',
        content: [
          ...images.map((imageUrl) => ({
            type: 'image_url' as const,
            image_url: {
              url: imageUrl,
              detail: 'high' as const,
            },
          })),
          {
            type: 'text' as const,
            text: notes
              ? `Additional seller notes: ${notes}\n\nAnalyze all images and return an array of motor parts found.`
              : 'Analyze all images and return an array of motor parts found.',
          },
        ],
      },
    ];

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4.1',
      messages,
      max_tokens: 4000,
      temperature: 0.2,
      response_format: { type: 'json_object' },
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('OpenAI returned empty response');
    }

    const parsed = JSON.parse(content);
    const items: MotorPartItem[] = Array.isArray(parsed.items)
      ? parsed.items
      : [parsed];

    // Assign IDs and normalize
    return items.map((item) => ({
      ...item,
      id: item.id || uuidv4(),
      compatible_vehicles: item.compatible_vehicles || [],
      extra_item_specifics: item.extra_item_specifics || [],
      defects: item.defects || [],
    }));
  }

  /**
   * Build thrift clothing analysis prompt
   */
  private buildThriftClothingPrompt(notes?: string): string {
    return `You are an expert vintage and thrift clothing analyst specializing in eBay-compliant listings.
Analyze the input clothing image(s) and extract ALL required information accurately.

Return ONLY a JSON object with this structure:

{
  "items": [
    {
      "brand": "",
      "size_type": "Regular|Petite|Plus|Big & Tall|Maternity|Juniors",
      "size": "XXS|XS|S|M|L|XL|XXL|XXXL|4XL|5XL",
      "color": "Black|White|Gray|Blue|Red|Green|Yellow|Orange|Purple|Pink",
      "department": "Men|Women|Unisex|Boys|Girls",
      
      "ebay_category_id": "",
      "ebay_category_path": "",
      "product_type": "T-Shirt|Jeans|Dress|etc",
      
      "style": "Casual|Formal|Vintage|etc",
      "material": "Cotton|Polyester|etc",
      "fabric_type": "",
      "fit_type": "Regular|Slim|Relaxed|etc",
      "sleeve_length": "Short Sleeve|Long Sleeve|etc",
      "neckline": "Crew Neck|V-Neck|etc",
      "pattern": "Solid|Striped|etc",
      "closure": "Button|Zip|etc",
      "rise": "High|Mid|Low",
      "garment_care": "Machine Wash|Hand Wash|etc",
      "features": [],
      "accents": [],
      "theme": "",
      "character": "",
      "performance_activity": "",
      "product_line": "",
      "season": "Spring|Summer|Fall|Winter|All Seasons",
      "occasion": "Casual|Business|Party|etc",
      "vintage": "Yes|No",
      "era": "",
      "handmade": "Yes|No",
      "personalization": "Yes|No",
      "personalized": "Yes|No",
      "signed": "Yes|No",
      "signed_by": "",
      "country_region_of_manufacture": "",
      "country_of_origin": "",
      
      "condition": {
        "condition_code": "1000|1500|1750|2750|3000|4000|5000",
        "condition_label": "New with tags|Pre-owned|etc"
      },
      
      "measurements": {
        "chest_bust": "",
        "length": "",
        "shoulder_width": "",
        "sleeve_length": "",
        "waist": "",
        "inseam": "",
        "rise_measurement": "",
        "hip": ""
      },
      
      "set_includes": [],
      "bundle_description": "",
      "custom_bundle": "Yes|No",
      
      "defects": [],
      "notes": "",
      
      "extra_item_specifics": []
    }
  ]
}

Condition codes:
1000 = New with tags
1500 = New without tags
1750 = New with defects
2750 = Like New
3000 = Pre-owned
4000 = Good
5000 = Acceptable

Return one item per distinct garment visible in the images.`;
  }

  /**
   * Build motor parts analysis prompt
   */
  private buildMotorPartsPrompt(notes?: string): string {
    return `You are an expert eBay Motors parts analyst with web search capabilities.
Analyze the motor part image(s) and extract ALL required information accurately.

Return ONLY a JSON object with this structure:

{
  "items": [
    {
      "brand": "",
      "manufacturer": "",
      "mpn": "",
      "oem_part_number": "",
      "other_part_numbers": [],
      "interchange_part_number": "",
      "universal_fitment": "Yes|No",
      "classic_part": "Yes|No",
      "performance_part": "Yes|No",
      "vintage_part": "Yes|No",
      "oe_spec_or_aftermarket": "OE|Aftermarket|Unknown",
      
      "ebay_category_id": "",
      "ebay_category_path": "",
      "part_category": "Suspension|Brakes|Engine|etc",
      "part_subcategory": "",
      "part_type": "",
      
      "placement_on_vehicle": "Front|Rear|Left|Right|etc",
      "compatible_vehicles": [
        {
          "year_from": 2008,
          "year_to": 2013,
          "make": "Honda",
          "model": "Accord",
          "submodel": "",
          "engine": "2.4L I4",
          "body_type": "Sedan",
          "notes": ""
        }
      ],
      "years_compatible_text": "",
      
      "material": "Steel|Aluminum|Plastic|etc",
      "finish": "Painted|Chrome|etc",
      "color": "",
      "surface_finish": "",
      "items_included": [],
      "number_of_pieces": 1,
      "mounting_style": "Bolt-On|Weld-On|etc",
      "mounting_hardware_included": "Yes|No",
      "voltage": "",
      "amperage": "",
      "wattage": "",
      "engine_code": "",
      "engine_size": "",
      "fuel_type": "Petrol|Diesel|etc",
      "transmission_type": "Manual|Automatic|etc",
      "drive_type": "FWD|RWD|AWD|4WD",
      
      "manufacturer_warranty": "",
      "seller_warranty": "",
      "returns_accepted": "Yes|No",
      
      "condition": {
        "condition_code": "1000|1500|1750|2750|3000|4000|5000",
        "condition_label": "New|Pre-owned|etc"
      },
      
      "defects": [],
      "notes": "",
      
      "country_region_of_manufacture": "",
      
      "extra_item_specifics": []
    }
  ]
}

Condition codes:
1000 = New with tags
1500 = New without tags
1750 = New with defects
2750 = Like New
3000 = Pre-owned
4000 = Good
5000 = Acceptable

Use web search when needed to identify parts. Return one item per distinct part visible.`;
  }

  /**
   * Create listings from analyzed batch items
   */
  async createBatchListings(userId: string, request: CreateBatchListingsDto) {
    const { batch_type, items, batch_name } = request;
    const created: Listing[] = [];
    const failed: Array<{ index: number; error: string }> = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const item = items[i];
        let listingData: Partial<Listing>;

        if (batch_type === 'thrift_clothes') {
          listingData = this.convertThriftItemToListing(item as ThriftClothingItem);
        } else {
          listingData = this.convertMotorPartToListing(item as MotorPartItem);
        }

        const listing = this.listingsRepository.create({
          ...listingData,
          userId,
          status: ListingStatus.DRAFT,
          verticalType: batch_type === 'thrift_clothes' ? VerticalType.THRIFT_CLOTHES : VerticalType.MOTOR_PARTS,
        });

        const saved = await this.listingsRepository.save(listing);
        created.push(saved);
      } catch (error) {
        this.logger.error(`Failed to create listing ${i}:`, error);
        failed.push({
          index: i,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return {
      created: created.length,
      failed: failed.length,
      listings: created,
      errors: failed,
    };
  }

  /**
   * Convert ThriftClothingItem to Listing fields
   */
  private convertThriftItemToListing(item: ThriftClothingItem): Partial<Listing> {
    const conditionMap: Record<string, string> = {
      '1000': 'NEW',
      '1500': 'NEW',
      '1750': 'NEW',
      '2750': 'LIKE_NEW',
      '3000': 'USED_EXCELLENT',
      '4000': 'USED_GOOD',
      '5000': 'USED_ACCEPTABLE',
    };

    const title = `${item.brand} ${item.product_type || ''} ${item.size} ${item.color}`.trim().substring(0, 80);
    const description = item.notes || `${item.brand} ${item.product_type} - ${item.color}, Size: ${item.size}`;

    return {
      title,
      description,
      ebayCategoryId: item.ebay_category_id || '11450',
      listingFormat: ListingFormat.FIXED_PRICE,
      price: 0, // Will be set by user
      quantity: 1,
      condition: conditionMap[item.condition?.condition_code] as any || 'USED_GOOD',
      brand: item.brand,
      manufacturerPartNumber: item.brand,
    };
  }

  /**
   * Convert MotorPartItem to Listing fields
   */
  private convertMotorPartToListing(item: MotorPartItem): Partial<Listing> {
    const conditionMap: Record<string, string> = {
      '1000': 'NEW',
      '1500': 'NEW',
      '2000': 'NEW',
      '2500': 'NEW',
      '2750': 'LIKE_NEW',
      '3000': 'USED_EXCELLENT',
      '4000': 'USED_GOOD',
      '5000': 'FOR_PARTS',
      '7000': 'FOR_PARTS',
    };

    const title = `${item.brand} ${item.part_type} ${item.mpn}`.trim().substring(0, 80);
    const description = item.notes || `${item.brand} ${item.part_type} - MPN: ${item.mpn}`;

    return {
      title,
      description,
      ebayCategoryId: item.ebay_category_id || '33591',
      listingFormat: ListingFormat.FIXED_PRICE,
      price: 0, // Will be set by user
      quantity: 1,
      condition: conditionMap[item.condition?.condition_code] as any || 'USED_GOOD',
      brand: item.manufacturer || item.brand,
      manufacturerPartNumber: item.mpn,
    };
  }
}
