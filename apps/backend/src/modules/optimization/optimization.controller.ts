import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OptimizationService, OptimizationSummary, OptimizationActionDetail } from './optimization.service';
import { OptimizationAnalyzer, OptimizationOpportunity } from './optimization-analyzer.service';
import { ABTestingService, ABTestResult } from './ab-testing.service';
import { OptimizationTrigger } from '../../common/enums/listing.enum';

@Controller('optimization')
@UseGuards(JwtAuthGuard)
export class OptimizationController {
  private readonly logger = new Logger(OptimizationController.name);

  constructor(
    private readonly optimizationService: OptimizationService,
    private readonly analyzer: OptimizationAnalyzer,
    private readonly abTestingService: ABTestingService,
  ) {}

  /**
   * Get optimization summary for a store
   */
  @Get('stores/:storeId/summary')
  async getStoreSummary(
    @Param('storeId') storeId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<OptimizationSummary> {
    return this.optimizationService.getStoreSummary(storeId);
  }

  /**
   * Get optimization opportunities for a store
   */
  @Get('stores/:storeId/opportunities')
  async getStoreOpportunities(
    @Param('storeId') storeId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<OptimizationOpportunity[]> {
    return this.optimizationService.analyzeStore(storeId);
  }

  /**
   * Get pending optimization actions for a store
   */
  @Get('stores/:storeId/actions/pending')
  async getPendingActions(
    @Param('storeId') storeId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<OptimizationActionDetail[]> {
    return this.optimizationService.getPendingActions(storeId);
  }

  /**
   * Get optimization opportunities for a listing
   */
  @Get('listings/:listingId/opportunities')
  async getListingOpportunities(
    @Param('listingId') listingId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<OptimizationOpportunity[]> {
    return this.analyzer.identifyOpportunities(listingId);
  }

  /**
   * Get optimization actions for a listing
   */
  @Get('listings/:listingId/actions')
  async getListingActions(
    @Param('listingId') listingId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<OptimizationActionDetail[]> {
    return this.optimizationService.getActionsForListing(listingId);
  }

  /**
   * Create optimization action for a listing (trigger analysis)
   */
  @Post('listings/:listingId/analyze')
  async analyzeListing(
    @Param('listingId') listingId: string,
    @Body() body: { trigger?: OptimizationTrigger; triggerDetails?: string },
    @CurrentUser() user: { userId: string },
  ) {
    const action = await this.optimizationService.createOptimizationAction(
      listingId,
      body.trigger || OptimizationTrigger.MANUAL,
      body.triggerDetails || 'Manual analysis triggered',
    );

    return { created: !!action, action };
  }

  /**
   * Approve an optimization action
   */
  @Post('actions/:actionId/approve')
  async approveAction(
    @Param('actionId') actionId: string,
    @Body() body: { asAbTest?: boolean },
    @CurrentUser() user: { userId: string },
  ) {
    return this.optimizationService.approveAction(actionId, user.userId, body.asAbTest);
  }

  /**
   * Reject an optimization action
   */
  @Post('actions/:actionId/reject')
  async rejectAction(
    @Param('actionId') actionId: string,
    @Body() body: { reason: string },
    @CurrentUser() user: { userId: string },
  ) {
    return this.optimizationService.rejectAction(actionId, user.userId, body.reason);
  }

  /**
   * Apply an approved optimization action
   */
  @Post('actions/:actionId/apply')
  async applyAction(
    @Param('actionId') actionId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.optimizationService.applyAction(actionId);
  }

  // ==================== A/B Testing Endpoints ====================

  /**
   * Get active A/B tests for a store
   */
  @Get('stores/:storeId/experiments/active')
  async getActiveExperiments(
    @Param('storeId') storeId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.abTestingService.getActiveExperiments(storeId);
  }

  /**
   * Get completed A/B tests for a store
   */
  @Get('stores/:storeId/experiments/completed')
  async getCompletedExperiments(
    @Param('storeId') storeId: string,
    @Query('limit') limit: string,
    @CurrentUser() user: { userId: string },
  ): Promise<ABTestResult[]> {
    return this.abTestingService.getCompletedExperiments(storeId, parseInt(limit, 10) || 20);
  }

  /**
   * Evaluate an experiment
   */
  @Get('experiments/:experimentId')
  async evaluateExperiment(
    @Param('experimentId') experimentId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<ABTestResult> {
    return this.abTestingService.evaluateExperiment(experimentId);
  }

  /**
   * End an experiment
   */
  @Post('experiments/:experimentId/end')
  async endExperiment(
    @Param('experimentId') experimentId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<ABTestResult> {
    return this.abTestingService.endExperiment(experimentId);
  }
}
