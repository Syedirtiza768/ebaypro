import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Batch } from '../batch-processing/batch.entity';
import { Image } from '../images/image.entity';
import { Listing } from '../listings/listing.entity';
import { Store } from '../stores/store.entity';
import { JobType, JobStatus } from '../../common/enums/listing.enum';

/**
 * Job entity tracks individual processing jobs in the pipeline
 */
@Entity('jobs')
@Index(['storeId', 'status'])
@Index(['batchId'])
@Index(['type', 'status'])
@Index(['createdAt'])
export class Job {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Store, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'storeId' })
  store: Store;

  @Column({ nullable: true })
  storeId: string;

  @Column({
    type: 'enum',
    enum: JobType,
  })
  type: JobType;

  @Column({
    type: 'enum',
    enum: JobStatus,
    default: JobStatus.PENDING,
  })
  status: JobStatus;

  // Reference to batch (for batch jobs)
  @ManyToOne(() => Batch, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'batchId' })
  batch: Batch;

  @Column({ nullable: true })
  batchId: string;

  // Reference to image (for image processing jobs)
  @ManyToOne(() => Image, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'imageId' })
  image: Image;

  @Column({ nullable: true })
  imageId: string;

  // Reference to listing (for listing jobs)
  @ManyToOne(() => Listing, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column({ nullable: true })
  listingId: string;

  // Job payload
  @Column({ type: 'jsonb', nullable: true })
  payload: any;

  // BullMQ job reference
  @Column({ nullable: true })
  bullmqJobId: string;

  @Column({ nullable: true })
  queueName: string;

  // Progress tracking
  @Column({ type: 'int', default: 0 })
  progress: number; // 0-100

  @Column({ type: 'text', nullable: true })
  progressMessage: string;

  // Retry tracking
  @Column({ type: 'int', default: 0 })
  attemptCount: number;

  @Column({ type: 'int', default: 3 })
  maxAttempts: number;

  @Column({ type: 'timestamp', nullable: true })
  lastAttemptAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  nextRetryAt: Date;

  // Result tracking
  @Column({ type: 'jsonb', nullable: true })
  result: any;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'text', nullable: true })
  error: string; // Alias for errorMessage for compatibility

  @Column({ type: 'jsonb', nullable: true })
  errorDetails: any;

  // Timing
  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @Column({ type: 'int', nullable: true })
  durationMs: number;

  // Priority (higher = more urgent)
  @Column({ type: 'int', default: 0 })
  priority: number;

  // Scheduled execution
  @Column({ type: 'timestamp', nullable: true })
  scheduledFor: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
