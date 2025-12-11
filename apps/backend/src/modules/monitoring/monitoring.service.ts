import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { PerformanceMetricSnapshot } from '../listings/performance-metric-snapshot.entity';
import { Listing } from '../listings/listing.entity';
import { Store } from '../stores/store.entity';
import { HealthScoringService, HealthScoreResult } from './health-scoring.service';
import { ListingHealthState, ListingPublishStatus } from '../../common/enums/listing.enum';

export interface StoreMetricsSummary {
  totalListings: number;
  activeListings: number;
  healthyListings: number;
  watchListings: number;
  optimizeListings: number;
  criticalListings: number;
  totalImpressions7Day: number;
  totalPageViews7Day: number;
  totalSales7Day: number;
  totalRevenue7Day: number;
  averageHealthScore: number;
  averageCTR: number;
  averageConversionRate: number;
}

export interface ListingPerformanceDetail {
  listingId: string;
  title: string;
  price: number;
  healthScore: number;
  healthState: ListingHealthState;
  impressions7Day: number;
  pageViews7Day: number;
  ctr: number;
  watchers: number;
  quantitySold30Day: number;
  revenue30Day: number;
  conversionRate: number;
  recommendations: string[];
  lastUpdated: Date;
}

export interface MetricsTrend {
  date: string;
  impressions: number;
  pageViews: number;
  watchers: number;
  sales: number;
  revenue: number;
}

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);

  constructor(
    @InjectRepository(PerformanceMetricSnapshot)
    private readonly metricsRepository: Repository<PerformanceMetricSnapshot>,
    @InjectRepository(Listing)
    private readonly listingsRepository: Repository<Listing>,
    @InjectRepository(Store)
    private readonly storesRepository: Repository<Store>,
    private readonly healthScoringService: HealthScoringService,
  ) {}

  /**
   * Record a new performance metric snapshot
   */
  async recordMetricSnapshot(
    listingId: string,
    storeId: string,
    metrics: Partial<PerformanceMetricSnapshot>,
  ): Promise<PerformanceMetricSnapshot> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if we already have a snapshot for today
    const existing = await this.metricsRepository.findOne({
      where: {
        listingId,
        snapshotDate: today,
      },
    });

    if (existing) {
      // Update existing snapshot
      Object.assign(existing, metrics);
      return this.metricsRepository.save(existing);
    }

    // Create new snapshot
    const snapshot = this.metricsRepository.create({
      listingId,
      storeId,
      snapshotDate: today,
      ...metrics,
    });

    return this.metricsRepository.save(snapshot);
  }

  /**
   * Get store metrics summary
   */
  async getStoreMetricsSummary(storeId: string): Promise<StoreMetricsSummary> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });
    if (!store) {
      throw new NotFoundException(`Store not found: ${storeId}`);
    }

    // Get all listings for this store
    const listings = await this.listingsRepository.find({
      where: { storeId },
    });

    const activeListings = listings.filter(l => 
      l.publishStatus === ListingPublishStatus.PUBLISHED
    );

    // Get 7-day metrics
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentMetrics = await this.metricsRepository.find({
      where: {
        storeId,
        snapshotDate: MoreThanOrEqual(sevenDaysAgo),
      },
    });

    // Aggregate by listing
    const listingMetrics = new Map<string, PerformanceMetricSnapshot[]>();
    for (const metric of recentMetrics) {
      const existing = listingMetrics.get(metric.listingId) || [];
      existing.push(metric);
      listingMetrics.set(metric.listingId, existing);
    }

    // Calculate health states for each listing
    let healthyCount = 0;
    let watchCount = 0;
    let optimizeCount = 0;
    let criticalCount = 0;
    let totalHealthScore = 0;

    for (const listing of activeListings) {
      const metrics = listingMetrics.get(listing.id) || [];
      const healthResult = this.healthScoringService.calculateHealthScore(
        listing,
        metrics,
        store.settings,
      );

      totalHealthScore += healthResult.score;

      switch (healthResult.state) {
        case ListingHealthState.HEALTHY:
          healthyCount++;
          break;
        case ListingHealthState.WATCH:
          watchCount++;
          break;
        case ListingHealthState.OPTIMIZE:
          optimizeCount++;
          break;
        case ListingHealthState.CRITICAL:
          criticalCount++;
          break;
      }
    }

    // Sum 7-day totals
    const totals = recentMetrics.reduce(
      (acc, m) => ({
        impressions: acc.impressions + m.impressions,
        pageViews: acc.pageViews + m.pageViews,
        sales: acc.sales + m.quantitySold,
        revenue: acc.revenue + Number(m.revenue),
      }),
      { impressions: 0, pageViews: 0, sales: 0, revenue: 0 },
    );

    // Calculate averages
    const avgCTR = totals.impressions > 0
      ? (totals.pageViews / totals.impressions) * 100
      : 0;

    const avgConversion = totals.pageViews > 0
      ? (totals.sales / totals.pageViews) * 100
      : 0;

    return {
      totalListings: listings.length,
      activeListings: activeListings.length,
      healthyListings: healthyCount,
      watchListings: watchCount,
      optimizeListings: optimizeCount,
      criticalListings: criticalCount,
      totalImpressions7Day: totals.impressions,
      totalPageViews7Day: totals.pageViews,
      totalSales7Day: totals.sales,
      totalRevenue7Day: totals.revenue,
      averageHealthScore: activeListings.length > 0
        ? Math.round(totalHealthScore / activeListings.length)
        : 0,
      averageCTR: Math.round(avgCTR * 100) / 100,
      averageConversionRate: Math.round(avgConversion * 100) / 100,
    };
  }

  /**
   * Get detailed performance for a listing
   */
  async getListingPerformance(listingId: string): Promise<ListingPerformanceDetail> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['store'],
    });

    if (!listing) {
      throw new NotFoundException(`Listing not found: ${listingId}`);
    }

    const store = await this.storesRepository.findOne({
      where: { id: listing.storeId },
    });

    // Get 30 days of metrics
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const metrics = await this.metricsRepository.find({
      where: {
        listingId,
        snapshotDate: MoreThanOrEqual(thirtyDaysAgo),
      },
      order: { snapshotDate: 'DESC' },
    });

    // Get 7-day metrics for recent activity
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const metrics7Day = metrics.filter(m => new Date(m.snapshotDate) >= sevenDaysAgo);

    // Calculate health score
    const healthResult = this.healthScoringService.calculateHealthScore(
      listing,
      metrics,
      (store?.settings as any) || {},
    );

    // Aggregate 7-day metrics
    const totals7Day = metrics7Day.reduce(
      (acc, m) => ({
        impressions: acc.impressions + m.impressions,
        pageViews: acc.pageViews + m.pageViews,
      }),
      { impressions: 0, pageViews: 0 },
    );

    // Aggregate 30-day metrics
    const totals30Day = metrics.reduce(
      (acc, m) => ({
        sales: acc.sales + m.quantitySold,
        revenue: acc.revenue + Number(m.revenue),
      }),
      { sales: 0, revenue: 0 },
    );

    const latestMetric = metrics[0];

    return {
      listingId: listing.id,
      title: listing.title,
      price: Number(listing.price),
      healthScore: healthResult.score,
      healthState: healthResult.state,
      impressions7Day: totals7Day.impressions,
      pageViews7Day: totals7Day.pageViews,
      ctr: latestMetric?.clickThroughRate || 0,
      watchers: latestMetric?.watchers || 0,
      quantitySold30Day: totals30Day.sales,
      revenue30Day: totals30Day.revenue,
      conversionRate: latestMetric?.conversionRate || 0,
      recommendations: healthResult.recommendations,
      lastUpdated: latestMetric?.createdAt || listing.updatedAt,
    };
  }

  /**
   * Get performance trends for a store
   */
  async getStoreTrends(storeId: string, days: number = 30): Promise<MetricsTrend[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const metrics = await this.metricsRepository.find({
      where: {
        storeId,
        snapshotDate: MoreThanOrEqual(startDate),
      },
      order: { snapshotDate: 'ASC' },
    });

    // Group by date
    const dateMap = new Map<string, PerformanceMetricSnapshot[]>();
    for (const metric of metrics) {
      const dateStr = new Date(metric.snapshotDate).toISOString().split('T')[0];
      const existing = dateMap.get(dateStr) || [];
      existing.push(metric);
      dateMap.set(dateStr, existing);
    }

    // Convert to trends
    const trends: MetricsTrend[] = [];
    for (const [date, dayMetrics] of dateMap) {
      trends.push({
        date,
        impressions: dayMetrics.reduce((sum, m) => sum + m.impressions, 0),
        pageViews: dayMetrics.reduce((sum, m) => sum + m.pageViews, 0),
        watchers: dayMetrics.reduce((sum, m) => sum + m.watchersAdded, 0),
        sales: dayMetrics.reduce((sum, m) => sum + m.quantitySold, 0),
        revenue: dayMetrics.reduce((sum, m) => sum + Number(m.revenue), 0),
      });
    }

    return trends;
  }

  /**
   * Get listings needing attention (optimize or critical state)
   */
  async getListingsNeedingAttention(storeId: string): Promise<ListingPerformanceDetail[]> {
    const listings = await this.listingsRepository.find({
      where: {
        storeId,
        healthState: ListingHealthState.OPTIMIZE,
      },
    });

    const criticalListings = await this.listingsRepository.find({
      where: {
        storeId,
        healthState: ListingHealthState.CRITICAL,
      },
    });

    const allListings = [...criticalListings, ...listings];
    const details: ListingPerformanceDetail[] = [];

    for (const listing of allListings.slice(0, 20)) { // Limit to 20
      const detail = await this.getListingPerformance(listing.id);
      details.push(detail);
    }

    return details;
  }

  /**
   * Update health scores for all listings in a store
   */
  async updateStoreHealthScores(storeId: string): Promise<void> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });
    if (!store) {
      throw new NotFoundException(`Store not found: ${storeId}`);
    }

    const listings = await this.listingsRepository.find({
      where: {
        storeId,
        publishStatus: ListingPublishStatus.PUBLISHED,
      },
    });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    for (const listing of listings) {
      const metrics = await this.metricsRepository.find({
        where: {
          listingId: listing.id,
          snapshotDate: MoreThanOrEqual(thirtyDaysAgo),
        },
        order: { snapshotDate: 'DESC' },
      });

      const healthResult = this.healthScoringService.calculateHealthScore(
        listing,
        metrics,
        store.settings,
      );

      listing.healthScore = healthResult.score;
      listing.healthState = healthResult.state;
      listing.lastHealthCheckAt = new Date();

      await this.listingsRepository.save(listing);
    }

    this.logger.log(`Updated health scores for ${listings.length} listings in store ${storeId}`);
  }

  /**
   * Collect all metrics for a listing (for monitoring worker)
   */
  async collectListingMetrics(listingId: string): Promise<any> {
    const listing = await this.listingsRepository.findOne({ 
      where: { id: listingId },
      relations: ['store'],
    });
    
    if (!listing) {
      throw new NotFoundException(`Listing not found: ${listingId}`);
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const metrics = await this.metricsRepository.find({
      where: {
        listingId: listing.id,
        snapshotDate: MoreThanOrEqual(thirtyDaysAgo),
      },
      order: { snapshotDate: 'DESC' },
    });

    return {
      listing,
      metrics,
      latestMetrics: metrics[0] || null,
    };
  }

  /**
   * Queue a listing for monitoring
   */
  async queueListingMonitoring(listingId: string): Promise<void> {
    // This would typically add a job to the monitoring queue
    // For now, just log it
    this.logger.log(`Queueing listing ${listingId} for monitoring`);
  }

  /**
   * Queue a store for monitoring
   */
  async queueStoreMonitoring(storeId: string): Promise<void> {
    // This would typically add a job to the monitoring queue
    // For now, just log it
    this.logger.log(`Queueing store ${storeId} for monitoring`);
  }
}

