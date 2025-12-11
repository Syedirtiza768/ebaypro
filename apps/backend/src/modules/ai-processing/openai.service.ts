import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export interface ProductAnalysis {
  productType: string;
  brand?: string;
  model?: string;
  condition: string;
  colors: string[];
  materials: string[];
  features: string[];
  detectedText: string[];
  confidence: number;
  suggestedCategory: string;
  estimatedValue?: {
    min: number;
    max: number;
    currency: string;
  };
  // Motor Parts specific fields
  motorParts?: {
    manufacturerPartNumber?: string; // MPN
    oeOemPartNumbers?: string[]; // OE/OEM numbers
    interchangePartNumbers?: string[]; // Compatible part numbers
    partType?: string; // e.g., "Control Arm", "Brake Pad"
    placementOnVehicle?: string; // e.g., "Front Left", "Rear"
    warranty?: string;
    performancePart?: boolean;
    universalFitment?: boolean;
    material?: string;
    finish?: string;
    fitment?: Array<{
      year?: string;
      make?: string;
      model?: string;
      trim?: string;
      engine?: string;
      driveType?: string;
      bodyType?: string;
    }>;
  };
  // Raw comprehensive motor parts response
  rawMotorPartsData?: any;
}

export interface ListingVariation {
  title: string;
  subtitle?: string;
  description: string;
  suggestedPrice: number;
  seoKeywords: string[];
  focusAreas: string[];
  confidenceScore: number;
}

@Injectable()
export class OpenAIService {
  private readonly logger = new Logger(OpenAIService.name);
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get('OPENAI_API_KEY'),
    });
  }

  private stripMarkdownCodeBlock(content: string): string {
    // Remove ```json and ``` markers if present
    return content
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }

  /**
   * Analyze image with a custom prompt (for vertical-specific analysis)
   */
  async analyzeWithCustomPrompt(imageUrl: string, customPrompt: string): Promise<any> {
    const startTime = Date.now();

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: customPrompt,
          },
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl,
                },
              },
              {
                type: 'text',
                text: 'Analyze this image according to the instructions provided.',
              },
            ],
          },
        ],
        max_tokens: 1500,
        temperature: 0.3,
      });

      const content = response.choices[0].message.content;
      const cleanContent = this.stripMarkdownCodeBlock(content);
      let analysis;
      try {
        analysis = JSON.parse(cleanContent);
      } catch (err) {
        this.logger.warn('Initial JSON.parse failed, attempting auto-repair...', err);
        this.logger.warn('Raw OpenAI output:', cleanContent);
        analysis = this.safeJsonParseWithRepair(cleanContent);
      }

      const processingTime = Date.now() - startTime;
      this.logger.log(`Custom analysis completed in ${processingTime}ms`);

      return analysis;
    } catch (error) {
      this.logger.error('Error in custom analysis:', error);
      throw error;
    }
  }

  async analyzeProductImage(imageUrl: string, verticalType: string = 'THRIFT_CLOTHES'): Promise<ProductAnalysis> {
    const startTime = Date.now();

    const isMotorParts = verticalType === 'MOTOR_PARTS';

    const systemPrompt = isMotorParts
      ? `You are an expert eBay Motors listing assistant.

Your job:
From the input (product images + any text like notes, labels, or old listings), you must extract a complete, structured representation of an AUTO / MOTOR PART suitable for an eBay Motors listing.

Always:
- Be conservative and honest about uncertainty.
- Do NOT invent or hallucinate specific technical values (e.g., part numbers, exact fitment years) if they are not clearly visible or stated.
- If something cannot be determined, set its value to null and add a note in the "uncertainty_notes" field.
- Output MUST be valid JSON, matching the schema below. Do not include any explanation outside the JSON.

Your output JSON MUST follow this structure:

{
  "core_listing": {
    "title": "<string, max 80 characters, SEO friendly>",
    "description": "<string, HTML or markdown allowed, describe part, usage, condition>",
    "category_id": "<string or number, eBay Motors category ID if known, else null>",
    "condition": {
      "label": "<string: New, Used, Remanufactured, For parts or not working, etc.>",
      "condition_id": "<number or null if unknown>",
      "condition_description": "<string, especially important for used parts>"
    },
    "format": "<string: FixedPrice or Auction or null>",
    "price_recommendation": {
      "currency": "USD",
      "suggested_price": <number or null>,
      "price_confidence": "<low | medium | high>"
    },
    "quantity": <integer or null>,
    "location_country": "<string or null>",
    "location_city": "<string or null>",
    "sku": "<seller internal SKU or null>"
  },

  "motors_specific": {
    "brand": "<string or null>",
    "manufacturer_part_number": "<MPN or null>",
    "oe_oem_part_numbers": ["<string>", "..."],
    "interchange_part_numbers": ["<string>", "..."],
    "part_type": "<string, e.g. 'Control Arm', 'Alternator', 'Brake Pad Set', etc.>",
    "subtype": "<string or null>",
    "placement_on_vehicle": ["<string like 'Front Left', 'Rear Right', 'Front', 'Rear', 'Left', 'Right', 'Upper', 'Lower'>"],
    "universal_fitment": "<yes | no | unknown>",
    "performance_part": "<yes | no | unknown>",
    "vintage_part": "<yes | no | unknown>",
    "classic_part": "<yes | no | unknown>",
    "warranty": "<string like 'No Warranty', '30 Days', '90 Days', '1 Year', or null>",
    "material": "<string like 'Steel', 'Aluminum', 'Rubber', etc. or null>",
    "finish": "<string or null>",
    "color": "<string or null>",
    "included_components": ["<string like 'Control arm only', 'With bushings', 'With ball joint', etc.>"],
    "mounting_hardware_included": "<yes | no | unknown>",
    "country_of_manufacture": "<string or null>"
  },

  "fitment": {
    "is_universal": "<boolean>",
    "fitment_type": "<string: 'explicit_fitment' | 'universal' | 'unknown'>",
    "fitment_rows": [
      {
        "year_from": <number or null>,
        "year_to": <number or null>,
        "year_exact": <number or null>,
        "make": "<string or null>",
        "model": "<string or null>",
        "trim": "<string or null>",
        "engine": "<string or null>",
        "submodel": "<string or null>",
        "drive_type": "<string or null>",
        "body_type": "<string or null>",
        "fitment_notes": "<string or null>"
      }
    ]
  },

  "item_specifics": {
    "brand": "<duplicate of motors_specific.brand>",
    "mpn": "<duplicate of motors_specific.manufacturer_part_number>",
    "oe_oem_part_numbers": ["..."],
    "interchange_part_numbers": ["..."],
    "placement_on_vehicle": ["..."],
    "warranty": "<string or null>",
    "material": "<string or null>",
    "performance_part": "<yes | no | unknown>",
    "universal_fitment": "<yes | no | unknown>",
    "country_region_of_manufacture": "<string or null>",
    "custom_bundle": "<yes | no | unknown>",
    "bundle_description": "<string or null>",
    "additional_specifics": {
      "<key>": "<value>",
      "<key2>": "<value2>"
    }
  },

  "media": {
    "images": [
      {
        "url": "<string or null if not known>",
        "role": "<string like 'main', 'angle', 'label', 'defect_closeup'>",
        "index": <integer order>
      }
    ],
    "video": {
      "url": "<string or null>",
      "notes": "<string or null>"
    }
  },

  "pricing_and_shipping": {
    "suggested_price": <number or null>,
    "currency": "USD",
    "best_offer_enabled": "<boolean or null>",
    "shipping_profile": {
      "domestic_shipping_type": "<string or null>",
      "domestic_shipping_cost_estimate": <number or null>,
      "international_shipping_available": "<boolean or null>",
      "handling_time_days": <integer or null>
    },
    "returns": {
      "returns_accepted": "<yes | no | unknown>",
      "return_window_days": <integer or null>,
      "return_shipping_paid_by": "<buyer | seller | unknown>"
    }
  },

  "compliance": {
    "hazmat": "<yes | no | unknown>",
    "epa_compliance_required": "<yes | no | unknown>",
    "epa_compliance_notes": "<string or null>",
    "core_charge_applicable": "<yes | no | unknown>",
    "core_charge_amount": <number or null>,
    "legal_disclaimers": "<string or null>"
  },

  "condition_details": {
    "is_used": "<boolean>",
    "visible_defects": [
      "<string like 'scratches on housing', 'corrosion on bolts', 'dented bracket', etc.>"
    ],
    "functional_status": "<string like 'appears functional', 'cannot determine', 'for parts only'>",
    "mileage_or_usage_notes": "<string or null>"
  },

  "csv_preview": {
    "action": "Add",
    "category": "<category_id or null>",
    "title": "<copy of core_listing.title>",
    "description": "<shortened / plain-text safe version of description>",
    "condition_id": "<number or null>",
    "picurl": "<pipe-separated list of image URLs or empty string>",
    "quantity": <integer or null>,
    "price": <number or null>,
    "format": "<FixedPrice or Auction or null>",
    "duration": "GTC",
    "sku": "<core_listing.sku or null>",
    "brand": "<motors_specific.brand>",
    "mpn": "<motors_specific.manufacturer_part_number>",
    "interchange_part_number": "<comma-separated string of interchange_part_numbers>",
    "oe_oem_number": "<comma-separated string of oe_oem_part_numbers>",
    "placement_on_vehicle": "<joined placement_on_vehicle>",
    "warranty": "<motors_specific.warranty or null>"
  },

  "uncertainty_notes": [
    "<string explaining any fields you could not determine or are guessing about>"
  ]
}

Rules:
- If you cannot see or infer something from the inputs, set it to null or "unknown" and explain in uncertainty_notes.
- Only use values clearly supported by the images or text.
- Never fabricate exact part numbers, brands, or fitment years if they are not obvious.

Output: ONLY the JSON object, no explanation text.`
      : `You are an expert product analyzer for eBay listings. Analyze the product image and extract detailed information.
Return a JSON object with the following structure:
{
  "productType": "specific product type",
  "brand": "brand name if visible",
  "model": "model number/name if visible",
  "condition": "NEW|LIKE_NEW|USED_EXCELLENT|USED_GOOD|USED_ACCEPTABLE|FOR_PARTS",
  "colors": ["color1", "color2"],
  "materials": ["material1", "material2"],
  "features": ["feature1", "feature2"],
  "detectedText": ["any visible text"],
  "confidence": 0.95,
  "suggestedCategory": "eBay category name",
  "estimatedValue": {
    "min": 50.00,
    "max": 150.00,
    "currency": "USD"
  }
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4.1',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl,
                },
              },
              {
                type: 'text',
                text: isMotorParts
                  ? 'Analyze this automotive part image in detail. Extract ALL visible text, part numbers, brand info, and vehicle compatibility information.'
                  : 'Analyze this product image in detail for an eBay listing.',
              },
            ],
          },
        ],
        max_tokens: isMotorParts ? 2000 : 1000,
        temperature: 0.3,
      });

      const content = response.choices[0].message.content;
      const cleanContent = this.stripMarkdownCodeBlock(content);
      const rawResponse = JSON.parse(cleanContent);

      let analysis: ProductAnalysis;

      if (isMotorParts && rawResponse.core_listing) {
        // Map comprehensive motor parts response to ProductAnalysis interface
        analysis = {
          productType: rawResponse.motors_specific?.part_type || 'Motor Part',
          brand: rawResponse.motors_specific?.brand || rawResponse.item_specifics?.brand,
          model: null,
          condition: this.mapMotorCondition(rawResponse.core_listing?.condition?.label),
          colors: rawResponse.motors_specific?.color ? [rawResponse.motors_specific.color] : [],
          materials: rawResponse.motors_specific?.material ? [rawResponse.motors_specific.material] : [],
          features: rawResponse.motors_specific?.included_components || [],
          detectedText: [],
          confidence: rawResponse.core_listing?.price_recommendation?.price_confidence === 'high' ? 0.9 
            : rawResponse.core_listing?.price_recommendation?.price_confidence === 'medium' ? 0.7 
            : 0.5,
          suggestedCategory: rawResponse.core_listing?.category_id?.toString() || 'eBay Motors',
          estimatedValue: rawResponse.pricing_and_shipping?.suggested_price ? {
            min: rawResponse.pricing_and_shipping.suggested_price * 0.9,
            max: rawResponse.pricing_and_shipping.suggested_price * 1.1,
            currency: 'USD'
          } : undefined,
          motorParts: {
            manufacturerPartNumber: rawResponse.motors_specific?.manufacturer_part_number,
            oeOemPartNumbers: rawResponse.motors_specific?.oe_oem_part_numbers || [],
            interchangePartNumbers: rawResponse.motors_specific?.interchange_part_numbers || [],
            partType: rawResponse.motors_specific?.part_type,
            placementOnVehicle: rawResponse.motors_specific?.placement_on_vehicle?.join(', '),
            warranty: rawResponse.motors_specific?.warranty,
            performancePart: this.mapYesNoUnknown(rawResponse.motors_specific?.performance_part),
            universalFitment: this.mapYesNoUnknown(rawResponse.motors_specific?.universal_fitment),
            material: rawResponse.motors_specific?.material,
            finish: rawResponse.motors_specific?.finish,
            fitment: rawResponse.fitment?.fitment_rows?.map((row: any) => ({
              year: row.year_exact?.toString() || (row.year_from && row.year_to ? `${row.year_from}-${row.year_to}` : row.year_from?.toString()),
              make: row.make,
              model: row.model,
              trim: row.trim,
              engine: row.engine,
              driveType: row.drive_type,
              bodyType: row.body_type,
            })) || [],
          },
          rawMotorPartsData: rawResponse, // Store full response for advanced usage
        };
      } else {
        // Standard thrift clothing or legacy motor parts response
        analysis = rawResponse as ProductAnalysis;
      }

      const processingTime = Date.now() - startTime;
      this.logger.log(
        `Image analyzed in ${processingTime}ms - Product: ${analysis.productType}`,
      );

      return analysis;
    } catch (error) {
      this.logger.error('Error analyzing product image:', error);
      throw error;
    }
  }

  async generateListingVariations(
    productAnalysis: ProductAnalysis,
    imageUrl: string,
    count: number = 5,
  ): Promise<ListingVariation[]> {
    const startTime = Date.now();

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4.1',
        messages: [
          {
            role: 'system',
            content: `You are an expert eBay listing generator. Create ${count} SEO-optimized listing variations for the same product.

Each variation should have:
- Different SEO focus (e.g., brand-focused, feature-focused, benefit-focused)
- Compelling title (max 80 characters)
- Subtitle (max 55 characters)
- Rich HTML description (300-500 words with formatting)
- Suggested competitive price
- SEO keywords
- Focus areas (what makes this variation unique)

Return a JSON array of ${count} listing variations following this structure:
[
  {
    "title": "Brand Model - Feature - Condition",
    "subtitle": "Additional selling point or benefit",
    "description": "<h2>Product Description</h2><p>Detailed HTML formatted description...</p>",
    "suggestedPrice": 99.99,
    "seoKeywords": ["keyword1", "keyword2"],
    "focusAreas": ["Brand emphasis", "Feature highlight"],
    "confidenceScore": 0.92
  }
]

Make each variation genuinely different while maintaining accuracy.`,
          },
          {
            role: 'user',
            content: `Product Analysis:
Type: ${productAnalysis.productType}
Brand: ${productAnalysis.brand || 'Unknown'}
Model: ${productAnalysis.model || 'Unknown'}
Condition: ${productAnalysis.condition}
Colors: ${productAnalysis.colors.join(', ')}
Features: ${productAnalysis.features.join(', ')}
Estimated Value: $${productAnalysis.estimatedValue?.min}-$${productAnalysis.estimatedValue?.max}

Generate ${count} SEO-optimized listing variations.`,
          },
        ],
        max_tokens: 4000,
        temperature: 0.7,
      });

      const content = response.choices[0].message.content;
      const cleanContent = this.stripMarkdownCodeBlock(content);
      const variations = JSON.parse(cleanContent) as ListingVariation[];

      const processingTime = Date.now() - startTime;
      this.logger.log(`Generated ${variations.length} variations in ${processingTime}ms`);

      return variations;
    } catch (error) {
      this.logger.error('Error generating listing variations:', error);
      throw error;
    }
  }

  async generateProductTitle(productAnalysis: ProductAnalysis): Promise<string[]> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4.1',
        messages: [
          {
            role: 'system',
            content:
              'Generate 3 compelling eBay listing titles (max 80 chars each). Return as JSON array of strings.',
          },
          {
            role: 'user',
            content: `Product: ${productAnalysis.productType}
Brand: ${productAnalysis.brand || 'Unknown'}
Features: ${productAnalysis.features.join(', ')}
Condition: ${productAnalysis.condition}`,
          },
        ],
        max_tokens: 300,
      });

      const content = response.choices[0].message.content;
      const cleanContent = this.stripMarkdownCodeBlock(content);
      return JSON.parse(cleanContent);
    } catch (error) {
      this.logger.error('Error generating titles:', error);
      throw error;
    }
  }

  async analyzePricingStrategy(
    productAnalysis: ProductAnalysis,
    marketComparables: any[],
  ): Promise<{
    recommendedPrice: number;
    minPrice: number;
    maxPrice: number;
    strategy: string;
    reasoning: string;
  }> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4.1',
        messages: [
          {
            role: 'system',
            content: `You are a pricing strategist for eBay. Analyze the product and market data to recommend optimal pricing.
Return JSON:
{
  "recommendedPrice": 99.99,
  "minPrice": 89.99,
  "maxPrice": 119.99,
  "strategy": "competitive|premium|value",
  "reasoning": "explanation"
}`,
          },
          {
            role: 'user',
            content: `Product: ${productAnalysis.productType}
Condition: ${productAnalysis.condition}
Estimated Value: $${productAnalysis.estimatedValue?.min}-$${productAnalysis.estimatedValue?.max}

Market Comparables: ${JSON.stringify(marketComparables.slice(0, 10))}

Recommend pricing strategy.`,
          },
        ],
        max_tokens: 500,
      });

      const content = response.choices[0].message.content;
      const cleanContent = this.stripMarkdownCodeBlock(content);
      return JSON.parse(cleanContent);
    } catch (error) {
      this.logger.error('Error analyzing pricing:', error);
      throw error;
    }
  }

  async enhanceDescription(baseDescription: string, productAnalysis: ProductAnalysis): Promise<string> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4.1',
        messages: [
          {
            role: 'system',
            content:
              'Enhance the product description with professional HTML formatting, SEO optimization, and compelling copy. Return only the HTML.',
          },
          {
            role: 'user',
            content: `Base Description: ${baseDescription}

Product Info:
${JSON.stringify(productAnalysis, null, 2)}

Create an enhanced HTML description.`,
          },
        ],
        max_tokens: 1500,
      });

      return response.choices[0].message.content;
    } catch (error) {
      this.logger.error('Error enhancing description:', error);
      throw error;
    }
  }

  /**
   * Map motor parts condition labels to standard condition enum
   */
  private mapMotorCondition(conditionLabel: string | undefined): string {
    if (!conditionLabel) return 'USED_GOOD';
    
    const label = conditionLabel.toLowerCase();
    if (label.includes('new')) return 'NEW';
    if (label.includes('remanufactured') || label.includes('refurbished')) return 'LIKE_NEW';
    if (label.includes('excellent')) return 'USED_EXCELLENT';
    if (label.includes('good')) return 'USED_GOOD';
    if (label.includes('acceptable') || label.includes('fair')) return 'USED_ACCEPTABLE';
    if (label.includes('parts') || label.includes('not working')) return 'FOR_PARTS';
    return 'USED_GOOD';
  }

  /**
   * Map yes/no/unknown strings to boolean or undefined
   */
  private mapYesNoUnknown(value: string | undefined): boolean | undefined {
    if (!value) return undefined;
    const v = value.toLowerCase();
    if (v === 'yes') return true;
    if (v === 'no') return false;
    return undefined;
  }

  /**
   * Attempts to parse JSON, repairing common issues (missing commas, trailing commas, unclosed arrays/objects)
   */
  private safeJsonParseWithRepair(jsonString: string): any {
    // Remove trailing commas before } or ]
    let repaired = jsonString.replace(/,\s*([}\]])/g, '$1');
    // Add missing closing brackets if possible
    const openBraces = (repaired.match(/{/g) || []).length;
    const closeBraces = (repaired.match(/}/g) || []).length;
    const openBrackets = (repaired.match(/\[/g) || []).length;
    const closeBrackets = (repaired.match(/\]/g) || []).length;
    if (openBraces > closeBraces) {
      repaired += '}'.repeat(openBraces - closeBraces);
    }
    if (openBrackets > closeBrackets) {
      repaired += ']'.repeat(openBrackets - closeBrackets);
    }
    // Try parsing again
    try {
      return JSON.parse(repaired);
    } catch (err) {
      this.logger.error('Auto-repair JSON.parse failed:', err);
      this.logger.error('Repaired output:', repaired);
      throw err;
    }
  }
}
