import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job, Queue } from 'bullmq';
import { QUEUE_NAMES } from '../queue.module';
import { OptimizationService } from '../../optimization/optimization.service';
import { OptimizationAnalyzer } from '../../optimization/optimization-analyzer.service';
import { Listing } from '../../listings/listing.entity';
import { OptimizationAction } from '../../listings/optimization-action.entity';
import { OptimizationActionStatus } from '../../../common/enums/listing.enum';
import { JobsService } from '../../jobs/jobs.service';
import { JobStatus } from '../../../common/enums/listing.enum';

export interface OptimizationJobData {
  type: 'analyze' | 'apply' | 'experiment-check';
  listingId?: string;
  actionId?: string;
  trigger?: string;
  triggerDetails?: string;
  jobId?: string;
}

@Processor(QUEUE_NAMES.OPTIMIZATION_ANALYSIS)
export class OptimizationWorker extends WorkerHost {
  private readonly logger = new Logger(OptimizationWorker.name);

  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(OptimizationAction)
    private actionsRepository: Repository<OptimizationAction>,
    private optimizationService: OptimizationService,
    private analyzerService: OptimizationAnalyzer,
    private jobsService: JobsService,
    @InjectQueue(QUEUE_NAMES.LISTING_REVISION)
    private revisionQueue: Queue,
    @InjectQueue(QUEUE_NAMES.LEARNING)
    private learningQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<OptimizationJobData>) {
    const { type, listingId, actionId, trigger, triggerDetails, jobId } = job.data;

    this.logger.log(`Processing optimization job ${job.id} - Type: ${type}`);

    try {
      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.PROCESSING, {
          startedAt: new Date(),
        });
      }

      let result: any;

      switch (type) {
        case 'analyze':
          result = await this.processAnalysis(listingId!, trigger, triggerDetails);
          break;

        case 'apply':
          result = await this.processApply(actionId!);
          break;

        case 'experiment-check':
          result = await this.processExperimentCheck();
          break;

        default:
          throw new Error(`Unknown optimization job type: ${type}`);
      }

      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.COMPLETED, {
          completedAt: new Date(),
          result,
        });
      }

      this.logger.log(`Optimization job ${job.id} completed successfully`);
      return { success: true, result };
    } catch (error) {
      this.logger.error(`Optimization job ${job.id} failed:`, error);

      if (jobId) {
        await this.jobsService.updateStatus(jobId, JobStatus.FAILED, {
          error: error.message,
        });
      }

      throw error;
    }
  }

  /**
   * Analyze a listing and generate optimization recommendations
   */
  private async processAnalysis(
    listingId: string,
    trigger?: string,
    triggerDetails?: string,
  ): Promise<{ created: boolean; actionId?: string }> {
    this.logger.debug(`Analyzing listing ${listingId} for optimization opportunities`);

    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['store'],
    });

    if (!listing) {
      throw new Error(`Listing ${listingId} not found`);
    }

    // Run AI analysis to find optimization opportunities
    const opportunities = await this.analyzerService.analyzeListing(listingId);

    if (!opportunities || opportunities.length === 0) {
      this.logger.debug(`No optimization opportunities found for listing ${listingId}`);
      return { created: false };
    }

    // Use first opportunity
    const opportunity = opportunities[0];

    // Create optimization action with data from OptimizationService
    const actionData: Partial<any> = {
      listingId,
      storeId: listing.storeId,
      trigger: (trigger as any) || opportunity.trigger,
      triggerDetails: triggerDetails || opportunity.triggerDetails,
      dimensions: opportunity.dimensions,
      status: OptimizationActionStatus.PENDING_APPROVAL,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    };

    const action = this.actionsRepository.create(actionData);
    const saved = await this.actionsRepository.save(action);

    this.logger.log(`Created optimization action ${saved.id} for listing ${listingId}`);

    return { created: true, actionId: saved.id };
  }

  /**
   * Apply an approved optimization action
   */
  private async processApply(actionId: string): Promise<{ applied: boolean }> {
    this.logger.debug(`Applying optimization action ${actionId}`);

    const action = await this.actionsRepository.findOne({
      where: { id: actionId },
      relations: ['listing'],
    });

    if (!action) {
      throw new Error(`Optimization action ${actionId} not found`);
    }

    if (action.status !== OptimizationActionStatus.APPROVED) {
      throw new Error(`Action ${actionId} is not approved (status: ${action.status})`);
    }

    try {
      // Queue listing revision job
      await this.revisionQueue.add('revise-listing', {
        listingId: action.listingId,
        actionId: action.id,
        changes: action.proposedData,
        isAbTest: action.isAbTest,
      });

      // Update action status
      await this.actionsRepository.update(actionId, {
        status: OptimizationActionStatus.APPLIED,
        appliedAt: new Date(),
      });

      // Queue learning data collection
      await this.learningQueue.add('track-optimization', {
        actionId: action.id,
        listingId: action.listingId,
        appliedAt: new Date().toISOString(),
      });

      this.logger.log(`Optimization action ${actionId} applied successfully`);

      return { applied: true };
    } catch (error) {
      await this.actionsRepository.update(actionId, {
        status: OptimizationActionStatus.FAILED,
        errorMessage: error.message,
      });

      throw error;
    }
  }

  /**
   * Check active experiments and evaluate results
   */
  private async processExperimentCheck(): Promise<{ checked: number; ended: number }> {
    this.logger.debug('Checking active experiments');

    const activeExperiments = await this.actionsRepository.find({
      where: {
        isAbTest: true,
        experimentEnded: false,
        status: OptimizationActionStatus.APPLIED,
      },
    });

    this.logger.log(`Found ${activeExperiments.length} active experiments`);

    let ended = 0;

    for (const experiment of activeExperiments) {
      try {
        // Check if experiment should be evaluated
        const shouldEnd = await this.shouldEndExperiment(experiment);

        if (shouldEnd) {
          await this.optimizationService.endExperiment(experiment.id);
          ended++;
        }
      } catch (error) {
        this.logger.error(`Error checking experiment ${experiment.id}:`, error);
      }
    }

    return { checked: activeExperiments.length, ended };
  }

  /**
   * Determine if experiment has enough data to conclude
   */
  private async shouldEndExperiment(experiment: OptimizationAction): Promise<boolean> {
    // Minimum duration: 7 days
    const minDuration = 7 * 24 * 60 * 60 * 1000;
    const elapsed = Date.now() - experiment.appliedAt!.getTime();

    if (elapsed < minDuration) {
      return false;
    }

    // TODO: Add statistical significance checks
    // For now, end after 14 days
    const maxDuration = 14 * 24 * 60 * 60 * 1000;
    return elapsed >= maxDuration;
  }
}
