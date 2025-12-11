import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull } from 'typeorm';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../queue.module';
import { OptimizationAction } from '../../listings/optimization-action.entity';
import { OptimizationActionStatus } from '../../../common/enums/listing.enum';
import { PerformanceMetricSnapshot } from '../../listings/performance-metric-snapshot.entity';
import { ListingVersion } from '../../listings/listing-version.entity';
import { Listing } from '../../listings/listing.entity';

export interface LearningJobData {
  type: 'track-optimization' | 'track-revision' | 'aggregate-insights' | 'train-model';
  actionId?: string;
  listingId?: string;
  versionId?: string;
  appliedAt?: string;
  timestamp?: string;
}

interface OptimizationOutcome {
  actionId: string;
  listingId: string;
  dimensions: string[];
  trigger: string;
  beforeMetrics: MetricSummary;
  afterMetrics: MetricSummary;
  improvement: MetricSummary;
  wasSuccessful: boolean;
}

interface MetricSummary {
  impressions: number;
  pageViews: number;
  ctr: number;
  watchers: number;
  sales: number;
  revenue: number;
}

@Processor(QUEUE_NAMES.LEARNING)
export class LearningWorker extends WorkerHost {
  private readonly logger = new Logger(LearningWorker.name);

  constructor(
    @InjectRepository(OptimizationAction)
    private actionsRepository: Repository<OptimizationAction>,
    @InjectRepository(PerformanceMetricSnapshot)
    private metricsRepository: Repository<PerformanceMetricSnapshot>,
    @InjectRepository(ListingVersion)
    private versionsRepository: Repository<ListingVersion>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
  ) {
    super();
  }

  async process(job: Job<LearningJobData>) {
    const { type, actionId, listingId, versionId } = job.data;

    this.logger.log(`Processing learning job ${job.id} - Type: ${type}`);

    try {
      let result: any;

      switch (type) {
        case 'track-optimization':
          result = await this.trackOptimizationOutcome(actionId!);
          break;

        case 'track-revision':
          result = await this.trackRevisionOutcome(listingId!, versionId!);
          break;

        case 'aggregate-insights':
          result = await this.aggregateInsights();
          break;

        case 'train-model':
          result = await this.updateLearningModel();
          break;

        default:
          throw new Error(`Unknown learning job type: ${type}`);
      }

      this.logger.log(`Learning job ${job.id} completed successfully`);
      return { success: true, result };
    } catch (error) {
      this.logger.error(`Learning job ${job.id} failed:`, error);
      throw error;
    }
  }

  /**
   * Track the outcome of an optimization action
   * Measures before/after metrics to determine effectiveness
   */
  private async trackOptimizationOutcome(actionId: string): Promise<OptimizationOutcome | null> {
    this.logger.debug(`Tracking outcome for optimization ${actionId}`);

    const action = await this.actionsRepository.findOne({
      where: { id: actionId },
    });

    if (!action) {
      this.logger.warn(`Action ${actionId} not found`);
      return null;
    }

    if (action.status !== OptimizationActionStatus.APPLIED || !action.appliedAt) {
      this.logger.debug(`Action ${actionId} not yet applied, skipping`);
      return null;
    }

    // Get metrics before the optimization
    const beforeMetrics = await this.getMetricsForPeriod(
      action.listingId,
      new Date(action.createdAt.getTime() - 7 * 24 * 60 * 60 * 1000), // 7 days before creation
      action.createdAt,
    );

    // Get metrics after the optimization (at least 7 days)
    const minAfterDate = new Date(action.appliedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    if (new Date() < minAfterDate) {
      this.logger.debug(`Action ${actionId} too recent to evaluate, need more data`);
      return null;
    }

    const afterMetrics = await this.getMetricsForPeriod(
      action.listingId,
      action.appliedAt,
      new Date(), // Up to now
    );

    // Calculate improvement
    const improvement = this.calculateImprovement(beforeMetrics, afterMetrics);
    const wasSuccessful = this.evaluateSuccess(improvement);

    // Store outcome
    const outcome: OptimizationOutcome = {
      actionId: action.id,
      listingId: action.listingId,
      dimensions: action.dimensions,
      trigger: action.trigger,
      beforeMetrics,
      afterMetrics,
      improvement,
      wasSuccessful,
    };

    // Update action with outcome data
    await this.actionsRepository.update(actionId, {
      outcomeData: outcome as any,
      outcomeDeterminedAt: new Date(),
    });

    this.logger.log(
      `Optimization ${actionId} outcome: ${wasSuccessful ? 'SUCCESS' : 'NO IMPROVEMENT'} ` +
      `(CTR: ${improvement.ctr.toFixed(2)}%, Revenue: ${improvement.revenue.toFixed(2)}%)`,
    );

    return outcome;
  }

  /**
   * Track outcome of a manual revision
   */
  private async trackRevisionOutcome(
    listingId: string,
    versionId: string,
  ): Promise<{ tracked: boolean }> {
    this.logger.debug(`Tracking revision ${versionId} for listing ${listingId}`);

    const version = await this.versionsRepository.findOne({
      where: { id: versionId },
    });

    if (!version) {
      this.logger.warn(`Version ${versionId} not found`);
      return { tracked: false };
    }

    // Get previous version
    const previousVersion = await this.versionsRepository.findOne({
      where: { listingId, versionNumber: version.versionNumber - 1 },
    });

    if (!previousVersion) {
      this.logger.debug(`No previous version for comparison`);
      return { tracked: false };
    }

    // Compare snapshots to identify what changed
    const changedFields = this.identifyChangedFields(
      previousVersion.snapshotData,
      version.snapshotData,
    );

    // Store in action's outcomeData instead
    this.logger.log(`Tracked revision ${versionId}: ${changedFields.length} fields changed`);

    return { tracked: true };
  }

  /**
   * Aggregate insights from all optimization outcomes
   */
  private async aggregateInsights(): Promise<{ insights: any }> {
    this.logger.debug('Aggregating optimization insights');

    // Get all evaluated optimizations
    const evaluatedActions = await this.actionsRepository.find({
      where: {
        outcomeDeterminedAt: Not(IsNull()),
      },
    });

    // Group by dimension and calculate success rates
    const dimensionStats: Record<string, { total: number; successful: number }> = {};
    const triggerStats: Record<string, { total: number; successful: number }> = {};

    for (const action of evaluatedActions) {
      const outcome = action.outcomeData as OptimizationOutcome;
      if (!outcome) continue;

      // Track by dimension
      for (const dimension of action.dimensions) {
        if (!dimensionStats[dimension]) {
          dimensionStats[dimension] = { total: 0, successful: 0 };
        }
        dimensionStats[dimension].total++;
        if (outcome.wasSuccessful) {
          dimensionStats[dimension].successful++;
        }
      }

      // Track by trigger
      if (!triggerStats[action.trigger]) {
        triggerStats[action.trigger] = { total: 0, successful: 0 };
      }
      triggerStats[action.trigger].total++;
      if (outcome.wasSuccessful) {
        triggerStats[action.trigger].successful++;
      }
    }

    // Calculate success rates
    const dimensionSuccessRates = Object.entries(dimensionStats).map(([dim, stats]) => ({
      dimension: dim,
      successRate: stats.total > 0 ? (stats.successful / stats.total) * 100 : 0,
      sampleSize: stats.total,
    }));

    const triggerSuccessRates = Object.entries(triggerStats).map(([trigger, stats]) => ({
      trigger,
      successRate: stats.total > 0 ? (stats.successful / stats.total) * 100 : 0,
      sampleSize: stats.total,
    }));

    const insights = {
      totalEvaluated: evaluatedActions.length,
      dimensionSuccessRates: dimensionSuccessRates.sort((a, b) => b.successRate - a.successRate),
      triggerSuccessRates: triggerSuccessRates.sort((a, b) => b.successRate - a.successRate),
      generatedAt: new Date().toISOString(),
    };

    this.logger.log(`Aggregated insights from ${evaluatedActions.length} optimizations`);

    return { insights };
  }

  /**
   * Update the learning model with new data
   * Placeholder for future ML integration
   */
  private async updateLearningModel(): Promise<{ updated: boolean }> {
    this.logger.debug('Updating learning model (placeholder)');

    // TODO: Implement actual ML model training
    // For now, this is a placeholder for future enhancement

    this.logger.log('Learning model update complete (placeholder)');

    return { updated: true };
  }

  /**
   * Get aggregated metrics for a time period
   */
  private async getMetricsForPeriod(
    listingId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<MetricSummary> {
    const metrics = await this.metricsRepository
      .createQueryBuilder('m')
      .select('SUM(m.impressions)', 'impressions')
      .addSelect('SUM(m.pageViews)', 'pageViews')
      .addSelect('SUM(m.watchers)', 'watchers')
      .addSelect('SUM(m.quantitySold)', 'sales')
      .addSelect('SUM(m.totalRevenue)', 'revenue')
      .where('m.listingId = :listingId', { listingId })
      .andWhere('m.collectedAt >= :startDate', { startDate })
      .andWhere('m.collectedAt <= :endDate', { endDate })
      .getRawOne();

    const impressions = Number(metrics?.impressions) || 0;
    const pageViews = Number(metrics?.pageViews) || 0;

    return {
      impressions,
      pageViews,
      ctr: impressions > 0 ? (pageViews / impressions) * 100 : 0,
      watchers: Number(metrics?.watchers) || 0,
      sales: Number(metrics?.sales) || 0,
      revenue: Number(metrics?.revenue) || 0,
    };
  }

  /**
   * Calculate improvement percentages
   */
  private calculateImprovement(
    before: MetricSummary,
    after: MetricSummary,
  ): MetricSummary {
    const calcPctChange = (b: number, a: number) => {
      if (b === 0) return a > 0 ? 100 : 0;
      return ((a - b) / b) * 100;
    };

    return {
      impressions: calcPctChange(before.impressions, after.impressions),
      pageViews: calcPctChange(before.pageViews, after.pageViews),
      ctr: calcPctChange(before.ctr, after.ctr),
      watchers: calcPctChange(before.watchers, after.watchers),
      sales: calcPctChange(before.sales, after.sales),
      revenue: calcPctChange(before.revenue, after.revenue),
    };
  }

  /**
   * Evaluate if optimization was successful
   */
  private evaluateSuccess(improvement: MetricSummary): boolean {
    // Consider successful if:
    // - CTR improved by at least 5% OR
    // - Revenue improved by at least 10% OR
    // - Sales improved by at least 1
    return (
      improvement.ctr >= 5 ||
      improvement.revenue >= 10 ||
      improvement.sales > 0
    );
  }

  /**
   * Identify which fields changed between versions
   */
  private identifyChangedFields(
    before: Record<string, any>,
    after: Record<string, any>,
  ): string[] {
    const changedFields: string[] = [];

    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

    for (const key of allKeys) {
      if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
        changedFields.push(key);
      }
    }

    return changedFields;
  }
}
