import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Listing } from '../listings/listing.entity';
import { ListingVersion } from '../listings/listing-version.entity';
import { PerformanceMetricSnapshot } from '../listings/performance-metric-snapshot.entity';
import { Store } from '../stores/store.entity';
import { OptimizationDimension, OptimizationTrigger } from '../../common/enums/listing.enum';

export interface OptimizationOpportunity {
  listingId: string;
  trigger: OptimizationTrigger;
  triggerDetails: string;
  dimensions: OptimizationDimension[];
  priority: 'high' | 'medium' | 'low';
  currentValue?: any;
  suggestedAction?: string;
  estimatedImpact?: string;
}

export interface GeneratedOptimization {
  dimensions: OptimizationDimension[];
  changes: Record<string, { before: any; after: any }>;
  aiReasoning: string;
  aiAnalysis: Record<string, any>;
  newTitle?: string;
  newDescription?: string;
  newPrice?: number;
  newItemSpecifics?: Record<string, string>;
}

/**
 * Service for analyzing listings and generating optimization recommendations
 * Uses GPT-4 to suggest improvements based on performance data
 */
@Injectable()
export class OptimizationAnalyzer {
  private readonly logger = new Logger(OptimizationAnalyzer.name);

  constructor(
    @InjectRepository(Listing)
    private readonly listingsRepository: Repository<Listing>,
    @InjectRepository(ListingVersion)
    private readonly versionsRepository: Repository<ListingVersion>,
    @InjectRepository(PerformanceMetricSnapshot)
    private readonly metricsRepository: Repository<PerformanceMetricSnapshot>,
    @InjectRepository(Store)
    private readonly storesRepository: Repository<Store>,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Identify optimization opportunities for a listing
   */
  async identifyOpportunities(listingId: string): Promise<OptimizationOpportunity[]> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      return [];
    }

    const store = await this.storesRepository.findOne({
      where: { id: listing.storeId },
    });

    const opportunities: OptimizationOpportunity[] = [];

    // Get recent metrics
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const metrics = await this.metricsRepository.find({
      where: {
        listingId,
        snapshotDate: MoreThanOrEqual(thirtyDaysAgo),
      },
      order: { snapshotDate: 'DESC' },
    });

    const recentMetrics = metrics.slice(0, 7);
    const totalImpressions = recentMetrics.reduce((sum, m) => sum + m.impressions, 0);
    const avgCTR = recentMetrics.length > 0
      ? recentMetrics.reduce((sum, m) => sum + m.clickThroughRate, 0) / recentMetrics.length
      : 0;
    const totalPageViews = recentMetrics.reduce((sum, m) => sum + m.pageViews, 0);
    const totalSales = recentMetrics.reduce((sum, m) => sum + m.quantitySold, 0);
    const totalWatchers = recentMetrics[0]?.watchers || 0;

    const thresholds = {
      lowImpressions: store?.settings?.lowImpressionsThreshold || 100,
      lowCTR: store?.settings?.lowCtrThreshold || 1.0,
    };

    // Check: Low Impressions
    if (totalImpressions < thresholds.lowImpressions) {
      opportunities.push({
        listingId,
        trigger: OptimizationTrigger.LOW_IMPRESSIONS,
        triggerDetails: `Only ${totalImpressions} impressions in past 7 days (threshold: ${thresholds.lowImpressions})`,
        dimensions: [OptimizationDimension.TITLE, OptimizationDimension.CATEGORY],
        priority: 'high',
        currentValue: totalImpressions,
        suggestedAction: 'Improve title keywords and verify category placement',
        estimatedImpact: 'Could increase visibility by 50-200%',
      });
    }

    // Check: Low CTR (has impressions but few clicks)
    if (totalImpressions >= thresholds.lowImpressions && avgCTR < thresholds.lowCTR) {
      opportunities.push({
        listingId,
        trigger: OptimizationTrigger.LOW_CTR,
        triggerDetails: `CTR of ${avgCTR.toFixed(2)}% is below threshold of ${thresholds.lowCTR}%`,
        dimensions: [OptimizationDimension.TITLE, OptimizationDimension.IMAGES, OptimizationDimension.PRICE],
        priority: 'high',
        currentValue: avgCTR,
        suggestedAction: 'Improve main image and adjust price competitiveness',
        estimatedImpact: 'Could double click-through rate',
      });
    }

    // Check: High Views, Low Sales (conversion problem)
    if (totalPageViews > 50 && totalSales === 0) {
      opportunities.push({
        listingId,
        trigger: OptimizationTrigger.HIGH_VIEWS_LOW_SALES,
        triggerDetails: `${totalPageViews} views but no sales in past 7 days`,
        dimensions: [OptimizationDimension.PRICE, OptimizationDimension.DESCRIPTION, OptimizationDimension.ITEM_SPECIFICS],
        priority: 'high',
        currentValue: totalPageViews,
        suggestedAction: 'Consider price reduction or improve description detail',
        estimatedImpact: 'Converting even 1% of views could result in sales',
      });
    }

    // Check: High Watchers, Low Sales
    if (totalWatchers >= 5 && totalSales === 0) {
      opportunities.push({
        listingId,
        trigger: OptimizationTrigger.HIGH_WATCHERS_LOW_SALES,
        triggerDetails: `${totalWatchers} watchers but no sales - buyers are interested but not converting`,
        dimensions: [OptimizationDimension.PRICE],
        priority: 'medium',
        currentValue: totalWatchers,
        suggestedAction: 'Small price reduction could trigger watcher purchases',
        estimatedImpact: 'Could convert 10-20% of watchers to buyers',
      });
    }

    return opportunities;
  }

  /**
   * Generate optimization recommendations using AI
   */
  async generateOptimization(
    listingId: string,
    opportunities: OptimizationOpportunity[],
  ): Promise<GeneratedOptimization | null> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing || opportunities.length === 0) {
      return null;
    }

    // Get current version for reference
    const currentVersion = await this.versionsRepository.findOne({
      where: { listingId, versionNumber: listing.currentVersionId ? parseInt(listing.currentVersionId) : 1 },
    });

    // Determine which dimensions to optimize
    const dimensionsToOptimize = new Set<OptimizationDimension>();
    for (const opp of opportunities) {
      opp.dimensions.forEach(d => dimensionsToOptimize.add(d));
    }

    const changes: Record<string, { before: any; after: any }> = {};
    const aiAnalysis: Record<string, any> = {
      opportunities: opportunities.map(o => ({
        trigger: o.trigger,
        details: o.triggerDetails,
        priority: o.priority,
      })),
      analyzedAt: new Date().toISOString(),
    };

    let newTitle: string | undefined;
    let newDescription: string | undefined;
    let newPrice: number | undefined;

    // For now, generate rule-based suggestions
    // In production, this would call OpenAI API

    if (dimensionsToOptimize.has(OptimizationDimension.TITLE)) {
      // Title optimization suggestions
      const currentTitle = listing.title;
      newTitle = this.generateImprovedTitle(currentTitle, listing);
      if (newTitle !== currentTitle) {
        changes.title = { before: currentTitle, after: newTitle };
      }
    }

    if (dimensionsToOptimize.has(OptimizationDimension.PRICE)) {
      // Price optimization - suggest small reduction
      const currentPrice = Number(listing.price);
      const suggestedPrice = Math.round(currentPrice * 0.95 * 100) / 100; // 5% reduction
      if (suggestedPrice !== currentPrice) {
        newPrice = suggestedPrice;
        changes.price = { before: currentPrice, after: suggestedPrice };
      }
    }

    if (Object.keys(changes).length === 0) {
      return null;
    }

    return {
      dimensions: Array.from(dimensionsToOptimize),
      changes,
      aiReasoning: this.generateReasoning(opportunities, changes),
      aiAnalysis,
      newTitle,
      newDescription,
      newPrice,
    };
  }

  /**
   * Check if a listing is in cooldown for a specific dimension
   */
  async isInCooldown(listingId: string, dimension: OptimizationDimension): Promise<boolean> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      return false;
    }

    const store = await this.storesRepository.findOne({
      where: { id: listing.storeId },
    });

    const cooldownHours = {
      [OptimizationDimension.PRICE]: store?.settings?.priceCooldownHours || 24,
      [OptimizationDimension.TITLE]: store?.settings?.titleCooldownHours || 48,
      [OptimizationDimension.DESCRIPTION]: store?.settings?.descriptionCooldownHours || 72,
    };

    const cooldownMs = (cooldownHours[dimension] || 24) * 60 * 60 * 1000;
    const now = Date.now();

    switch (dimension) {
      case OptimizationDimension.PRICE:
        return listing.lastPriceChangeAt
          ? (now - new Date(listing.lastPriceChangeAt).getTime()) < cooldownMs
          : false;
      case OptimizationDimension.TITLE:
        return listing.lastTitleChangeAt
          ? (now - new Date(listing.lastTitleChangeAt).getTime()) < cooldownMs
          : false;
      case OptimizationDimension.DESCRIPTION:
        return listing.lastDescriptionChangeAt
          ? (now - new Date(listing.lastDescriptionChangeAt).getTime()) < cooldownMs
          : false;
      default:
        return false;
    }
  }

  private generateImprovedTitle(currentTitle: string, listing: Listing): string {
    // Simple rule-based title improvements
    // In production, this would use GPT-4

    let improved = currentTitle;

    // Ensure proper capitalization
    improved = improved
      .split(' ')
      .map(word => {
        if (['and', 'or', 'the', 'a', 'an', 'for', 'in', 'on', 'at', 'to'].includes(word.toLowerCase())) {
          return word.toLowerCase();
        }
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(' ');

    // Capitalize first word
    improved = improved.charAt(0).toUpperCase() + improved.slice(1);

    return improved;
  }

  private generateReasoning(
    opportunities: OptimizationOpportunity[],
    changes: Record<string, { before: any; after: any }>,
  ): string {
    const reasons: string[] = [];

    for (const opp of opportunities) {
      switch (opp.trigger) {
        case OptimizationTrigger.LOW_IMPRESSIONS:
          reasons.push('Low search visibility detected. Title improvements can help the listing appear in more searches.');
          break;
        case OptimizationTrigger.LOW_CTR:
          reasons.push('Buyers are seeing the listing but not clicking. Improving title clarity and main image can increase engagement.');
          break;
        case OptimizationTrigger.HIGH_VIEWS_LOW_SALES:
          reasons.push('Buyers are viewing but not purchasing. A small price adjustment may help convert interested buyers.');
          break;
        case OptimizationTrigger.HIGH_WATCHERS_LOW_SALES:
          reasons.push('Multiple watchers indicate strong interest. A price reduction could trigger purchase decisions.');
          break;
      }
    }

    return reasons.join(' ');
  }

  /**
   * Analyze listing and return opportunities (for optimization worker)
   */
  async analyzeListing(listingId: string): Promise<OptimizationOpportunity[]> {
    return this.identifyOpportunities(listingId);
  }
}

