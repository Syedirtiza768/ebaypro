import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { PerformanceMetricSnapshot } from '../listings/performance-metric-snapshot.entity';
import { Store } from '../stores/store.entity';
import { ListingHealthState } from '../../common/enums/listing.enum';

export interface HealthScoreResult {
  score: number;
  state: ListingHealthState;
  factors: HealthFactor[];
  recommendations: string[];
}

export interface HealthFactor {
  name: string;
  weight: number;
  score: number;
  message: string;
}

/**
 * Service for calculating listing health scores based on performance metrics
 * Health score is 0-100, with thresholds configured per store
 */
@Injectable()
export class HealthScoringService {
  private readonly logger = new Logger(HealthScoringService.name);

  constructor(
    @InjectRepository(Listing)
    private readonly listingsRepository: Repository<Listing>,
    @InjectRepository(PerformanceMetricSnapshot)
    private readonly metricsRepository: Repository<PerformanceMetricSnapshot>,
  ) {}

  // Default weights for different factors
  private readonly FACTOR_WEIGHTS = {
    impressions: 0.20,
    ctr: 0.25,
    watchers: 0.15,
    conversionRate: 0.25,
    ageVsViews: 0.10,
    competitiveness: 0.05,
  };

  // Benchmarks for normalization (will be dynamic per category in future)
  private readonly BENCHMARKS = {
    impressions7Day: 100,      // Minimum healthy impressions per week
    ctrHealthy: 2.0,           // 2% CTR is healthy
    watchersPerView: 0.05,     // 5% of views should result in watchers
    conversionRateGood: 1.0,   // 1% conversion rate is good
    maxAge: 90,                // Listings over 90 days start losing points
  };

  /**
   * Calculate health score for a listing based on recent metrics
   */
  calculateHealthScore(
    listing: Listing,
    recentMetrics: PerformanceMetricSnapshot[],
    storeSettings: Store['settings'],
  ): HealthScoreResult {
    const factors: HealthFactor[] = [];
    const recommendations: string[] = [];

    // Aggregate metrics from the past 7 days
    const metrics7Day = this.aggregateMetrics(recentMetrics, 7);
    const metrics30Day = this.aggregateMetrics(recentMetrics, 30);

    // 1. Impressions Factor (20%)
    const impressionsFactor = this.calculateImpressionsFactor(metrics7Day);
    factors.push(impressionsFactor);
    if (impressionsFactor.score < 50) {
      recommendations.push('Consider improving title keywords for better search visibility');
    }

    // 2. Click-Through Rate Factor (25%)
    const ctrFactor = this.calculateCTRFactor(metrics7Day);
    factors.push(ctrFactor);
    if (ctrFactor.score < 50) {
      recommendations.push('Improve main image quality or adjust price to increase click-through rate');
    }

    // 3. Watchers Factor (15%)
    const watchersFactor = this.calculateWatchersFactor(metrics7Day);
    factors.push(watchersFactor);
    if (watchersFactor.score < 50) {
      recommendations.push('Consider enabling Best Offer to convert watchers to buyers');
    }

    // 4. Conversion Rate Factor (25%)
    const conversionFactor = this.calculateConversionFactor(metrics30Day);
    factors.push(conversionFactor);
    if (conversionFactor.score < 50) {
      recommendations.push('Review pricing strategy - high views but low sales suggests price may be too high');
    }

    // 5. Age vs Views Factor (10%)
    const ageFactor = this.calculateAgeFactor(listing, metrics30Day);
    factors.push(ageFactor);
    if (ageFactor.score < 50) {
      recommendations.push('Listing is aging without sufficient activity - consider refreshing content');
    }

    // 6. Competitiveness Factor (5%)
    const competitiveFactor = this.calculateCompetitivenessFactor(metrics7Day);
    factors.push(competitiveFactor);
    if (competitiveFactor.score < 50) {
      recommendations.push('Price appears high compared to competitors');
    }

    // Calculate weighted total score
    const totalScore = factors.reduce((sum, factor) => sum + factor.score * factor.weight, 0);
    const normalizedScore = Math.round(Math.min(100, Math.max(0, totalScore)));

    // Determine health state based on thresholds
    const state = this.determineHealthState(normalizedScore, storeSettings);

    return {
      score: normalizedScore,
      state,
      factors,
      recommendations: recommendations.slice(0, 3), // Top 3 recommendations
    };
  }

  /**
   * Aggregate metrics over a number of days
   */
  private aggregateMetrics(metrics: PerformanceMetricSnapshot[], days: number): AggregatedMetrics {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const relevantMetrics = metrics.filter(m => new Date(m.snapshotDate) >= cutoffDate);

    if (relevantMetrics.length === 0) {
      return {
        impressions: 0,
        pageViews: 0,
        ctr: 0,
        watchers: 0,
        watchersAdded: 0,
        quantitySold: 0,
        revenue: 0,
        conversionRate: 0,
        competitorAvgPrice: null,
        daysOfData: 0,
      };
    }

    const latestMetric = relevantMetrics[0];

    return {
      impressions: relevantMetrics.reduce((sum, m) => sum + m.impressions, 0),
      pageViews: relevantMetrics.reduce((sum, m) => sum + m.pageViews, 0),
      ctr: latestMetric.clickThroughRate,
      watchers: latestMetric.watchers,
      watchersAdded: relevantMetrics.reduce((sum, m) => sum + m.watchersAdded, 0),
      quantitySold: relevantMetrics.reduce((sum, m) => sum + m.quantitySold, 0),
      revenue: relevantMetrics.reduce((sum, m) => sum + Number(m.revenue), 0),
      conversionRate: latestMetric.conversionRate,
      competitorAvgPrice: latestMetric.competitorAvgPrice,
      daysOfData: relevantMetrics.length,
    };
  }

  private calculateImpressionsFactor(metrics: AggregatedMetrics): HealthFactor {
    // Score based on weekly impressions
    const ratio = metrics.impressions / this.BENCHMARKS.impressions7Day;
    const score = Math.min(100, ratio * 100);

    return {
      name: 'Impressions',
      weight: this.FACTOR_WEIGHTS.impressions,
      score,
      message: metrics.impressions < this.BENCHMARKS.impressions7Day
        ? `Low visibility (${metrics.impressions} impressions in 7 days)`
        : `Good visibility (${metrics.impressions} impressions in 7 days)`,
    };
  }

  private calculateCTRFactor(metrics: AggregatedMetrics): HealthFactor {
    if (metrics.impressions === 0) {
      return {
        name: 'Click-Through Rate',
        weight: this.FACTOR_WEIGHTS.ctr,
        score: 0,
        message: 'No impressions to calculate CTR',
      };
    }

    const ratio = metrics.ctr / this.BENCHMARKS.ctrHealthy;
    const score = Math.min(100, ratio * 100);

    return {
      name: 'Click-Through Rate',
      weight: this.FACTOR_WEIGHTS.ctr,
      score,
      message: metrics.ctr < this.BENCHMARKS.ctrHealthy
        ? `Below average CTR (${metrics.ctr.toFixed(2)}%)`
        : `Good CTR (${metrics.ctr.toFixed(2)}%)`,
    };
  }

  private calculateWatchersFactor(metrics: AggregatedMetrics): HealthFactor {
    if (metrics.pageViews === 0) {
      return {
        name: 'Watchers',
        weight: this.FACTOR_WEIGHTS.watchers,
        score: 50, // Neutral if no views
        message: 'No page views yet',
      };
    }

    const watcherRatio = metrics.watchersAdded / metrics.pageViews;
    const ratio = watcherRatio / this.BENCHMARKS.watchersPerView;
    const score = Math.min(100, ratio * 100);

    return {
      name: 'Watchers',
      weight: this.FACTOR_WEIGHTS.watchers,
      score,
      message: `${metrics.watchers} watchers (${(watcherRatio * 100).toFixed(1)}% of viewers)`,
    };
  }

  private calculateConversionFactor(metrics: AggregatedMetrics): HealthFactor {
    if (metrics.pageViews === 0) {
      return {
        name: 'Conversion Rate',
        weight: this.FACTOR_WEIGHTS.conversionRate,
        score: 50, // Neutral if no views
        message: 'No page views to calculate conversion',
      };
    }

    const ratio = metrics.conversionRate / this.BENCHMARKS.conversionRateGood;
    const score = Math.min(100, ratio * 100);

    return {
      name: 'Conversion Rate',
      weight: this.FACTOR_WEIGHTS.conversionRate,
      score,
      message: metrics.quantitySold > 0
        ? `${metrics.quantitySold} sold (${metrics.conversionRate.toFixed(2)}% conversion)`
        : 'No sales yet',
    };
  }

  private calculateAgeFactor(listing: Listing, metrics: AggregatedMetrics): HealthFactor {
    const ageInDays = Math.floor((Date.now() - new Date(listing.createdAt).getTime()) / (1000 * 60 * 60 * 24));
    
    // If old but getting good activity, don't penalize
    if (metrics.pageViews > 50 || metrics.quantitySold > 0) {
      return {
        name: 'Listing Age',
        weight: this.FACTOR_WEIGHTS.ageVsViews,
        score: 100,
        message: `Active listing (${ageInDays} days old with good engagement)`,
      };
    }

    // Penalize old listings with low activity
    const agePenalty = Math.max(0, 100 - ((ageInDays / this.BENCHMARKS.maxAge) * 100));

    return {
      name: 'Listing Age',
      weight: this.FACTOR_WEIGHTS.ageVsViews,
      score: agePenalty,
      message: ageInDays > this.BENCHMARKS.maxAge
        ? `Stale listing (${ageInDays} days old with low activity)`
        : `Listing is ${ageInDays} days old`,
    };
  }

  private calculateCompetitivenessFactor(metrics: AggregatedMetrics): HealthFactor {
    if (!metrics.competitorAvgPrice) {
      return {
        name: 'Price Competitiveness',
        weight: this.FACTOR_WEIGHTS.competitiveness,
        score: 75, // Neutral-good if no competitor data
        message: 'No competitor pricing data available',
      };
    }

    // This would need actual listing price - placeholder logic
    return {
      name: 'Price Competitiveness',
      weight: this.FACTOR_WEIGHTS.competitiveness,
      score: 75,
      message: 'Price is competitive',
    };
  }

  private determineHealthState(score: number, storeSettings: Store['settings']): ListingHealthState {
    const optimizeThreshold = storeSettings?.healthScoreOptimizeThreshold ?? 50;
    const criticalThreshold = storeSettings?.healthScoreCriticalThreshold ?? 30;
    const watchThreshold = 70; // Fixed watch threshold

    if (score >= watchThreshold) {
      return ListingHealthState.HEALTHY;
    } else if (score >= optimizeThreshold) {
      return ListingHealthState.WATCH;
    } else if (score >= criticalThreshold) {
      return ListingHealthState.OPTIMIZE;
    } else {
      return ListingHealthState.CRITICAL;
    }
  }

  /**
   * Calculate score for a listing by ID (simplified interface for workers)
   */
  async calculateScore(listingId: string): Promise<number> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['store'],
    });

    if (!listing) {
      throw new Error(`Listing not found: ${listingId}`);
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

    const result = this.calculateHealthScore(listing, metrics, listing.store?.settings || {} as any);
    return result.score;
  }
}

interface AggregatedMetrics {
  impressions: number;
  pageViews: number;
  ctr: number;
  watchers: number;
  watchersAdded: number;
  quantitySold: number;
  revenue: number;
  conversionRate: number;
  competitorAvgPrice: number | null;
  daysOfData: number;
}
