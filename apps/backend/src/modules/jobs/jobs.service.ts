import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThanOrEqual, LessThanOrEqual, In } from 'typeorm';
import { Job } from './job.entity';
import { JobType, JobStatus } from '../../common/enums/listing.enum';

export interface JobStats {
  pending: number;
  queued: number;
  processing: number;
  completed: number;
  failed: number;
  cancelled: number;
  total: number;
}

export interface JobFilter {
  storeId?: string;
  type?: JobType;
  status?: JobStatus;
  batchId?: string;
  listingId?: string;
  limit?: number;
  offset?: number;
}

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    @InjectRepository(Job)
    private readonly jobsRepository: Repository<Job>,
  ) {}

  /**
   * Create a new job
   */
  async create(data: Partial<Job>): Promise<Job> {
    const job = this.jobsRepository.create(data);
    return this.jobsRepository.save(job);
  }

  /**
   * Get a job by ID
   */
  async findOne(id: string): Promise<Job> {
    const job = await this.jobsRepository.findOne({ where: { id } });
    if (!job) {
      throw new NotFoundException(`Job not found: ${id}`);
    }
    return job;
  }

  /**
   * Find jobs with filters
   */
  async findMany(filter: JobFilter): Promise<Job[]> {
    const query = this.jobsRepository.createQueryBuilder('job');

    if (filter.storeId) {
      query.andWhere('job.storeId = :storeId', { storeId: filter.storeId });
    }

    if (filter.type) {
      query.andWhere('job.type = :type', { type: filter.type });
    }

    if (filter.status) {
      query.andWhere('job.status = :status', { status: filter.status });
    }

    if (filter.batchId) {
      query.andWhere('job.batchId = :batchId', { batchId: filter.batchId });
    }

    if (filter.listingId) {
      query.andWhere('job.listingId = :listingId', { listingId: filter.listingId });
    }

    query.orderBy('job.createdAt', 'DESC');

    if (filter.limit) {
      query.take(filter.limit);
    }

    if (filter.offset) {
      query.skip(filter.offset);
    }

    return query.getMany();
  }

  /**
   * Update job status
   */
  async updateStatus(id: string, status: JobStatus, details?: Partial<Job>): Promise<Job> {
    const job = await this.findOne(id);

    job.status = status;

    if (status === JobStatus.PROCESSING) {
      job.startedAt = new Date();
    }

    if (status === JobStatus.COMPLETED || status === JobStatus.FAILED) {
      job.completedAt = new Date();
      if (job.startedAt) {
        job.durationMs = job.completedAt.getTime() - job.startedAt.getTime();
      }
    }

    if (status === JobStatus.RETRYING) {
      job.attemptCount += 1;
      job.lastAttemptAt = new Date();
    }

    if (details) {
      Object.assign(job, details);
    }

    return this.jobsRepository.save(job);
  }

  /**
   * Mark job as completed
   */
  async markCompleted(id: string, result?: any): Promise<Job> {
    return this.updateStatus(id, JobStatus.COMPLETED, { result });
  }

  /**
   * Mark job as failed
   */
  async markFailed(id: string, errorMessage: string, errorDetails?: any): Promise<Job> {
    return this.updateStatus(id, JobStatus.FAILED, { errorMessage, errorDetails });
  }

  /**
   * Update job progress
   */
  async updateProgress(id: string, progress: number, message?: string): Promise<Job> {
    const job = await this.findOne(id);
    job.progress = progress;
    if (message) {
      job.progressMessage = message;
    }
    return this.jobsRepository.save(job);
  }

  /**
   * Get job statistics for a store
   */
  async getStats(storeId?: string): Promise<JobStats> {
    const baseQuery = this.jobsRepository.createQueryBuilder('job');

    if (storeId) {
      baseQuery.where('job.storeId = :storeId', { storeId });
    }

    const counts = await Promise.all([
      baseQuery.clone().andWhere('job.status = :status', { status: JobStatus.PENDING }).getCount(),
      baseQuery.clone().andWhere('job.status = :status', { status: JobStatus.QUEUED }).getCount(),
      baseQuery.clone().andWhere('job.status = :status', { status: JobStatus.PROCESSING }).getCount(),
      baseQuery.clone().andWhere('job.status = :status', { status: JobStatus.COMPLETED }).getCount(),
      baseQuery.clone().andWhere('job.status = :status', { status: JobStatus.FAILED }).getCount(),
      baseQuery.clone().andWhere('job.status = :status', { status: JobStatus.CANCELLED }).getCount(),
    ]);

    return {
      pending: counts[0],
      queued: counts[1],
      processing: counts[2],
      completed: counts[3],
      failed: counts[4],
      cancelled: counts[5],
      total: counts.reduce((a, b) => a + b, 0),
    };
  }

  /**
   * Get jobs by batch ID
   */
  async findByBatch(batchId: string): Promise<Job[]> {
    return this.jobsRepository.find({
      where: { batchId },
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Get batch progress
   */
  async getBatchProgress(batchId: string): Promise<{
    total: number;
    completed: number;
    failed: number;
    processing: number;
    progress: number;
  }> {
    const jobs = await this.findByBatch(batchId);

    const completed = jobs.filter(j => j.status === JobStatus.COMPLETED).length;
    const failed = jobs.filter(j => j.status === JobStatus.FAILED).length;
    const processing = jobs.filter(j => j.status === JobStatus.PROCESSING).length;

    return {
      total: jobs.length,
      completed,
      failed,
      processing,
      progress: jobs.length > 0 ? (completed / jobs.length) * 100 : 0,
    };
  }

  /**
   * Cancel a job
   */
  async cancel(id: string): Promise<Job> {
    return this.updateStatus(id, JobStatus.CANCELLED);
  }

  /**
   * Retry a failed job
   */
  async retry(id: string): Promise<Job> {
    const job = await this.findOne(id);

    if (job.status !== JobStatus.FAILED) {
      throw new Error('Only failed jobs can be retried');
    }

    if (job.attemptCount >= job.maxAttempts) {
      throw new Error('Job has exceeded maximum retry attempts');
    }

    job.status = JobStatus.PENDING;
    job.errorMessage = null;
    job.errorDetails = null;

    return this.jobsRepository.save(job);
  }

  /**
   * Clean up old completed jobs
   */
  async cleanupOldJobs(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.jobsRepository.delete({
      status: In([JobStatus.COMPLETED, JobStatus.CANCELLED]),
      completedAt: LessThanOrEqual(cutoffDate),
    });

    this.logger.log(`Cleaned up ${result.affected} old jobs`);
    return result.affected || 0;
  }
}
