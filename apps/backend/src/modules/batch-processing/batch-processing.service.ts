import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Batch, BatchStatus } from './batch.entity';
import { Image, ImageStatus } from '../images/image.entity';
import { QueueService } from '../queue/queue.service';
import { CreateBatchDto } from './dto/create-batch.dto';

@Injectable()
export class BatchProcessingService {
  private readonly logger = new Logger(BatchProcessingService.name);

  constructor(
    @InjectRepository(Batch)
    private batchesRepository: Repository<Batch>,
    @InjectRepository(Image)
    private imagesRepository: Repository<Image>,
    private queueService: QueueService,
  ) {}

  async createBatch(userId: string, createBatchDto: CreateBatchDto): Promise<Batch> {
    const batch = this.batchesRepository.create({
      userId,
      name: createBatchDto.name || `Batch ${new Date().toLocaleDateString()}`,
      status: BatchStatus.PENDING,
      verticalType: createBatchDto.verticalType,
      metadata: createBatchDto.metadata,
    });

    await this.batchesRepository.save(batch);

    this.logger.log(
      `Created batch ${batch.id} for user ${userId} with vertical ${createBatchDto.verticalType}`,
    );

    return batch;
  }

  async findUserBatches(
    userId: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<{ batches: Batch[]; total: number; page: number; pages: number }> {
    const [batches, total] = await this.batchesRepository.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      batches,
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  async findById(id: string, userId: string): Promise<Batch> {
    const batch = await this.batchesRepository.findOne({
      where: { id, userId },
      relations: ['images'],
    });

    if (!batch) {
      throw new NotFoundException('Batch not found');
    }

    return batch;
  }

  async getBatchProgress(id: string, userId: string) {
    const batch = await this.findById(id, userId);

    const queueStatus = await this.queueService.getBatchJobStatus(id);

    return {
      batch: {
        id: batch.id,
        name: batch.name,
        status: batch.status,
        totalImages: batch.totalImages,
        processedImages: batch.processedImages,
        failedImages: batch.failedImages,
        totalListings: batch.totalListings,
        createdAt: batch.createdAt,
        startedAt: batch.startedAt,
        completedAt: batch.completedAt,
      },
      queue: queueStatus,
      progress: batch.totalImages > 0 ? (batch.processedImages / batch.totalImages) * 100 : 0,
    };
  }

  async cancelBatch(id: string, userId: string) {
    const batch = await this.findById(id, userId);

    if (
      batch.status === BatchStatus.COMPLETED ||
      batch.status === BatchStatus.CANCELLED
    ) {
      throw new Error('Cannot cancel completed or already cancelled batch');
    }

    await this.batchesRepository.update(id, {
      status: BatchStatus.CANCELLED,
    });

    this.logger.log(`Cancelled batch ${id}`);

    return { success: true };
  }

  async deleteBatch(id: string, userId: string) {
    const batch = await this.findById(id, userId);

    await this.batchesRepository.delete(id);

    this.logger.log(`Deleted batch ${id}`);

    return { success: true };
  }

  async retryBatch(id: string, userId: string) {
    const batch = await this.findById(id, userId);

    const failedImages = await this.imagesRepository.find({
      where: { batchId: id },
    });

    const failedImageIds = failedImages
      .filter((img) => img.status === ImageStatus.FAILED)
      .map((img) => img.id);

    if (failedImageIds.length === 0) {
      throw new NotFoundException('No failed images to retry');
    }

    await this.queueService.addBatchProcessingJobs(failedImageIds, id);

    await this.batchesRepository.update(id, {
      status: BatchStatus.PROCESSING,
    });

    this.logger.log(`Retrying ${failedImageIds.length} failed images in batch ${id}`);

    return { success: true, retryCount: failedImageIds.length };
  }
}
