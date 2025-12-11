import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JobsService, JobStats, JobFilter } from './jobs.service';
import { Job } from './job.entity';
import { JobType, JobStatus } from '../../common/enums/listing.enum';

@Controller('jobs')
@UseGuards(JwtAuthGuard)
export class JobsController {
  private readonly logger = new Logger(JobsController.name);

  constructor(private readonly jobsService: JobsService) {}

  /**
   * Get job statistics for a store
   */
  @Get('stats')
  async getStats(
    @Query('storeId') storeId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<JobStats> {
    return this.jobsService.getStats(storeId);
  }

  /**
   * Get jobs with filters
   */
  @Get()
  async findJobs(
    @Query('storeId') storeId: string,
    @Query('type') type: JobType,
    @Query('status') status: JobStatus,
    @Query('batchId') batchId: string,
    @Query('listingId') listingId: string,
    @Query('limit') limit: string,
    @Query('offset') offset: string,
    @CurrentUser() user: { userId: string },
  ): Promise<Job[]> {
    const filter: JobFilter = {
      storeId,
      type,
      status,
      batchId,
      listingId,
      limit: limit ? parseInt(limit, 10) : 50,
      offset: offset ? parseInt(offset, 10) : 0,
    };

    return this.jobsService.findMany(filter);
  }

  /**
   * Get a single job by ID
   */
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ): Promise<Job> {
    return this.jobsService.findOne(id);
  }

  /**
   * Get batch progress
   */
  @Get('batch/:batchId/progress')
  async getBatchProgress(
    @Param('batchId') batchId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.jobsService.getBatchProgress(batchId);
  }

  /**
   * Cancel a job
   */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelJob(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ): Promise<Job> {
    return this.jobsService.cancel(id);
  }

  /**
   * Retry a failed job
   */
  @Post(':id/retry')
  @HttpCode(HttpStatus.OK)
  async retryJob(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ): Promise<Job> {
    return this.jobsService.retry(id);
  }
}
