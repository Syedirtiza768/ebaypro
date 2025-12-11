import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { MonitoringService, StoreMetricsSummary, ListingPerformanceDetail, MetricsTrend } from './monitoring.service';

@Controller('monitoring')
@UseGuards(JwtAuthGuard)
export class MonitoringController {
  private readonly logger = new Logger(MonitoringController.name);

  constructor(private readonly monitoringService: MonitoringService) {}

  /**
   * Get store metrics summary
   */
  @Get('stores/:storeId/summary')
  async getStoreSummary(
    @Param('storeId') storeId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<StoreMetricsSummary> {
    return this.monitoringService.getStoreMetricsSummary(storeId);
  }

  /**
   * Get store performance trends
   */
  @Get('stores/:storeId/trends')
  async getStoreTrends(
    @Param('storeId') storeId: string,
    @Query('days') days: string,
    @CurrentUser() user: { userId: string },
  ): Promise<MetricsTrend[]> {
    const daysNum = parseInt(days, 10) || 30;
    return this.monitoringService.getStoreTrends(storeId, daysNum);
  }

  /**
   * Get listings needing attention
   */
  @Get('stores/:storeId/attention-needed')
  async getListingsNeedingAttention(
    @Param('storeId') storeId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<ListingPerformanceDetail[]> {
    return this.monitoringService.getListingsNeedingAttention(storeId);
  }

  /**
   * Get listing performance details
   */
  @Get('listings/:listingId')
  async getListingPerformance(
    @Param('listingId') listingId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<ListingPerformanceDetail> {
    return this.monitoringService.getListingPerformance(listingId);
  }

  /**
   * Trigger health score recalculation for a store
   */
  @Post('stores/:storeId/refresh-health')
  @HttpCode(HttpStatus.NO_CONTENT)
  async refreshHealthScores(
    @Param('storeId') storeId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<void> {
    await this.monitoringService.updateStoreHealthScores(storeId);
  }
}
