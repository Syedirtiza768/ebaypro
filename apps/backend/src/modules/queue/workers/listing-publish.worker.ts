import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job, Queue } from 'bullmq';
import { QUEUE_NAMES } from '../queue.module';
import { PublishingService } from '../../publishing/publishing.service';
import { EbayApiClient } from '../../publishing/ebay-api-client.service';
import { Listing } from '../../listings/listing.entity';
import { ListingVersion } from '../../listings/listing-version.entity';
import { Store } from '../../stores/store.entity';
import { JobsService } from '../../jobs/jobs.service';
import { JobStatus, ListingPublishStatus } from '../../../common/enums/listing.enum';

export interface ListingPublishJobData {
  type: 'publish' | 'update' | 'end' | 'relist';
  listingId: string;
  versionId?: string;
  storeId: string;
  jobId?: string;
  retryCount?: number;
}

@Processor(QUEUE_NAMES.LISTING_PUBLISH)
export class ListingPublishWorker extends WorkerHost {
  private readonly logger = new Logger(ListingPublishWorker.name);

  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(ListingVersion)
    private versionsRepository: Repository<ListingVersion>,
    @InjectRepository(Store)
    private storesRepository: Repository<Store>,
    private publishingService: PublishingService,
    private ebayApiClient: EbayApiClient,
    private jobsService: JobsService,
    @InjectQueue(QUEUE_NAMES.MONITORING)
    private monitoringQueue: Queue,
    @InjectQueue(QUEUE_NAMES.LISTING_PUBLISH_DLQ)
    private dlq: Queue,
  ) {
    super();
  }

  async process(job: Job<ListingPublishJobData>) {
    const { type, listingId, versionId, storeId, jobId, retryCount = 0 } = job.data;

    this.logger.log(`Processing publish job ${job.id} - Type: ${type}, Listing: ${listingId}`);

    try {
      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.PROCESSING, {
          startedAt: new Date(),
        });
      }

      let result: any;

      switch (type) {
        case 'publish':
          result = await this.processPublish(listingId, storeId);
          break;

        case 'update':
          result = await this.processUpdate(listingId, versionId!, storeId);
          break;

        case 'end':
          result = await this.processEnd(listingId, storeId);
          break;

        case 'relist':
          result = await this.processRelist(listingId, storeId);
          break;

        default:
          throw new Error(`Unknown publish job type: ${type}`);
      }

      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.COMPLETED, {
          completedAt: new Date(),
          result,
        });
      }

      // Queue monitoring for newly published/updated listings
      if (type === 'publish' || type === 'update' || type === 'relist') {
        await this.monitoringQueue.add(
          'monitor-listing',
          {
            type: 'listing',
            listingId,
          },
          { delay: 60 * 60 * 1000 }, // Check after 1 hour
        );
      }

      this.logger.log(`Publish job ${job.id} completed successfully`);
      return { success: true, result };
    } catch (error) {
      this.logger.error(`Publish job ${job.id} failed:`, error);

      // Handle rate limiting
      if (this.isRateLimitError(error)) {
        const delay = this.getRetryDelay(retryCount);
        this.logger.warn(`Rate limited, retrying in ${delay / 1000}s`);

        await job.moveToDelayed(Date.now() + delay, job.token);
        return { success: false, retryAfter: delay };
      }

      // Move to DLQ after max retries
      if (retryCount >= 3) {
        await this.dlq.add('failed-publish', {
          ...job.data,
          error: error.message,
          failedAt: new Date().toISOString(),
        });
      }

      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.FAILED, {
          error: error.message,
        });
      }

      throw error;
    }
  }

  /**
   * Publish a new listing to eBay
   */
  private async processPublish(listingId: string, storeId: string): Promise<{ ebayListingId: string }> {
    this.logger.debug(`Publishing listing ${listingId} to eBay`);

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new Error(`Listing ${listingId} not found`);
    }

    if (listing.ebayListingId) {
      throw new Error(`Listing ${listingId} already published as ${listing.ebayListingId}`);
    }

    const store = await this.storesRepository.findOne({
      where: { id: storeId },
    });

    if (!store || !store.ebayAccessToken) {
      throw new Error(`Store ${storeId} not configured for eBay`);
    }

    // Get current version
    const currentVersion = await this.versionsRepository.findOne({
      where: { listingId, versionNumber: listing.currentVersionId ? parseInt(listing.currentVersionId) : 1 },
    });

    if (!currentVersion) {
      throw new Error(`No version found for listing ${listingId}`);
    }

    // Create listing on eBay
    const ebayResult = await this.ebayApiClient.createListing(store, listing, currentVersion);

    // Update listing with eBay IDs
    await this.listingsRepository.update(listingId, {
      ebayListingId: ebayResult.itemId,
      ebayOfferId: ebayResult.offerId,
      publishedAt: new Date(),
      ebayListingStatus: 'active',
    });

    // Create initial version
    await this.createVersion(listing, 'initial', 'Initial publication');

    this.logger.log(`Listing ${listingId} published as ${ebayResult.itemId}`);

    return { ebayListingId: ebayResult.itemId };
  }

  /**
   * Update an existing listing on eBay
   */
  private async processUpdate(
    listingId: string,
    versionId: string,
    storeId: string,
  ): Promise<{ success: boolean }> {
    this.logger.debug(`Updating listing ${listingId} with version ${versionId}`);

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing || !listing.ebayListingId) {
      throw new Error(`Listing ${listingId} not found or not published`);
    }

    const version = await this.versionsRepository.findOne({
      where: { id: versionId },
    });

    if (!version) {
      throw new Error(`Version ${versionId} not found`);
    }

    const store = await this.storesRepository.findOne({
      where: { id: storeId },
    });

    if (!store || !store.ebayAccessToken) {
      throw new Error(`Store ${storeId} not configured for eBay`);
    }

    // Update listing on eBay
    const ebayResult = await this.ebayApiClient.updateListing(store, listing, version);

    // Mark version as active
    await this.versionsRepository.update(
      { listingId, isActive: true },
      { isActive: false },
    );
    await this.versionsRepository.update(versionId, {
      isActive: true,
      publishedAt: new Date(),
    });

    // Update listing with version data
    await this.listingsRepository.update(listingId, {
      currentVersionId: versionId,
      ...version.snapshotData,
    });

    this.logger.log(`Listing ${listingId} updated with version ${versionId}`);

    return { success: true };
  }

  /**
   * End a listing on eBay
   */
  private async processEnd(listingId: string, storeId: string): Promise<{ success: boolean }> {
    this.logger.debug(`Ending listing ${listingId}`);

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing || !listing.ebayListingId) {
      throw new Error(`Listing ${listingId} not found or not published`);
    }

    const store = await this.storesRepository.findOne({
      where: { id: storeId },
    });

    if (!store || !store.ebayAccessToken) {
      throw new Error(`Store ${storeId} not configured for eBay`);
    }

    // End listing on eBay
    await this.ebayApiClient.endListing(store, listing.ebayListingId);

    // Update listing status
    await this.listingsRepository.update(listingId, {
      ebayListingStatus: 'ended',
      publishStatus: ListingPublishStatus.ENDED,
    });

    this.logger.log(`Listing ${listingId} ended`);

    return { success: true };
  }

  /**
   * Relist an ended listing
   */
  private async processRelist(listingId: string, storeId: string): Promise<{ ebayListingId: string }> {
    this.logger.debug(`Relisting ${listingId}`);

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new Error(`Listing ${listingId} not found`);
    }

    // Clear old eBay IDs
    await this.listingsRepository.update(listingId, {
      ebayListingId: null,
      ebayOfferId: null,
      ebayListingStatus: null,
    });

    // Publish as new
    return this.processPublish(listingId, storeId);
  }

  /**
   * Create a new version snapshot
   */
  private async createVersion(
    listing: Listing,
    trigger: string,
    comment: string,
  ): Promise<ListingVersion> {
    const versionData: Partial<ListingVersion> = {
      listingId: listing.id,
      versionNumber: 1,
      title: listing.title,
      description: listing.description,
      price: Number(listing.price),
      snapshotData: {
        title: listing.title,
        description: listing.description,
        price: listing.price,
        condition: listing.condition,
        category: listing.category,
      },
      changeReason: trigger,
      isActive: true,
      publishedAt: new Date(),
    };

    const version = this.versionsRepository.create(versionData);
    return this.versionsRepository.save(version);
  }

  /**
   * Check if error is rate limit related
   */
  private isRateLimitError(error: any): boolean {
    return (
      error.statusCode === 429 ||
      error.message?.includes('rate limit') ||
      error.message?.includes('Too Many Requests')
    );
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  private getRetryDelay(retryCount: number): number {
    const baseDelay = 60 * 1000; // 1 minute
    return baseDelay * Math.pow(2, retryCount);
  }
}
