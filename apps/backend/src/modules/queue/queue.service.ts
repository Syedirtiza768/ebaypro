import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue, JobsOptions } from 'bullmq';
import { QUEUE_NAMES, DEFAULT_JOB_OPTIONS } from './queue.module';

// Job data interfaces
export interface ImageAnalysisJobData {
  imageId: string;
  batchId: string;
  storeId: string;
  verticalType: string;
}

export interface CategoryRoutingJobData {
  imageId: string;
  batchId: string;
  storeId: string;
  aiAnalysis: Record<string, any>;
  verticalType: string;
}

export interface ListingPublishJobData {
  listingId: string;
  storeId: string;
  versionId: string;
  action: 'create' | 'update' | 'end';
}

export interface ListingRevisionJobData {
  listingId: string;
  storeId: string;
  optimizationActionId: string;
  newVersionId: string;
}

export interface MonitoringJobData {
  storeId?: string;
  listingIds?: string[];
  type: 'full_sync' | 'incremental' | 'targeted';
}

export interface OptimizationAnalysisJobData {
  storeId: string;
  listingId?: string;
  trigger: string;
  triggerDetails?: string;
}

export interface LearningJobData {
  storeId?: string;
  experimentId?: string;
  type: 'outcome_evaluation' | 'model_update' | 'aggregate_metrics';
}

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.IMAGE_PROCESSING)
    private imageProcessingQueue: Queue,
    @InjectQueue(QUEUE_NAMES.LISTING_GENERATION)
    private listingGenerationQueue: Queue,
    @InjectQueue(QUEUE_NAMES.IMAGE_ANALYSIS)
    private imageAnalysisQueue: Queue,
    @InjectQueue(QUEUE_NAMES.CATEGORY_ROUTING)
    private categoryRoutingQueue: Queue,
    @InjectQueue(QUEUE_NAMES.LISTING_PUBLISH)
    private listingPublishQueue: Queue,
    @InjectQueue(QUEUE_NAMES.LISTING_REVISION)
    private listingRevisionQueue: Queue,
    @InjectQueue(QUEUE_NAMES.MONITORING)
    private monitoringQueue: Queue,
    @InjectQueue(QUEUE_NAMES.OPTIMIZATION_ANALYSIS)
    private optimizationAnalysisQueue: Queue,
    @InjectQueue(QUEUE_NAMES.LEARNING)
    private learningQueue: Queue,
  ) {}

  async addImageProcessingJob(imageId: string, batchId: string) {
    const job = await this.imageProcessingQueue.add(
      'process-image',
      {
        imageId,
        batchId,
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    );

    this.logger.log(`Added image processing job ${job.id} for image ${imageId}`);

    return job;
  }

  async addListingGenerationJob(imageId: string, batchId: string) {
    const job = await this.listingGenerationQueue.add(
      'generate-listings',
      {
        imageId,
        batchId,
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    );

    this.logger.log(`Added listing generation job ${job.id} for image ${imageId}`);

    return job;
  }

  async addBatchProcessingJobs(imageIds: string[], batchId: string) {
    const jobs = [];

    for (const imageId of imageIds) {
      const job = await this.addImageProcessingJob(imageId, batchId);
      jobs.push(job);
    }

    this.logger.log(`Added ${jobs.length} batch processing jobs for batch ${batchId}`);

    return jobs;
  }

  async getQueueStatus(queueName: string) {
    const queue =
      queueName === QUEUE_NAMES.IMAGE_PROCESSING
        ? this.imageProcessingQueue
        : this.listingGenerationQueue;

    const [waiting, active, completed, failed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
    ]);

    return {
      waiting,
      active,
      completed,
      failed,
    };
  }

  async getBatchJobStatus(batchId: string) {
    const jobs = await this.imageProcessingQueue.getJobs(['waiting', 'active', 'completed', 'failed']);

    const batchJobs = jobs.filter((job) => job.data.batchId === batchId);

    const waiting = batchJobs.filter((job) => job.isWaiting()).length;
    const active = batchJobs.filter((job) => job.isActive()).length;
    const completed = batchJobs.filter((job) => job.isCompleted()).length;
    const failed = batchJobs.filter((job) => job.isFailed()).length;

    return {
      total: batchJobs.length,
      waiting,
      active,
      completed,
      failed,
      progress: batchJobs.length > 0 ? (completed / batchJobs.length) * 100 : 0,
    };
  }

  async pauseQueue(queueName: string) {
    const queue =
      queueName === QUEUE_NAMES.IMAGE_PROCESSING
        ? this.imageProcessingQueue
        : this.listingGenerationQueue;

    await queue.pause();
    this.logger.log(`Queue ${queueName} paused`);
  }

  async resumeQueue(queueName: string) {
    const queue =
      queueName === QUEUE_NAMES.IMAGE_PROCESSING
        ? this.imageProcessingQueue
        : this.listingGenerationQueue;

    await queue.resume();
    this.logger.log(`Queue ${queueName} resumed`);
  }

  // ==================== New Pipeline Queue Methods ====================

  /**
   * Add image analysis job (Phase 1: GPT-4V Vision analysis)
   */
  async addImageAnalysisJob(data: ImageAnalysisJobData, options?: JobsOptions) {
    const job = await this.imageAnalysisQueue.add(
      'analyze-image',
      data,
      { ...DEFAULT_JOB_OPTIONS, ...options },
    );
    this.logger.log(`Added image analysis job ${job.id} for image ${data.imageId}`);
    return job;
  }

  /**
   * Add category routing job (Phase 2: Match to eBay category)
   */
  async addCategoryRoutingJob(data: CategoryRoutingJobData, options?: JobsOptions) {
    const job = await this.categoryRoutingQueue.add(
      'route-category',
      data,
      { ...DEFAULT_JOB_OPTIONS, ...options },
    );
    this.logger.log(`Added category routing job ${job.id} for image ${data.imageId}`);
    return job;
  }

  /**
   * Add listing publish job (Phase 5: Publish to eBay)
   */
  async addListingPublishJob(data: ListingPublishJobData, options?: JobsOptions) {
    const job = await this.listingPublishQueue.add(
      data.action === 'create' ? 'create-listing' : data.action === 'update' ? 'update-listing' : 'end-listing',
      data,
      { ...DEFAULT_JOB_OPTIONS, ...options },
    );
    this.logger.log(`Added listing publish job ${job.id} for listing ${data.listingId}`);
    return job;
  }

  /**
   * Add listing revision job (Apply optimization changes)
   */
  async addListingRevisionJob(data: ListingRevisionJobData, options?: JobsOptions) {
    const job = await this.listingRevisionQueue.add(
      'revise-listing',
      data,
      { ...DEFAULT_JOB_OPTIONS, ...options },
    );
    this.logger.log(`Added listing revision job ${job.id} for listing ${data.listingId}`);
    return job;
  }

  /**
   * Add monitoring job (Phase 6: Collect performance metrics)
   */
  async addMonitoringJob(data: MonitoringJobData, options?: JobsOptions) {
    const job = await this.monitoringQueue.add(
      `collect-metrics-${data.type}`,
      data,
      { ...DEFAULT_JOB_OPTIONS, ...options },
    );
    this.logger.log(`Added monitoring job ${job.id} type ${data.type}`);
    return job;
  }

  /**
   * Add optimization analysis job (Phase 7: AI-driven optimization)
   */
  async addOptimizationAnalysisJob(data: OptimizationAnalysisJobData, options?: JobsOptions) {
    const job = await this.optimizationAnalysisQueue.add(
      'analyze-optimization',
      data,
      { ...DEFAULT_JOB_OPTIONS, ...options },
    );
    this.logger.log(`Added optimization analysis job ${job.id} for ${data.listingId || 'store ' + data.storeId}`);
    return job;
  }

  /**
   * Add learning job (Phase 8: Outcome tracking and model updates)
   */
  async addLearningJob(data: LearningJobData, options?: JobsOptions) {
    const job = await this.learningQueue.add(
      data.type,
      data,
      { ...DEFAULT_JOB_OPTIONS, ...options },
    );
    this.logger.log(`Added learning job ${job.id} type ${data.type}`);
    return job;
  }

  // ==================== Batch Operations ====================

  /**
   * Start full pipeline for a batch of images
   */
  async startBatchPipeline(imageIds: string[], batchId: string, storeId: string, verticalType: string) {
    const jobs = [];
    for (const imageId of imageIds) {
      const job = await this.addImageAnalysisJob({
        imageId,
        batchId,
        storeId,
        verticalType,
      });
      jobs.push(job);
    }
    this.logger.log(`Started batch pipeline with ${jobs.length} jobs for batch ${batchId}`);
    return jobs;
  }

  /**
   * Schedule monitoring for a store
   */
  async scheduleStoreMonitoring(storeId: string, delayMs?: number) {
    const job = await this.monitoringQueue.add(
      'collect-metrics-full_sync',
      { storeId, type: 'full_sync' as const },
      {
        ...DEFAULT_JOB_OPTIONS,
        delay: delayMs,
        jobId: `monitoring-${storeId}-${Date.now()}`,
      },
    );
    return job;
  }

  /**
   * Get status for all pipeline queues
   */
  async getAllQueueStatus() {
    const queues = [
      { name: QUEUE_NAMES.IMAGE_PROCESSING, queue: this.imageProcessingQueue },
      { name: QUEUE_NAMES.LISTING_GENERATION, queue: this.listingGenerationQueue },
      { name: QUEUE_NAMES.IMAGE_ANALYSIS, queue: this.imageAnalysisQueue },
      { name: QUEUE_NAMES.CATEGORY_ROUTING, queue: this.categoryRoutingQueue },
      { name: QUEUE_NAMES.LISTING_PUBLISH, queue: this.listingPublishQueue },
      { name: QUEUE_NAMES.LISTING_REVISION, queue: this.listingRevisionQueue },
      { name: QUEUE_NAMES.MONITORING, queue: this.monitoringQueue },
      { name: QUEUE_NAMES.OPTIMIZATION_ANALYSIS, queue: this.optimizationAnalysisQueue },
      { name: QUEUE_NAMES.LEARNING, queue: this.learningQueue },
    ];

    const statuses: Record<string, any> = {};

    for (const { name, queue } of queues) {
      const [waiting, active, completed, failed, delayed] = await Promise.all([
        queue.getWaitingCount(),
        queue.getActiveCount(),
        queue.getCompletedCount(),
        queue.getFailedCount(),
        queue.getDelayedCount(),
      ]);
      statuses[name] = { waiting, active, completed, failed, delayed };
    }

    return statuses;
  }
}
