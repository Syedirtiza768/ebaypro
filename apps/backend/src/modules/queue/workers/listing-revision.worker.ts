import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job, Queue } from 'bullmq';
import { QUEUE_NAMES } from '../queue.module';
import { EbayApiClient } from '../../publishing/ebay-api-client.service';
import { Listing } from '../../listings/listing.entity';
import { ListingVersion } from '../../listings/listing-version.entity';
import { OptimizationAction } from '../../listings/optimization-action.entity';
import { OptimizationActionStatus } from '../../../common/enums/listing.enum';
import { Store } from '../../stores/store.entity';
import { JobsService } from '../../jobs/jobs.service';
import { JobStatus } from '../../../common/enums/listing.enum';

export interface ListingRevisionJobData {
  type: 'revise' | 'apply-optimization' | 'rollback';
  listingId: string;
  actionId?: string;
  versionId?: string;
  changes?: Record<string, any>;
  isAbTest?: boolean;
  jobId?: string;
}

@Processor(QUEUE_NAMES.LISTING_REVISION)
export class ListingRevisionWorker extends WorkerHost {
  private readonly logger = new Logger(ListingRevisionWorker.name);

  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(ListingVersion)
    private versionsRepository: Repository<ListingVersion>,
    @InjectRepository(OptimizationAction)
    private actionsRepository: Repository<OptimizationAction>,
    @InjectRepository(Store)
    private storesRepository: Repository<Store>,
    private ebayApiClient: EbayApiClient,
    private jobsService: JobsService,
    @InjectQueue(QUEUE_NAMES.MONITORING)
    private monitoringQueue: Queue,
    @InjectQueue(QUEUE_NAMES.LEARNING)
    private learningQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<ListingRevisionJobData>) {
    const { type, listingId, actionId, versionId, changes, isAbTest, jobId } = job.data;

    this.logger.log(`Processing revision job ${job.id} - Type: ${type}, Listing: ${listingId}`);

    try {
      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.PROCESSING, {
          startedAt: new Date(),
        });
      }

      let result: any;

      switch (type) {
        case 'revise':
          result = await this.processRevision(listingId, changes!);
          break;

        case 'apply-optimization':
          result = await this.processOptimization(listingId, actionId!, isAbTest);
          break;

        case 'rollback':
          result = await this.processRollback(listingId, versionId!);
          break;

        default:
          throw new Error(`Unknown revision job type: ${type}`);
      }

      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.COMPLETED, {
          completedAt: new Date(),
          result,
        });
      }

      this.logger.log(`Revision job ${job.id} completed successfully`);
      return { success: true, result };
    } catch (error) {
      this.logger.error(`Revision job ${job.id} failed:`, error);

      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.FAILED, {
          error: error.message,
        });
      }

      // Mark optimization action as failed if applicable
      if (actionId) {
        await this.actionsRepository.update(actionId, {
          status: OptimizationActionStatus.FAILED,
          errorMessage: error.message,
        });
      }

      throw error;
    }
  }

  /**
   * Process a general listing revision
   */
  private async processRevision(
    listingId: string,
    changes: Record<string, any>,
  ): Promise<{ versionId: string }> {
    this.logger.debug(`Revising listing ${listingId}`);

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['store'],
    });

    if (!listing) {
      throw new Error(`Listing ${listingId} not found`);
    }

    // Create new version before changes
    const version = await this.createVersion(listing, 'manual_revision', changes);

    // Apply changes to listing
    await this.listingsRepository.update(listingId, {
      ...changes,
      currentVersionId: version.id,
    });

    // Update on eBay if published
    if (listing.ebayListingId && listing.store) {
      await this.ebayApiClient.updateListing(
        listing.store,
        listing,
        version,
      );
    }

    this.logger.log(`Listing ${listingId} revised, version ${version.id} created`);

    return { versionId: version.id };
  }

  /**
   * Apply an optimization action
   */
  private async processOptimization(
    listingId: string,
    actionId: string,
    isAbTest?: boolean,
  ): Promise<{ versionId: string; isExperiment: boolean }> {
    this.logger.debug(`Applying optimization ${actionId} to listing ${listingId}`);

    const action = await this.actionsRepository.findOne({
      where: { id: actionId },
    });

    if (!action) {
      throw new Error(`Optimization action ${actionId} not found`);
    }

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['store'],
    });

    if (!listing) {
      throw new Error(`Listing ${listingId} not found`);
    }

    // Create version for the optimization
    const version = await this.createVersion(
      listing,
      'optimization',
      action.proposedData,
      actionId,
      isAbTest,
    );

    // Apply changes
    await this.listingsRepository.update(listingId, {
      ...action.proposedData,
      currentVersionId: version.id,
    });

    // Update on eBay if published
    if (listing.ebayListingId && listing.store) {
      await this.ebayApiClient.updateListing(
        listing.store,
        listing,
        version,
      );
    }

    // Update action status
    await this.actionsRepository.update(actionId, {
      status: OptimizationActionStatus.APPLIED,
      appliedAt: new Date(),
      resultingVersionId: version.id,
    });

    // Queue monitoring to track impact
    await this.monitoringQueue.add(
      'monitor-listing',
      {
        type: 'listing',
        listingId,
      },
      { delay: 24 * 60 * 60 * 1000 }, // Check after 24 hours
    );

    // Queue learning data
    await this.learningQueue.add('track-revision', {
      listingId,
      actionId,
      versionId: version.id,
      timestamp: new Date().toISOString(),
    });

    this.logger.log(`Optimization ${actionId} applied to listing ${listingId}`);

    return { versionId: version.id, isExperiment: !!isAbTest };
  }

  /**
   * Rollback to a previous version
   */
  private async processRollback(
    listingId: string,
    targetVersionId: string,
  ): Promise<{ restoredVersionId: string }> {
    this.logger.debug(`Rolling back listing ${listingId} to version ${targetVersionId}`);

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['store'],
    });

    if (!listing) {
      throw new Error(`Listing ${listingId} not found`);
    }

    const targetVersion = await this.versionsRepository.findOne({
      where: { id: targetVersionId, listingId },
    });

    if (!targetVersion) {
      throw new Error(`Version ${targetVersionId} not found for listing ${listingId}`);
    }

    // Create new version that represents the rollback
    const rollbackVersion = await this.createVersion(
      listing,
      'rollback',
      targetVersion.snapshotData,
      undefined,
      false,
      targetVersionId,
    );

    // Apply the snapshot data
    await this.listingsRepository.update(listingId, {
      ...targetVersion.snapshotData,
      currentVersionId: rollbackVersion.id,
    });

    // Update on eBay if published
    if (listing.ebayListingId && listing.store) {
      await this.ebayApiClient.updateListing(
        listing.store,
        listing,
        targetVersion,
      );
    }

    // Deactivate current version
    await this.versionsRepository.update(
      { listingId, isActive: true },
      { isActive: false },
    );

    // Activate rollback version
    await this.versionsRepository.update(rollbackVersion.id, {
      isActive: true,
      publishedAt: new Date(),
    });

    this.logger.log(`Listing ${listingId} rolled back to version ${targetVersionId}`);

    return { restoredVersionId: rollbackVersion.id };
  }

  /**
   * Create a new version snapshot
   */
  private async createVersion(
    listing: Listing,
    trigger: string,
    changes: Record<string, any>,
    optimizationActionId?: string,
    isAbTest?: boolean,
    rollbackFromVersionId?: string,
  ): Promise<ListingVersion> {
    // Get latest version number
    const latestVersion = await this.versionsRepository.findOne({
      where: { listingId: listing.id },
      order: { versionNumber: 'DESC' },
    });

    const versionNumber = (latestVersion?.versionNumber || 0) + 1;

    // Create snapshot of current state
    const currentSnapshot = {
      title: listing.title,
      description: listing.description,
      price: listing.price,
      condition: listing.condition,
      category: listing.category,
    };

    // Merge with new changes
    const newSnapshot = { ...currentSnapshot, ...changes };

    const versionData: Partial<ListingVersion> = {
      listingId: listing.id,
      versionNumber,
      title: newSnapshot.title || listing.title,
      description: newSnapshot.description || listing.description,
      price: newSnapshot.price || Number(listing.price),
      snapshotData: newSnapshot,
      changeReason: trigger,
      isActive: false,
    };

    const version = this.versionsRepository.create(versionData);

    return this.versionsRepository.save(version);
  }
}
