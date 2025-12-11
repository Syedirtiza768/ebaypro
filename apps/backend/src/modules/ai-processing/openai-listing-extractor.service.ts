import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import {
  MOTOR_PARTS_EXTRACTION_SYSTEM_PROMPT,
  buildMotorPartsExtractionUserPrompt,
} from './prompts/motor-parts-extraction.prompt';
import {
  MotorListingExtractionResult,
  MotorPartsExtractionRequestDto,
} from './types/motor-parts-extraction.types';

/**
 * OpenAI Listing Extractor Service
 * 
 * Dedicated service for extracting comprehensive motor parts listing data
 * using OpenAI's vision + web search capabilities.
 * 
 * This service:
 * - Uses GPT-4o with vision and web search enabled
 * - Follows a fixed system prompt for consistency
 * - Returns structured JSON matching eBay Motors requirements
 * - Handles errors and invalid JSON gracefully
 */
@Injectable()
export class OpenAIListingExtractorService {
  private readonly logger = new Logger(OpenAIListingExtractorService.name);
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.configService.get('OPENAI_API_KEY'),
    });
  }

  /**
   * Extract comprehensive motor parts listing data from images and notes
   * 
   * @param params - Images (URLs), optional notes, optional SKU
   * @returns Structured motor parts listing data
   * @throws Error if OpenAI call fails or JSON is invalid
   */
  async extractMotorPartDetails(
    params: MotorPartsExtractionRequestDto,
  ): Promise<MotorListingExtractionResult> {
    const startTime = Date.now();
    const { images, notes, sku } = params;

    this.logger.log(
      `Extracting motor parts data for ${images.length} image(s)${notes ? ' with notes' : ''}`,
    );

    if (!images || images.length === 0) {
      throw new Error('At least one image URL is required for extraction');
    }

    try {
      // Build user prompt with notes
      const userPrompt = buildMotorPartsExtractionUserPrompt(notes);

      // Construct messages array with system prompt, user prompt, and images
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: MOTOR_PARTS_EXTRACTION_SYSTEM_PROMPT,
        },
        {
          role: 'user',
          content: [
            // Add all images first
            ...images.map((imageUrl) => ({
              type: 'image_url' as const,
              image_url: {
                url: imageUrl,
                detail: 'high' as const, // Use high detail for better extraction
              },
            })),
            // Then add text prompt
            {
              type: 'text' as const,
              text: userPrompt,
            },
          ],
        },
      ];

      // Call OpenAI with JSON mode enabled
      // Note: Web search capability depends on model and API configuration
      // For gpt-4o, web search may be enabled by default or via API settings
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4.1', // Use latest vision-capable model
        messages,
        max_tokens: 4000, // Increased for comprehensive response
        temperature: 0.2, // Low temperature for consistency
        response_format: { type: 'json_object' }, // Force JSON output
      });

      const content = response.choices[0].message.content;

      if (!content) {
        throw new Error('OpenAI returned empty response');
      }

      // Parse JSON response
      let extractedData: MotorListingExtractionResult;
      try {
        extractedData = JSON.parse(content);
      } catch (parseError) {
        this.logger.error('Failed to parse OpenAI JSON response:', parseError);
        this.logger.debug('Raw response:', content);
        
        // Attempt to extract JSON from markdown code blocks if present
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
        if (jsonMatch) {
          extractedData = JSON.parse(jsonMatch[1]);
        } else {
          throw new Error(`Invalid JSON response from OpenAI: ${parseError.message}`);
        }
      }

      // Validate basic structure
      if (!extractedData.core_listing || !extractedData.motors_specific) {
        throw new Error('OpenAI response missing required fields (core_listing or motors_specific)');
      }

      // Inject SKU if provided
      if (sku) {
        extractedData.core_listing.sku = sku;
        extractedData.csv_preview.sku = sku;
      }

      // Log web search usage if available
      const usage = response.usage;
      const processingTime = Date.now() - startTime;

      this.logger.log(
        `Motor parts extraction completed in ${processingTime}ms ` +
        `(tokens: ${usage?.total_tokens || 'unknown'})`,
      );

      if (extractedData.uncertainty_notes?.length > 0) {
        this.logger.warn(
          `Extraction has ${extractedData.uncertainty_notes.length} uncertainty note(s)`,
        );
      }

      return extractedData;
    } catch (error) {
      const processingTime = Date.now() - startTime;
      this.logger.error(
        `Motor parts extraction failed after ${processingTime}ms:`,
        error,
      );

      // Re-throw with more context
      if (error instanceof OpenAI.APIError) {
        throw new Error(
          `OpenAI API error (${error.status}): ${error.message}`,
        );
      }

      throw error;
    }
  }

  /**
   * Batch extract multiple motor parts (processes each sequentially)
   * 
   * @param requests - Array of extraction requests
   * @returns Array of extraction results
   */
  async extractMotorPartsBatch(
    requests: MotorPartsExtractionRequestDto[],
  ): Promise<MotorListingExtractionResult[]> {
    this.logger.log(`Starting batch extraction for ${requests.length} items`);

    const results: MotorListingExtractionResult[] = [];

    for (let i = 0; i < requests.length; i++) {
      this.logger.log(`Processing batch item ${i + 1}/${requests.length}`);
      
      try {
        const result = await this.extractMotorPartDetails(requests[i]);
        results.push(result);
      } catch (error) {
        this.logger.error(`Batch item ${i + 1} failed:`, error);
        // Continue with other items, store error as uncertainty
        results.push(this.createErrorResult(error.message));
      }
    }

    this.logger.log(`Batch extraction completed: ${results.length} items processed`);
    return results;
  }

  /**
   * Create a minimal error result when extraction fails
   */
  private createErrorResult(errorMessage: string): MotorListingExtractionResult {
    return {
      core_listing: {
        title: 'Extraction Failed',
        description: 'Unable to extract listing details',
        category_id: null,
        condition: {
          label: 'Unknown',
          condition_id: null,
          condition_description: 'Extraction failed',
        },
        format: null,
        price_recommendation: {
          currency: 'USD',
          suggested_price: null,
          price_confidence: 'low',
        },
        quantity: null,
        location_country: null,
        location_city: null,
        sku: null,
      },
      motors_specific: {
        brand: null,
        manufacturer_part_number: null,
        oe_oem_part_numbers: [],
        interchange_part_numbers: [],
        part_type: 'Unknown',
        subtype: null,
        placement_on_vehicle: [],
        universal_fitment: 'unknown',
        performance_part: 'unknown',
        vintage_part: 'unknown',
        classic_part: 'unknown',
        warranty: null,
        material: null,
        finish: null,
        color: null,
        included_components: [],
        mounting_hardware_included: 'unknown',
        country_of_manufacture: null,
      },
      fitment: {
        is_universal: false,
        fitment_type: 'unknown',
        fitment_rows: [],
      },
      item_specifics: {
        brand: null,
        mpn: null,
        oe_oem_part_numbers: [],
        interchange_part_numbers: [],
        placement_on_vehicle: [],
        warranty: null,
        material: null,
        performance_part: 'unknown',
        universal_fitment: 'unknown',
        country_region_of_manufacture: null,
        custom_bundle: 'unknown',
        bundle_description: null,
        additional_specifics: {},
      },
      media: {
        images: [],
        video: {
          url: null,
          notes: null,
        },
      },
      pricing_and_shipping: {
        suggested_price: null,
        currency: 'USD',
        best_offer_enabled: false,
        shipping_profile: {
          domestic_shipping_type: null,
          domestic_shipping_cost_estimate: null,
          international_shipping_available: null,
          handling_time_days: null,
        },
        returns: {
          returns_accepted: 'unknown',
          return_window_days: null,
          return_shipping_paid_by: 'unknown',
        },
      },
      compliance: {
        hazmat: 'unknown',
        epa_compliance_required: 'unknown',
        epa_compliance_notes: null,
        core_charge_applicable: 'unknown',
        core_charge_amount: null,
        legal_disclaimers: null,
      },
      condition_details: {
        is_used: false,
        visible_defects: [],
        functional_status: 'Unknown',
        mileage_or_usage_notes: null,
      },
      csv_preview: {
        action: 'Add',
        category: null,
        title: 'Extraction Failed',
        description: 'Unable to extract listing details',
        condition_id: null,
        picurl: '',
        quantity: null,
        price: null,
        format: 'FixedPrice',
        duration: 'GTC',
        sku: null,
        brand: null,
        mpn: null,
        interchange_part_number: '',
        oe_oem_number: '',
        placement_on_vehicle: '',
        warranty: null,
      },
      uncertainty_notes: [
        `EXTRACTION FAILED: ${errorMessage}`,
      ],
    };
  }
}
