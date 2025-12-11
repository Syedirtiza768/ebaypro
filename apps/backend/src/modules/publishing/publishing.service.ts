import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '../listings/listing.entity';
import { ListingVersion } from '../listings/listing-version.entity';
import { Store } from '../stores/store.entity';
import { Job } from '../jobs/job.entity';
import { EbayApiClient } from './ebay-api-client.service';
import { StoresService } from '../stores/stores.service';
import { QueueService } from '../queue/queue.service';
import { ListingPublishStatus } from '../../common/enums/listing.enum';
import { JobType, JobStatus } from '../../common/enums/listing.enum';
import { v4 as uuidv4 } from 'uuid';

export interface PublishResult {
  success: boolean;
  listingId?: string;
  ebayListingId?: string;
  ebayOfferId?: string;
  ebayItemId?: string;
  error?: string;
}

export interface RevisionResult {
  success: boolean;
  error?: string;
}

@Injectable()
export class PublishingService {
  private readonly logger = new Logger(PublishingService.name);

  constructor(
    @InjectRepository(Listing)
    private readonly listingsRepository: Repository<Listing>,
    @InjectRepository(ListingVersion)
    private readonly versionsRepository: Repository<ListingVersion>,
    @InjectRepository(Store)
    private readonly storesRepository: Repository<Store>,
    @InjectRepository(Job)
    private readonly jobsRepository: Repository<Job>,
    private readonly ebayClient: EbayApiClient,
    private readonly storesService: StoresService,
    private readonly queueService: QueueService,
  ) {}

  /**
   * Publish a listing to eBay
   */
  async publishListing(listingId: string): Promise<PublishResult> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException(`Listing not found: ${listingId}`);
    }

    if (!listing.storeId) {
      throw new BadRequestException('Listing is not associated with a store');
    }

    const store = await this.storesRepository.findOne({
      where: { id: listing.storeId },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (!store.ebayConnected) {
      throw new BadRequestException('Store is not connected to eBay');
    }

    // Get the current version
    const version = await this.getCurrentVersion(listing);
    if (!version) {
      throw new BadRequestException('No version found for listing');
    }

    // Update status to publishing
    listing.publishStatus = ListingPublishStatus.PUBLISHING;
    await this.listingsRepository.save(listing);

    try {
      // Generate SKU
      const sku = listing.ebayInventoryItemId || `sku_${listing.id.substring(0, 8)}`;

      // Create/Update inventory item
      const inventoryResult = await this.ebayClient.createOrUpdateInventoryItem(
        store,
        sku,
        listing,
        version,
      );

      if (!inventoryResult.success) {
        throw new Error(inventoryResult.error);
      }

      // Create offer
      const offerResult = await this.ebayClient.createOffer(store, sku, listing, version);
      if (!offerResult.success) {
        throw new Error(offerResult.error);
      }

      // Publish offer
      const publishResult = await this.ebayClient.publishOffer(store, offerResult.offerId!);
      if (!publishResult.success) {
        throw new Error(publishResult.error);
      }

      // Update listing with eBay IDs
      listing.publishStatus = ListingPublishStatus.PUBLISHED;
      listing.ebayInventoryItemId = sku;
      listing.ebayOfferId = offerResult.offerId;
      listing.ebayListingId = publishResult.listingId;
      listing.ebayItemId = publishResult.listingId; // Often the same
      listing.ebayLastSyncedAt = new Date();

      // Mark version as published
      version.publishedAt = new Date();
      version.ebayRevisionId = `rev_${Date.now()}`;

      await this.versionsRepository.save(version);
      await this.listingsRepository.save(listing);

      this.logger.log(`Published listing ${listingId} to eBay as ${publishResult.listingId}`);

      return {
        success: true,
        listingId,
        ebayListingId: publishResult.listingId,
        ebayOfferId: offerResult.offerId,
        ebayItemId: publishResult.listingId,
      };
    } catch (error) {
      listing.publishStatus = ListingPublishStatus.PUBLISH_FAILED;
      await this.listingsRepository.save(listing);

      this.logger.error(`Failed to publish listing ${listingId}: ${error.message}`);

      return {
        success: false,
        listingId,
        error: error.message,
      };
    }
  }

  /**
   * Revise a published listing on eBay
   */
  async reviseListing(listingId: string): Promise<RevisionResult> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException(`Listing not found: ${listingId}`);
    }

    if (!listing.ebayOfferId) {
      throw new BadRequestException('Listing has not been published to eBay');
    }

    const store = await this.storesRepository.findOne({
      where: { id: listing.storeId },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const version = await this.getCurrentVersion(listing);
    if (!version) {
      throw new BadRequestException('No version found for listing');
    }

    // Update status
    listing.publishStatus = ListingPublishStatus.REVISION_PUBLISHING;
    await this.listingsRepository.save(listing);

    try {
      // Update inventory item
      const inventoryResult = await this.ebayClient.createOrUpdateInventoryItem(
        store,
        listing.ebayInventoryItemId!,
        listing,
        version,
      );

      if (!inventoryResult.success) {
        throw new Error(inventoryResult.error);
      }

      // Revise offer
      const reviseResult = await this.ebayClient.reviseOffer(store, listing.ebayOfferId, {
        pricingSummary: {
          price: {
            value: String(version.price),
            currency: 'USD',
          },
        },
      });

      if (!reviseResult.success) {
        throw new Error(reviseResult.error);
      }

      // Update listing
      listing.publishStatus = ListingPublishStatus.PUBLISHED;
      listing.ebayLastSyncedAt = new Date();

      // Update version
      version.publishedAt = new Date();
      version.ebayRevisionId = `rev_${Date.now()}`;

      await this.versionsRepository.save(version);
      await this.listingsRepository.save(listing);

      this.logger.log(`Revised listing ${listingId} on eBay`);

      return { success: true };
    } catch (error) {
      listing.publishStatus = ListingPublishStatus.PUBLISH_FAILED;
      await this.listingsRepository.save(listing);

      this.logger.error(`Failed to revise listing ${listingId}: ${error.message}`);

      return { success: false, error: error.message };
    }
  }

  /**
   * End a listing on eBay
   */
  async endListing(listingId: string, reason?: string): Promise<{ success: boolean; error?: string }> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException(`Listing not found: ${listingId}`);
    }

    if (!listing.ebayListingId) {
      throw new BadRequestException('Listing is not on eBay');
    }

    const store = await this.storesRepository.findOne({
      where: { id: listing.storeId },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    try {
      const result = await this.ebayClient.endListing(
        store,
        listing.ebayListingId,
        'NOT_AVAILABLE',
      );

      if (!result.success) {
        throw new Error(result.error);
      }

      listing.publishStatus = ListingPublishStatus.ENDED;
      listing.ebayLastSyncedAt = new Date();
      await this.listingsRepository.save(listing);

      this.logger.log(`Ended listing ${listingId} on eBay`);

      return { success: true };
    } catch (error) {
      this.logger.error(`Failed to end listing ${listingId}: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Queue a listing for publishing
   */
  async queuePublish(listingId: string): Promise<Job> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException(`Listing not found: ${listingId}`);
    }

    // Create job record
    const job = this.jobsRepository.create({
      storeId: listing.storeId,
      type: JobType.LISTING_PUBLISH,
      status: JobStatus.PENDING,
      listingId,
      payload: { action: 'create' },
    });

    const savedJob = await this.jobsRepository.save(job);

    // Queue the job
    const bullJob = await this.queueService.addListingPublishJob({
      listingId,
      storeId: listing.storeId,
      versionId: listing.currentVersionId || '',
      action: 'create',
    });

    savedJob.bullmqJobId = bullJob.id;
    savedJob.queueName = 'listing-publish';
    savedJob.status = JobStatus.QUEUED;
    await this.jobsRepository.save(savedJob);

    // Update listing status
    listing.publishStatus = ListingPublishStatus.PENDING_PUBLISH;
    await this.listingsRepository.save(listing);

    return savedJob;
  }

  /**
   * Queue a revision for a listing
   */
  async queueRevision(listingId: string): Promise<Job> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException(`Listing not found: ${listingId}`);
    }

    // Create job record
    const job = this.jobsRepository.create({
      storeId: listing.storeId,
      type: JobType.LISTING_REVISION,
      status: JobStatus.PENDING,
      listingId,
      payload: { action: 'update' },
    });

    const savedJob = await this.jobsRepository.save(job);

    // Queue the job
    const bullJob = await this.queueService.addListingPublishJob({
      listingId,
      storeId: listing.storeId,
      versionId: listing.currentVersionId || '',
      action: 'update',
    });

    savedJob.bullmqJobId = bullJob.id;
    savedJob.queueName = 'listing-publish';
    savedJob.status = JobStatus.QUEUED;
    await this.jobsRepository.save(savedJob);

    // Update listing status
    listing.publishStatus = ListingPublishStatus.REVISION_PENDING;
    await this.listingsRepository.save(listing);

    return savedJob;
  }

  /**
   * Bulk publish multiple listings
   */
  async bulkPublish(listingIds: string[]): Promise<{ queued: number; errors: string[] }> {
    const jobs: Job[] = [];
    const errors: string[] = [];

    for (const listingId of listingIds) {
      try {
        const job = await this.queuePublish(listingId);
        jobs.push(job);
      } catch (error) {
        errors.push(`${listingId}: ${error.message}`);
      }
    }

    return {
      queued: jobs.length,
      errors,
    };
  }

  /**
   * Get publish status for multiple listings
   */
  async getBulkStatus(listingIds: string[]): Promise<Record<string, ListingPublishStatus>> {
    const listings = await this.listingsRepository.findByIds(listingIds);
    const result: Record<string, ListingPublishStatus> = {};

    for (const listing of listings) {
      result[listing.id] = listing.publishStatus;
    }

    return result;
  }

  // ==================== Helper Methods ====================

  private async getCurrentVersion(listing: Listing): Promise<ListingVersion | null> {
    if (listing.currentVersionId) {
      return this.versionsRepository.findOne({
        where: {
          listingId: listing.id,
          versionNumber: parseInt(listing.currentVersionId),
        },
      });
    }

    // Get latest version
    return this.versionsRepository.findOne({
      where: { listingId: listing.id },
      order: { versionNumber: 'DESC' },
    });
  }
}
