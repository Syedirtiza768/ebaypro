import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job, Queue } from 'bullmq';
import { Image, ImageStatus } from '../../images/image.entity';
import { Batch, BatchStatus } from '../../batch-processing/batch.entity';
import { AIProcessingService } from '../../ai-processing/ai-processing.service';
import { ThriftClothingService } from '../../ai-processing/thrift-clothing.service';
import { MotorPartsService } from '../../ai-processing/motor-parts.service';
import { VerticalType } from '../../../common/enums/vertical-type.enum';
import { QUEUE_NAMES } from '../queue.module';

@Processor('image-processing')
export class ImageProcessorWorker extends WorkerHost {
  private readonly logger = new Logger(ImageProcessorWorker.name);

  constructor(
    @InjectRepository(Image)
    private imagesRepository: Repository<Image>,
    @InjectRepository(Batch)
    private batchesRepository: Repository<Batch>,
    private aiProcessingService: AIProcessingService,
    private thriftClothingService: ThriftClothingService,
    private motorPartsService: MotorPartsService,
    @InjectQueue('listing-generation')
    private listingQueue: Queue,
  ) {
    super();
  }

  async process(job: Job<{ imageId: string; batchId: string }>) {
    const { imageId, batchId } = job.data;

    this.logger.log(`Processing image ${imageId} (Job ${job.id})`);

    try {
      const image = await this.imagesRepository.findOne({
        where: { id: imageId },
      });

      if (!image) {
        throw new Error(`Image ${imageId} not found`);
      }

      await this.imagesRepository.update(imageId, {
        status: ImageStatus.PROCESSING,
      });

      const batch = await this.batchesRepository.findOne({
        where: { id: batchId },
      });

      if (!batch) {
        throw new Error(`Batch ${batchId} not found`);
      }

      if (batch.status === BatchStatus.PENDING) {
        await this.batchesRepository.update(batchId, {
          status: BatchStatus.PROCESSING,
          startedAt: new Date(),
        });
      }

      // Route to vertical-specific service based on batch vertical type
      let productAnalysis;
      
      this.logger.log(`Processing image for vertical: ${batch.verticalType}`);
      
      // Pass verticalType to AI processing for vertical-specific prompts
      productAnalysis = await this.aiProcessingService.processImageAnalysis(
        imageId,
        image.s3Url,
        batch.verticalType,
      );

      await this.imagesRepository.update(imageId, {
        aiAnalysis: productAnalysis as any,
        status: ImageStatus.COMPLETED,
      });

      await this.listingQueue.add('generate-listing', {
        imageId,
        batchId,
        variationCount: 5,
      });

      await this.updateBatchProgress(batchId);

      this.logger.log(`Image ${imageId} processed successfully`);

      return { success: true, imageId };
    } catch (error) {
      this.logger.error(`Failed to process image ${imageId}:`, error);

      await this.imagesRepository.update(imageId, {
        status: ImageStatus.FAILED,
        errorMessage: error.message,
      });

      await this.batchesRepository.update(batchId, {
        failedImages: () => 'failedImages + 1',
      });

      await this.updateBatchProgress(batchId);

      throw error;
    }
  }

  private async updateBatchProgress(batchId: string) {
    const batch = await this.batchesRepository.findOne({
      where: { id: batchId },
      relations: ['images'],
    });

    if (!batch) {
      return;
    }

    const processedCount = batch.images.filter(
      (img) => img.status === ImageStatus.COMPLETED || img.status === ImageStatus.FAILED,
    ).length;

    await this.batchesRepository.update(batchId, {
      processedImages: processedCount,
    });

    if (processedCount === batch.totalImages) {
      const failedCount = batch.images.filter((img) => img.status === ImageStatus.FAILED).length;

      await this.batchesRepository.update(batchId, {
        status: failedCount === batch.totalImages ? BatchStatus.FAILED : BatchStatus.COMPLETED,
        completedAt: new Date(),
      });

      this.logger.log(`Batch ${batchId} completed`);
    }
  }
}
