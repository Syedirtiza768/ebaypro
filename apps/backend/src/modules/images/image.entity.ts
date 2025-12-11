import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Batch } from '../batch-processing/batch.entity';
import { Listing } from '../listings/listing.entity';

export enum ImageStatus {
  PENDING = 'pending',
  UPLOADING = 'uploading',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

@Entity('images')
export class Image {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  originalName: string;

  @Column()
  fileName: string;

  @Column()
  fileSize: number;

  @Column()
  mimeType: string;

  @Column()
  s3Key: string;

  @Column()
  s3Url: string;

  @Column({ nullable: true })
  thumbnailS3Key: string;

  @Column({ nullable: true })
  thumbnailS3Url: string;

  @Column({ type: 'int', nullable: true })
  width: number;

  @Column({ type: 'int', nullable: true })
  height: number;

  @Column({
    type: 'enum',
    enum: ImageStatus,
    default: ImageStatus.PENDING,
  })
  status: ImageStatus;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'jsonb', nullable: true })
  aiAnalysis: any;

  @ManyToOne(() => Batch, (batch) => batch.images, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'batchId' })
  batch: Batch;

  @Column()
  batchId: string;

  @OneToMany(() => Listing, (listing) => listing.image)
  listings: Listing[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
