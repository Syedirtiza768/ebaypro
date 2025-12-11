import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, MoreThan } from 'typeorm';
import { OptimizationAction } from '../listings/optimization-action.entity';
import { ListingVersion } from '../listings/listing-version.entity';
import { Listing } from '../listings/listing.entity';
import { Store } from '../stores/store.entity';
import { OptimizationAnalyzer, OptimizationOpportunity, GeneratedOptimization } from './optimization-analyzer.service';
import { ABTestingService } from './ab-testing.service';
import { 
  OptimizationTrigger, 
  OptimizationDimension, 
  OptimizationActionStatus,
  ListingPublishStatus,
} from '../../common/enums/listing.enum';

export interface OptimizationSummary {
  storeId: string;
  pendingApproval: number;
  approved: number;
  applied: number;
  rejected: number;
  activeExperiments: number;
  listingsWithOpportunities: number;
}

export interface OptimizationActionDetail {
  id: string;
  listingId: string;
  listingTitle: string;
  trigger: OptimizationTrigger;
  dimensions: OptimizationDimension[];
  status: OptimizationActionStatus;
  changes: Record<string, { before: any; after: any }>;
  aiReasoning: string;
  isAbTest: boolean;
  createdAt: Date;
  expiresAt: Date | null;
}

@Injectable()
export class OptimizationService {
  private readonly logger = new Logger(OptimizationService.name);

  constructor(
    @InjectRepository(OptimizationAction)
    private readonly actionsRepository: Repository<OptimizationAction>,
    @InjectRepository(ListingVersion)
    private readonly versionsRepository: Repository<ListingVersion>,
    @InjectRepository(Listing)
    private readonly listingsRepository: Repository<Listing>,
    @InjectRepository(Store)
    private readonly storesRepository: Repository<Store>,
    private readonly analyzer: OptimizationAnalyzer,
    private readonly abTestingService: ABTestingService,
  ) {}

  /**
   * Get optimization summary for a store
   */
  async getStoreSummary(storeId: string): Promise<OptimizationSummary> {
    const [pending, approved, applied, rejected, activeExperiments] = await Promise.all([
      this.actionsRepository.count({
        where: { storeId, status: OptimizationActionStatus.PENDING_APPROVAL },
      }),
      this.actionsRepository.count({
        where: { storeId, status: OptimizationActionStatus.APPROVED },
      }),
      this.actionsRepository.count({
        where: { storeId, status: OptimizationActionStatus.APPLIED },
      }),
      this.actionsRepository.count({
        where: { storeId, status: OptimizationActionStatus.REJECTED },
      }),
      this.abTestingService.getActiveExperiments(storeId).then(e => e.length),
    ]);

    // Count listings with optimization opportunities
    const listings = await this.listingsRepository.find({
      where: {
        storeId,
        publishStatus: ListingPublishStatus.PUBLISHED,
      },
    });

    let listingsWithOpportunities = 0;
    for (const listing of listings) {
      const opportunities = await this.analyzer.identifyOpportunities(listing.id);
      if (opportunities.length > 0) {
        listingsWithOpportunities++;
      }
    }

    return {
      storeId,
      pendingApproval: pending,
      approved,
      applied,
      rejected,
      activeExperiments,
      listingsWithOpportunities,
    };
  }

  /**
   * Get pending optimization actions for a store
   */
  async getPendingActions(storeId: string): Promise<OptimizationActionDetail[]> {
    const actions = await this.actionsRepository.find({
      where: {
        storeId,
        status: OptimizationActionStatus.PENDING_APPROVAL,
      },
      order: { createdAt: 'DESC' },
    });

    return this.enrichActions(actions);
  }

  /**
   * Get all actions for a listing
   */
  async getActionsForListing(listingId: string): Promise<OptimizationActionDetail[]> {
    const actions = await this.actionsRepository.find({
      where: { listingId },
      order: { createdAt: 'DESC' },
    });

    return this.enrichActions(actions);
  }

  /**
   * Create a new optimization action from analysis
   */
  async createOptimizationAction(
    listingId: string,
    trigger: OptimizationTrigger,
    triggerDetails: string,
  ): Promise<OptimizationAction | null> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException(`Listing not found: ${listingId}`);
    }

    // Identify opportunities
    const opportunities = await this.analyzer.identifyOpportunities(listingId);
    if (opportunities.length === 0) {
      this.logger.log(`No optimization opportunities found for listing ${listingId}`);
      return null;
    }

    // Check cooldowns for each dimension
    const validOpportunities: OptimizationOpportunity[] = [];
    for (const opp of opportunities) {
      const cooldownDimensions: OptimizationDimension[] = [];
      for (const dim of opp.dimensions) {
        const inCooldown = await this.analyzer.isInCooldown(listingId, dim);
        if (!inCooldown) {
          cooldownDimensions.push(dim);
        }
      }
      if (cooldownDimensions.length > 0) {
        validOpportunities.push({
          ...opp,
          dimensions: cooldownDimensions,
        });
      }
    }

    if (validOpportunities.length === 0) {
      this.logger.log(`All dimensions in cooldown for listing ${listingId}`);
      return null;
    }

    // Generate optimization
    const optimization = await this.analyzer.generateOptimization(listingId, validOpportunities);
    if (!optimization) {
      return null;
    }

    // Get current version
    const currentVersion = await this.versionsRepository.findOne({
      where: { listingId },
      order: { versionNumber: 'DESC' },
    });

    // Create proposed version
    const newVersionNumber = (currentVersion?.versionNumber || 0) + 1;
    
    const versionData: Partial<ListingVersion> = {
      listingId,
      versionNumber: newVersionNumber,
      title: optimization.newTitle || listing.title,
      description: optimization.newDescription || listing.description,
      price: optimization.newPrice !== undefined ? optimization.newPrice : Number(listing.price),
      ebayCategoryId: listing.ebayCategoryId,
      aiConfidenceScore: 0.8, // Placeholder
      changeReason: 'AI optimization',
      changedDimensions: optimization.dimensions.join(','),
      isAiGenerated: true,
    };

    // Handle itemSpecifics properly
    if (optimization.newItemSpecifics) {
      versionData.itemSpecifics = Array.isArray(optimization.newItemSpecifics) 
        ? optimization.newItemSpecifics 
        : [];
    } else if (currentVersion?.itemSpecifics) {
      versionData.itemSpecifics = currentVersion.itemSpecifics;
    }

    const proposedVersion = this.versionsRepository.create(versionData);

    const savedProposedVersion = await this.versionsRepository.save(proposedVersion);

    // Determine if auto-approve
    const store = await this.storesRepository.findOne({
      where: { id: listing.storeId },
    });

    const shouldAutoApprove = store?.settings?.autoApplyRecommendations ?? false;

    // Convert changes to array format
    let changesArray: { dimension: string; before: string; after: string; }[] = [];
    if (optimization.changes) {
      if (Array.isArray(optimization.changes)) {
        changesArray = optimization.changes;
      } else {
        // Convert object to array
        changesArray = Object.entries(optimization.changes).map(([key, value]: [string, any]) => ({
          dimension: key,
          before: value.before,
          after: value.after,
        }));
      }
    }

    // Create optimization action
    const actionData: Partial<OptimizationAction> = {
      listingId,
      storeId: listing.storeId,
      trigger,
      triggerDetails,
      dimensions: optimization.dimensions,
      beforeVersionId: currentVersion?.id,
      proposedVersionId: savedProposedVersion.id,
      aiReasoning: optimization.aiReasoning,
      aiAnalysis: optimization.aiAnalysis,
      changes: changesArray,
      status: shouldAutoApprove
        ? OptimizationActionStatus.APPROVED
        : OptimizationActionStatus.PENDING_APPROVAL,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Expires in 7 days
    };

    const action = this.actionsRepository.create(actionData);

    const savedAction = await this.actionsRepository.save(action);

    this.logger.log(`Created optimization action ${savedAction.id} for listing ${listingId}`);
    return savedAction;
  }

  /**
   * Approve an optimization action
   */
  async approveAction(actionId: string, userId: string, asAbTest: boolean = false): Promise<OptimizationAction> {
    const action = await this.actionsRepository.findOne({
      where: { id: actionId },
    });

    if (!action) {
      throw new NotFoundException(`Action not found: ${actionId}`);
    }

    if (action.status !== OptimizationActionStatus.PENDING_APPROVAL) {
      throw new BadRequestException('Action is not pending approval');
    }

    action.status = OptimizationActionStatus.APPROVED;
    action.approvedByUserId = userId;
    action.approvedAt = new Date();

    if (asAbTest) {
      action.isAbTest = true;
      await this.abTestingService.startExperiment(actionId);
    }

    return this.actionsRepository.save(action);
  }

  /**
   * Reject an optimization action
   */
  async rejectAction(actionId: string, userId: string, reason: string): Promise<OptimizationAction> {
    const action = await this.actionsRepository.findOne({
      where: { id: actionId },
    });

    if (!action) {
      throw new NotFoundException(`Action not found: ${actionId}`);
    }

    if (action.status !== OptimizationActionStatus.PENDING_APPROVAL) {
      throw new BadRequestException('Action is not pending approval');
    }

    action.status = OptimizationActionStatus.REJECTED;
    action.rejectedAt = new Date();
    action.rejectionReason = reason;

    return this.actionsRepository.save(action);
  }

  /**
   * Apply an approved optimization action
   */
  async applyAction(actionId: string): Promise<OptimizationAction> {
    const action = await this.actionsRepository.findOne({
      where: { id: actionId },
    });

    if (!action) {
      throw new NotFoundException(`Action not found: ${actionId}`);
    }

    if (action.status !== OptimizationActionStatus.APPROVED) {
      throw new BadRequestException('Action is not approved');
    }

    const listing = await this.listingsRepository.findOne({
      where: { id: action.listingId },
    });

    const proposedVersion = await this.versionsRepository.findOne({
      where: { id: action.proposedVersionId },
    });

    if (!listing || !proposedVersion) {
      throw new NotFoundException('Listing or version not found');
    }

    // Convert changes array to object for easier access
    const changesMap: Record<string, any> = {};
    if (Array.isArray(action.changes)) {
      action.changes.forEach((change: any) => {
        changesMap[change.dimension] = { before: change.before, after: change.after };
      });
    } else if (action.changes) {
      // Already an object
      Object.assign(changesMap, action.changes);
    }

    // Apply changes to listing
    if (changesMap.title) {
      listing.title = changesMap.title.after;
      listing.lastTitleChangeAt = new Date();
    }

    if (changesMap.description) {
      listing.description = changesMap.description.after;
      listing.lastDescriptionChangeAt = new Date();
    }

    if (changesMap.price) {
      listing.price = changesMap.price.after;
      listing.lastPriceChangeAt = new Date();
    }

    // Update current version reference
    listing.currentVersionId = proposedVersion.versionNumber.toString();
    listing.publishStatus = ListingPublishStatus.REVISION_PENDING;

    await this.listingsRepository.save(listing);

    // Mark version as published
    proposedVersion.publishedAt = new Date();
    await this.versionsRepository.save(proposedVersion);

    // Update action status
    action.status = OptimizationActionStatus.APPLIED;
    action.appliedAt = new Date();

    this.logger.log(`Applied optimization action ${actionId} to listing ${listing.id}`);
    return this.actionsRepository.save(action);
  }

  /**
   * Analyze a store for optimization opportunities
   */
  async analyzeStore(storeId: string): Promise<OptimizationOpportunity[]> {
    const listings = await this.listingsRepository.find({
      where: {
        storeId,
        publishStatus: ListingPublishStatus.PUBLISHED,
      },
    });

    const allOpportunities: OptimizationOpportunity[] = [];

    for (const listing of listings) {
      const opportunities = await this.analyzer.identifyOpportunities(listing.id);
      allOpportunities.push(...opportunities);
    }

    // Sort by priority
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    allOpportunities.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

    return allOpportunities;
  }

  private async enrichActions(actions: OptimizationAction[]): Promise<OptimizationActionDetail[]> {
    const listingIds = [...new Set(actions.map(a => a.listingId))];
    const listings = await this.listingsRepository.find({
      where: { id: In(listingIds) },
    });

    const listingMap = new Map(listings.map(l => [l.id, l]));

    return actions.map(action => ({
      id: action.id,
      listingId: action.listingId,
      listingTitle: listingMap.get(action.listingId)?.title || 'Unknown',
      trigger: action.trigger,
      dimensions: action.dimensions,
      status: action.status,
      changes: action.changes || {},
      aiReasoning: action.aiReasoning || '',
      isAbTest: action.isAbTest,
      createdAt: action.createdAt,
      expiresAt: action.expiresAt,
    }));
  }

  /**
   * End an experiment (wrapper for ABTestingService)
   */
  async endExperiment(experimentId: string): Promise<any> {
    return this.abTestingService.endExperiment(experimentId);
  }
}

