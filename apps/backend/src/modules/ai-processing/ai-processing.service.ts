import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OpenAIService, ProductAnalysis } from './openai.service';
import { AIProcessingLog, ProcessingStage, ProcessingStatus } from './ai-processing-log.entity';

@Injectable()
export class AIProcessingService {
  private readonly logger = new Logger(AIProcessingService.name);

  constructor(
    private openAIService: OpenAIService,
    @InjectRepository(AIProcessingLog)
    private logsRepository: Repository<AIProcessingLog>,
  ) {}

  async processImageAnalysis(imageId: string, imageUrl: string, verticalType: string = 'THRIFT_CLOTHES'): Promise<ProductAnalysis> {
    const startTime = Date.now();

    const log = this.logsRepository.create({
      imageId,
      stage: ProcessingStage.IMAGE_ANALYSIS,
      status: ProcessingStatus.STARTED,
      requestPayload: { imageUrl, verticalType },
    });

    await this.logsRepository.save(log);

    try {
      const analysis = await this.openAIService.analyzeProductImage(imageUrl, verticalType);

      const processingTime = Date.now() - startTime;

      await this.logsRepository.update(log.id, {
        status: ProcessingStatus.SUCCESS,
        responseData: analysis as any,
        processingTimeMs: processingTime,
      });

      this.logger.log(`Image ${imageId} analyzed successfully`);

      return analysis;
    } catch (error) {
      await this.logsRepository.update(log.id, {
        status: ProcessingStatus.FAILED,
        errorMessage: error.message,
        processingTimeMs: Date.now() - startTime,
      });

      this.logger.error(`Failed to analyze image ${imageId}:`, error);
      throw error;
    }
  }

  async generateListings(
    imageId: string,
    productAnalysis: ProductAnalysis,
    imageUrl: string,
    variationCount: number = 5,
  ) {
    const startTime = Date.now();

    const log = this.logsRepository.create({
      imageId,
      stage: ProcessingStage.LISTING_GENERATION,
      status: ProcessingStatus.STARTED,
      requestPayload: { productAnalysis, variationCount },
    });

    await this.logsRepository.save(log);

    try {
      const variations = await this.openAIService.generateListingVariations(
        productAnalysis,
        imageUrl,
        variationCount,
      );

      const processingTime = Date.now() - startTime;

      await this.logsRepository.update(log.id, {
        status: ProcessingStatus.SUCCESS,
        responseData: { variations },
        processingTimeMs: processingTime,
      });

      this.logger.log(`Generated ${variations.length} variations for image ${imageId}`);

      return variations;
    } catch (error) {
      await this.logsRepository.update(log.id, {
        status: ProcessingStatus.FAILED,
        errorMessage: error.message,
        processingTimeMs: Date.now() - startTime,
      });

      this.logger.error(`Failed to generate listings for image ${imageId}:`, error);
      throw error;
    }
  }

  async retryFailedProcessing(imageId: string, stage: ProcessingStage) {
    const failedLog = await this.logsRepository.findOne({
      where: {
        imageId,
        stage,
        status: ProcessingStatus.FAILED,
      },
      order: { createdAt: 'DESC' },
    });

    if (!failedLog) {
      throw new Error('No failed processing log found');
    }

    const retryLog = this.logsRepository.create({
      imageId,
      stage,
      status: ProcessingStatus.RETRYING,
      requestPayload: failedLog.requestPayload,
      retryCount: failedLog.retryCount + 1,
    });

    await this.logsRepository.save(retryLog);

    this.logger.log(`Retrying ${stage} for image ${imageId} (attempt ${retryLog.retryCount})`);
  }

  async getProcessingLogs(imageId: string) {
    return this.logsRepository.find({
      where: { imageId },
      order: { createdAt: 'ASC' },
    });
  }

  async getFailedProcessing(imageId?: string) {
    const where: any = { status: ProcessingStatus.FAILED };
    if (imageId) {
      where.imageId = imageId;
    }

    return this.logsRepository.find({
      where,
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }
}
