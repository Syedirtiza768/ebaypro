import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull } from 'typeorm';
import { Job, Queue } from 'bullmq';
import { QUEUE_NAMES } from '../queue.module';
import { MonitoringService } from '../../monitoring/monitoring.service';
import { HealthScoringService } from '../../monitoring/health-scoring.service';
import { Listing } from '../../listings/listing.entity';
import { Store } from '../../stores/store.entity';
import { JobsService } from '../../jobs/jobs.service';
import { JobStatus } from '../../../common/enums/listing.enum';

export interface MonitoringJobData {
  type: 'listing' | 'store' | 'scheduled-sweep';
  listingId?: string;
  storeId?: string;
  jobId?: string;
}

@Processor(QUEUE_NAMES.MONITORING)
export class MonitoringWorker extends WorkerHost {
  private readonly logger = new Logger(MonitoringWorker.name);

  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(Store)
    private storesRepository: Repository<Store>,
    private monitoringService: MonitoringService,
    private healthScoringService: HealthScoringService,
    private jobsService: JobsService,
    @InjectQueue(QUEUE_NAMES.OPTIMIZATION_ANALYSIS)
    private optimizationQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<MonitoringJobData>) {
    const { type, listingId, storeId, jobId } = job.data;

    this.logger.log(`Processing monitoring job ${job.id} - Type: ${type}`);

    try {
      // Update job status if tracked
      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.PROCESSING, {
          startedAt: new Date(),
        });
      }

      switch (type) {
        case 'listing':
          await this.processListingMonitoring(listingId!);
          break;

        case 'store':
          await this.processStoreMonitoring(storeId!);
          break;

        case 'scheduled-sweep':
          await this.processScheduledSweep();
          break;

        default:
          throw new Error(`Unknown monitoring job type: ${type}`);
      }

      // Update job status
      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.COMPLETED, {
          completedAt: new Date(),
        });
      }

      this.logger.log(`Monitoring job ${job.id} completed successfully`);
      return { success: true };
    } catch (error) {
      this.logger.error(`Monitoring job ${job.id} failed:`, error);

      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.FAILED, {
          error: error.message,
        });
      }

      throw error;
    }
  }

  /**
   * Process monitoring for a single listing
   */
  private async processListingMonitoring(listingId: string): Promise<void> {
    this.logger.debug(`Monitoring listing ${listingId}`);

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['store'],
    });

    if (!listing) {
      throw new Error(`Listing ${listingId} not found`);
    }

    // Collect latest metrics from eBay
    const metrics = await this.monitoringService.collectListingMetrics(listingId);

    // Calculate health score
    const healthScore = await this.healthScoringService.calculateScore(listingId);

    // Update listing with new health state
    const previousState = listing.healthState;
    const newState = this.getHealthState(healthScore);

    await this.listingsRepository.update(listingId, {
      healthScore,
      healthState: newState as any,
      lastHealthCheckAt: new Date(),
    });

    // If health degraded, queue for optimization analysis
    if (this.isHealthDegraded(previousState, newState)) {
      this.logger.log(`Listing ${listingId} health degraded: ${previousState} -> ${newState}`);

      await this.optimizationQueue.add('analyze-listing', {
        listingId,
        trigger: 'health_degradation',
        triggerDetails: `Health degraded from ${previousState} to ${newState}`,
        previousHealthScore: listing.healthScore,
        currentHealthScore: healthScore,
      });
    }
  }

  /**
   * Process monitoring for all listings in a store
   */
  private async processStoreMonitoring(storeId: string): Promise<void> {
    this.logger.debug(`Monitoring store ${storeId}`);

    const store = await this.storesRepository.findOne({
      where: { id: storeId },
    });

    if (!store) {
      throw new Error(`Store ${storeId} not found`);
    }

    // Get all active listings for the store
    const listings = await this.listingsRepository.find({
      where: {
        storeId,
        ebayListingId: Not(IsNull()),
      },
      select: ['id'],
    });

    this.logger.log(`Found ${listings.length} active listings for store ${storeId}`);

    // Queue individual listing monitoring jobs
    for (const listing of listings) {
      await this.monitoringService.queueListingMonitoring(listing.id);
    }
  }

  /**
   * Process scheduled sweep of all stores
   */
  private async processScheduledSweep(): Promise<void> {
    this.logger.log('Starting scheduled monitoring sweep');

    // Get all active stores
    const stores = await this.storesRepository.find({
      where: { ebayConnected: true },
      select: ['id', 'name'],
    });

    this.logger.log(`Found ${stores.length} active stores for sweep`);

    for (const store of stores) {
      await this.monitoringService.queueStoreMonitoring(store.id);
    }

    this.logger.log('Scheduled sweep queued');
  }

  /**
   * Determine health state from score
   */
  private getHealthState(score: number): 'excellent' | 'good' | 'fair' | 'poor' | 'critical' {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 50) return 'fair';
    if (score >= 25) return 'poor';
    return 'critical';
  }

  /**
   * Check if health has degraded
   */
  private isHealthDegraded(
    previous: string | null | undefined,
    current: string,
  ): boolean {
    if (!previous) return false;

    const stateOrder = ['excellent', 'good', 'fair', 'poor', 'critical'];
    const prevIndex = stateOrder.indexOf(previous);
    const currIndex = stateOrder.indexOf(current);

    return currIndex > prevIndex;
  }
}
