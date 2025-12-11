import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Image, ImageStatus } from './image.entity';
import { Batch } from '../batch-processing/batch.entity';
import { StorageService } from '../storage/storage.service';
import { QueueService } from '../queue/queue.service';

@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);

  constructor(
    @InjectRepository(Image)
    private imagesRepository: Repository<Image>,
    @InjectRepository(Batch)
    private batchesRepository: Repository<Batch>,
    private storageService: StorageService,
    private queueService: QueueService,
  ) {}

  async uploadImages(files: Express.Multer.File[], batchId: string, userId: string) {
    const batch = await this.batchesRepository.findOne({
      where: { id: batchId, userId },
    });

    if (!batch) {
      throw new NotFoundException('Batch not found');
    }

    const uploadedImages = [];

    for (const file of files) {
      try {
        const { key, url, width, height } =
          await this.storageService.uploadOptimizedImage(file, `batches/${batchId}/images`);

        const { key: thumbKey, url: thumbUrl } =
          await this.storageService.createThumbnail(file, `batches/${batchId}/thumbnails`);

        const image = this.imagesRepository.create({
          batchId,
          originalName: file.originalname,
          fileName: key.split('/').pop(),
          fileSize: file.size,
          mimeType: file.mimetype,
          s3Key: key,
          s3Url: url,
          thumbnailS3Key: thumbKey,
          thumbnailS3Url: thumbUrl,
          width,
          height,
          status: ImageStatus.PENDING,
        });

        await this.imagesRepository.save(image);
        uploadedImages.push(image);

        this.logger.log(`Uploaded image ${image.id} for batch ${batchId}`);
      } catch (error) {
        this.logger.error(`Failed to upload image ${file.originalname}:`, error);
      }
    }

    await this.batchesRepository.update(batchId, {
      totalImages: () => `totalImages + ${uploadedImages.length}`,
    });

    const imageIds = uploadedImages.map((img) => img.id);
    await this.queueService.addBatchProcessingJobs(imageIds, batchId);

    return uploadedImages;
  }

  async findById(id: string): Promise<Image> {
    const image = await this.imagesRepository.findOne({
      where: { id },
      relations: ['batch', 'listings'],
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    return image;
  }

  async findByBatch(batchId: string) {
    return this.imagesRepository.find({
      where: { batchId },
      order: { createdAt: 'ASC' },
    });
  }

  async deleteImage(id: string, userId: string) {
    const image = await this.imagesRepository.findOne({
      where: { id },
      relations: ['batch'],
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    if (image.batch.userId !== userId) {
      throw new NotFoundException('Image not found');
    }

    await this.imagesRepository.delete(id);

    this.logger.log(`Deleted image ${id}`);

    return { success: true };
  }
}
