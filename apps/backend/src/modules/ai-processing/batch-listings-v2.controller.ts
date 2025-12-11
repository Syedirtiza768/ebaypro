/**
 * Batch Listings Controller v2
 * 
 * New API endpoint for AI-powered batch listing creation
 * Route: /api/ai/batch-listings/v2
 * 
 * Does NOT interfere with existing listing flows.
 */

import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { BatchListingsServiceV2 } from './batch-listings-v2.service';
import {
  BatchAnalysisRequestDto,
  BatchAnalysisResponseDto,
  CreateBatchListingsDto,
} from './dto/batch-listings-v2.dto';

@ApiTags('AI Batch Listings v2')
@Controller('ai/batch-listings/v2')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BatchListingsControllerV2 {
  private readonly logger = new Logger(BatchListingsControllerV2.name);

  constructor(
    private readonly batchService: BatchListingsServiceV2,
  ) {}

  @Post('analyze')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Analyze images for batch listing creation',
    description:
      'Analyzes multiple images using GPT-4.1 vision to extract comprehensive eBay-compliant data. ' +
      'Returns exhaustive item specifics for Motor Parts or Thrift Clothing based on batch_type.',
  })
  @ApiResponse({
    status: 200,
    description: 'Successfully analyzed batch',
    type: BatchAnalysisResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request (bad images, invalid batch_type, etc.)',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - JWT token required',
  })
  async analyzeBatch(
    @Body() request: BatchAnalysisRequestDto,
  ): Promise<BatchAnalysisResponseDto> {
    this.logger.log(
      `Batch analysis request: ${request.batch_type}, ${request.images.length} images`,
    );

    const result = await this.batchService.analyzeBatch(request);

    this.logger.log(
      `Batch analysis complete: ${result.items_count} items in ${result.processing_time_ms}ms`,
    );

    return result;
  }

  @Post('create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create listings from analyzed batch items',
    description:
      'Converts analyzed ThriftClothingItems or MotorPartItems into actual eBay listings in the database.',
  })
  @ApiResponse({
    status: 201,
    description: 'Listings created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid batch items',
  })
  async createBatchListings(
    @CurrentUser() user: User,
    @Body() request: CreateBatchListingsDto,
  ) {
    this.logger.log(
      `Creating ${request.items.length} listings for batch type: ${request.batch_type}`,
    );

    const result = await this.batchService.createBatchListings(
      user.id,
      request,
    );

    this.logger.log(
      `Created ${result.created} listings successfully, ${result.failed} failed`,
    );

    return result;
  }
}
