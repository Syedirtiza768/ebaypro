import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum ProcessingStage {
  IMAGE_UPLOAD = 'image_upload',
  IMAGE_ANALYSIS = 'image_analysis',
  PRODUCT_IDENTIFICATION = 'product_identification',
  CATEGORY_MAPPING = 'category_mapping',
  PRICE_ANALYSIS = 'price_analysis',
  LISTING_GENERATION = 'listing_generation',
  VARIATION_GENERATION = 'variation_generation',
}

export enum ProcessingStatus {
  STARTED = 'started',
  SUCCESS = 'success',
  FAILED = 'failed',
  RETRYING = 'retrying',
}

@Entity('ai_processing_logs')
@Index(['imageId', 'stage'])
export class AIProcessingLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index()
  imageId: string;

  @Column({ nullable: true })
  @Index()
  listingId: string;

  @Column({
    type: 'enum',
    enum: ProcessingStage,
  })
  stage: ProcessingStage;

  @Column({
    type: 'enum',
    enum: ProcessingStatus,
  })
  status: ProcessingStatus;

  @Column({ type: 'text', nullable: true })
  prompt: string;

  @Column({ type: 'jsonb', nullable: true })
  requestPayload: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  responseData: any;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'int', nullable: true })
  tokensUsed: number;

  @Column({ type: 'int', nullable: true })
  processingTimeMs: number;

  @Column({ type: 'int', default: 0 })
  retryCount: number;

  @Column({ nullable: true })
  model: string;

  @CreateDateColumn()
  createdAt: Date;
}
