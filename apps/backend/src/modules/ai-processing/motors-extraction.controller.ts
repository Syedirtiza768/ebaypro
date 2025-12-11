import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OpenAIListingExtractorService } from './openai-listing-extractor.service';
import { ExtractMotorPartsDto } from './dto/extract-motor-parts.dto';
import {
  MotorPartsExtractionResponse,
} from './types/motor-parts-extraction.types';

@ApiTags('Motors Extraction')
@Controller('motors')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MotorsExtractionController {
  private readonly logger = new Logger(MotorsExtractionController.name);

  constructor(
    private readonly extractorService: OpenAIListingExtractorService,
  ) {}

  @Post('extract')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Extract motor parts listing data using AI',
    description:
      'Analyzes motor part images using OpenAI GPT-4o with vision and web search. ' +
      'Returns comprehensive structured data including brand, MPN, fitment, pricing, and more. ' +
      'Uses a fixed system prompt to ensure consistent, high-quality extractions.',
  })
  @ApiResponse({
    status: 200,
    description: 'Successfully extracted motor parts data',
    schema: {
      example: {
        success: true,
        processingTimeMs: 3456,
        data: {
          core_listing: {
            title: 'ACDelco Front Lower Control Arm for 2015-2020 Chevy Colorado',
            description: 'Brand new ACDelco control arm...',
            category_id: '33590',
            condition: {
              label: 'New',
              condition_id: 1000,
              condition_description: 'Brand new in original packaging',
            },
            price_recommendation: {
              currency: 'USD',
              suggested_price: 89.99,
              price_confidence: 'high',
            },
          },
          motors_specific: {
            brand: 'ACDelco',
            manufacturer_part_number: '45D10339',
            oe_oem_part_numbers: ['15888245'],
            part_type: 'Control Arm',
            placement_on_vehicle: ['Front', 'Lower'],
          },
          uncertainty_notes: [],
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request (missing images, invalid URLs, etc.)',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - valid JWT token required',
  })
  @ApiResponse({
    status: 500,
    description: 'OpenAI API error or internal server error',
  })
  async extractMotorParts(
    @Body() dto: ExtractMotorPartsDto,
  ): Promise<MotorPartsExtractionResponse> {
    const startTime = Date.now();

    this.logger.log(
      `Extract request received: ${dto.images.length} image(s)${dto.notes ? ' with notes' : ''}${dto.sku ? ` (SKU: ${dto.sku})` : ''}`,
    );

    try {
      const extractedData = await this.extractorService.extractMotorPartDetails({
        images: dto.images,
        notes: dto.notes,
        sku: dto.sku,
      });

      const processingTimeMs = Date.now() - startTime;

      this.logger.log(
        `Extraction successful in ${processingTimeMs}ms - ` +
        `Brand: ${extractedData.motors_specific.brand || 'unknown'}, ` +
        `MPN: ${extractedData.motors_specific.manufacturer_part_number || 'unknown'}, ` +
        `Fitment rows: ${extractedData.fitment.fitment_rows.length}`,
      );

      return {
        success: true,
        data: extractedData,
        processingTimeMs,
      };
    } catch (error) {
      const processingTimeMs = Date.now() - startTime;

      this.logger.error(
        `Extraction failed after ${processingTimeMs}ms:`,
        error.stack,
      );

      return {
        success: false,
        error: error.message || 'Unknown error occurred during extraction',
        processingTimeMs,
      };
    }
  }
}
