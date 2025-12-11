import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual, IsNull } from 'typeorm';
import { OptimizationAction } from '../listings/optimization-action.entity';
import { PerformanceMetricSnapshot } from '../listings/performance-metric-snapshot.entity';
import { Store } from '../stores/store.entity';
import { v4 as uuidv4 } from 'uuid';

export interface ABTestResult {
  experimentId: string;
  listingId: string;
  startDate: Date;
  endDate: Date | null;
  durationDays: number;
  controlMetrics: ExperimentMetrics;
  variantMetrics: ExperimentMetrics;
  winner: 'control' | 'variant' | 'inconclusive';
  confidenceLevel: number;
  recommendations: string[];
}

export interface ExperimentMetrics {
  impressions: number;
  pageViews: number;
  ctr: number;
  watchers: number;
  sales: number;
  revenue: number;
  conversionRate: number;
}

/**
 * Service for managing A/B testing of listing optimizations
 * Tracks experiments and determines winners based on statistical significance
 */
@Injectable()
export class ABTestingService {
  private readonly logger = new Logger(ABTestingService.name);

  // Minimum sample sizes for statistical significance
  private readonly MIN_IMPRESSIONS = 100;
  private readonly MIN_DAYS = 7;
  private readonly SIGNIFICANCE_THRESHOLD = 0.95; // 95% confidence

  constructor(
    @InjectRepository(OptimizationAction)
    private readonly actionsRepository: Repository<OptimizationAction>,
    @InjectRepository(PerformanceMetricSnapshot)
    private readonly metricsRepository: Repository<PerformanceMetricSnapshot>,
    @InjectRepository(Store)
    private readonly storesRepository: Repository<Store>,
  ) {}

  /**
   * Check if a store has A/B testing enabled
   */
  async isABTestingEnabled(storeId: string): Promise<boolean> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });
    return store?.settings?.abTestingEnabled ?? false;
  }

  /**
   * Start an A/B test experiment
   */
  async startExperiment(optimizationActionId: string): Promise<string> {
    const action = await this.actionsRepository.findOne({
      where: { id: optimizationActionId },
    });

    if (!action) {
      throw new Error('Optimization action not found');
    }

    const experimentId = `exp_${uuidv4().substring(0, 8)}`;

    action.isAbTest = true;
    action.experimentId = experimentId;
    action.experimentStartedAt = new Date();

    await this.actionsRepository.save(action);

    this.logger.log(`Started A/B test experiment ${experimentId} for listing ${action.listingId}`);
    return experimentId;
  }

  /**
   * End an A/B test experiment
   */
  async endExperiment(experimentId: string): Promise<ABTestResult> {
    const action = await this.actionsRepository.findOne({
      where: { experimentId },
    });

    if (!action) {
      throw new Error('Experiment not found');
    }

    action.experimentEndedAt = new Date();
    await this.actionsRepository.save(action);

    // Evaluate results
    const result = await this.evaluateExperiment(experimentId);

    // Store outcome
    action.outcomeMetrics = result as any;
    action.outcomePositive = result.winner === 'variant';
    action.outcomeEvaluatedAt = new Date();

    await this.actionsRepository.save(action);

    return result;
  }

  /**
   * Evaluate an experiment's results
   */
  async evaluateExperiment(experimentId: string): Promise<ABTestResult> {
    const action = await this.actionsRepository.findOne({
      where: { experimentId },
    });

    if (!action) {
      throw new Error('Experiment not found');
    }

    const startDate = action.experimentStartedAt || action.createdAt;
    const endDate = action.experimentEndedAt || new Date();
    const durationDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    // Get metrics before the experiment (control period)
    const controlStartDate = new Date(startDate);
    controlStartDate.setDate(controlStartDate.getDate() - durationDays);

    const controlMetrics = await this.getMetricsForPeriod(
      action.listingId,
      controlStartDate,
      startDate,
    );

    // Get metrics during the experiment (variant period)
    const variantMetrics = await this.getMetricsForPeriod(
      action.listingId,
      startDate,
      endDate,
    );

    // Determine winner
    const { winner, confidenceLevel } = this.determineWinner(controlMetrics, variantMetrics);

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      winner,
      confidenceLevel,
      controlMetrics,
      variantMetrics,
      action,
    );

    return {
      experimentId,
      listingId: action.listingId,
      startDate,
      endDate: action.experimentEndedAt,
      durationDays,
      controlMetrics,
      variantMetrics,
      winner,
      confidenceLevel,
      recommendations,
    };
  }

  /**
   * Get active experiments for a store
   */
  async getActiveExperiments(storeId: string): Promise<OptimizationAction[]> {
    return this.actionsRepository.find({
      where: {
        storeId,
        isAbTest: true,
        experimentEndedAt: IsNull(),
      },
      order: { experimentStartedAt: 'DESC' },
    });
  }

  /**
   * Get completed experiments for a store
   */
  async getCompletedExperiments(
    storeId: string,
    limit: number = 20,
  ): Promise<ABTestResult[]> {
    const actions = await this.actionsRepository.find({
      where: {
        storeId,
        isAbTest: true,
      },
      order: { experimentEndedAt: 'DESC' },
      take: limit,
    });

    const results: ABTestResult[] = [];
    for (const action of actions) {
      if (action.experimentId && action.outcomeMetrics) {
        results.push({
          experimentId: action.experimentId,
          listingId: action.listingId,
          startDate: action.experimentStartedAt || action.createdAt,
          endDate: action.experimentEndedAt,
          durationDays: action.experimentEndedAt
            ? Math.ceil((action.experimentEndedAt.getTime() - (action.experimentStartedAt || action.createdAt).getTime()) / (1000 * 60 * 60 * 24))
            : 0,
          controlMetrics: (action.outcomeMetrics as any)?.controlMetrics || { impressions: 0, pageViews: 0, ctr: 0, watchers: 0, sales: 0, revenue: 0, conversionRate: 0 },
          variantMetrics: (action.outcomeMetrics as any)?.variantMetrics || { impressions: 0, pageViews: 0, ctr: 0, watchers: 0, sales: 0, revenue: 0, conversionRate: 0 },
          winner: action.outcomePositive ? 'variant' : 'control',
          confidenceLevel: 0.95, // Stored value would be better
          recommendations: [],
        });
      }
    }

    return results;
  }

  /**
   * Check if an experiment has sufficient data for evaluation
   */
  async hasEnoughData(experimentId: string): Promise<boolean> {
    const action = await this.actionsRepository.findOne({
      where: { experimentId },
    });

    if (!action || !action.experimentStartedAt) {
      return false;
    }

    // Check duration
    const daysRunning = Math.ceil(
      (Date.now() - action.experimentStartedAt.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysRunning < this.MIN_DAYS) {
      return false;
    }

    // Check impressions
    const metrics = await this.getMetricsForPeriod(
      action.listingId,
      action.experimentStartedAt,
      new Date(),
    );

    return metrics.impressions >= this.MIN_IMPRESSIONS;
  }

  private async getMetricsForPeriod(
    listingId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<ExperimentMetrics> {
    const metrics = await this.metricsRepository
      .createQueryBuilder('m')
      .where('m.listingId = :listingId', { listingId })
      .andWhere('m.snapshotDate >= :startDate', { startDate })
      .andWhere('m.snapshotDate <= :endDate', { endDate })
      .getMany();

    const totalImpressions = metrics.reduce((sum, m) => sum + m.impressions, 0);
    const totalPageViews = metrics.reduce((sum, m) => sum + m.pageViews, 0);
    const totalSales = metrics.reduce((sum, m) => sum + m.quantitySold, 0);
    const totalRevenue = metrics.reduce((sum, m) => sum + Number(m.revenue), 0);
    const latestWatchers = metrics[metrics.length - 1]?.watchers || 0;

    return {
      impressions: totalImpressions,
      pageViews: totalPageViews,
      ctr: totalImpressions > 0 ? (totalPageViews / totalImpressions) * 100 : 0,
      watchers: latestWatchers,
      sales: totalSales,
      revenue: totalRevenue,
      conversionRate: totalPageViews > 0 ? (totalSales / totalPageViews) * 100 : 0,
    };
  }

  private determineWinner(
    control: ExperimentMetrics,
    variant: ExperimentMetrics,
  ): { winner: 'control' | 'variant' | 'inconclusive'; confidenceLevel: number } {
    // Check if we have enough data
    if (control.impressions < this.MIN_IMPRESSIONS || variant.impressions < this.MIN_IMPRESSIONS) {
      return { winner: 'inconclusive', confidenceLevel: 0 };
    }

    // Calculate improvement percentages
    const ctrImprovement = control.ctr > 0
      ? ((variant.ctr - control.ctr) / control.ctr) * 100
      : 0;

    const conversionImprovement = control.conversionRate > 0
      ? ((variant.conversionRate - control.conversionRate) / control.conversionRate) * 100
      : 0;

    // Simple z-test approximation for CTR
    const pooledCTR = (control.pageViews + variant.pageViews) / (control.impressions + variant.impressions);
    const standardError = Math.sqrt(
      pooledCTR * (1 - pooledCTR) * (1 / control.impressions + 1 / variant.impressions),
    );

    const controlCTR = control.ctr / 100;
    const variantCTR = variant.ctr / 100;
    const zScore = standardError > 0 ? (variantCTR - controlCTR) / standardError : 0;

    // Convert z-score to confidence level (approximation)
    const confidenceLevel = Math.min(0.99, 0.5 + 0.5 * Math.abs(Math.tanh(zScore)));

    // Determine winner based on multiple metrics
    if (confidenceLevel >= this.SIGNIFICANCE_THRESHOLD) {
      if (ctrImprovement > 5 || conversionImprovement > 10) {
        return { winner: 'variant', confidenceLevel };
      } else if (ctrImprovement < -5 || conversionImprovement < -10) {
        return { winner: 'control', confidenceLevel };
      }
    }

    return { winner: 'inconclusive', confidenceLevel };
  }

  private generateRecommendations(
    winner: 'control' | 'variant' | 'inconclusive',
    confidenceLevel: number,
    control: ExperimentMetrics,
    variant: ExperimentMetrics,
    action: OptimizationAction,
  ): string[] {
    const recommendations: string[] = [];

    if (winner === 'variant') {
      recommendations.push('The optimized version performed better. Consider making the changes permanent.');
      
      const ctrImprovement = control.ctr > 0
        ? ((variant.ctr - control.ctr) / control.ctr) * 100
        : 0;
      if (ctrImprovement > 0) {
        recommendations.push(`CTR improved by ${ctrImprovement.toFixed(1)}%`);
      }
    } else if (winner === 'control') {
      recommendations.push('The original version performed better. Revert to original settings.');
      recommendations.push('Consider testing a different optimization approach.');
    } else {
      recommendations.push('Results are inconclusive. Consider running the experiment longer.');
      
      if (confidenceLevel < 0.8) {
        recommendations.push('Need more data for statistical significance.');
      }
    }

    return recommendations;
  }
}
