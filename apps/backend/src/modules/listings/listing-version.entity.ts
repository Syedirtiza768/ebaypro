import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';
import { ListingSpecific } from './listing-specific.entity';

/**
 * ListingVersion entity stores immutable snapshots of listing content
 * Each optimization or edit creates a new version
 */
@Entity('listing_versions')
@Index(['listingId'])
@Index(['createdAt'])
export class ListingVersion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Listing, (listing) => listing.versions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column()
  listingId: string;

  @Column({ type: 'int' })
  versionNumber: number;

  // Content snapshot
  @Column({ type: 'varchar', length: 80 })
  title: string;

  @Column({ type: 'varchar', length: 55, nullable: true })
  subtitle: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ nullable: true })
  ebayCategoryId: string;

  @Column({ type: 'jsonb', nullable: true })
  itemSpecifics: Array<{ key: string; value: string }>;

  @Column({ type: 'jsonb', nullable: true })
  imageUrls: string[];

  // Full snapshot of all listing data at this version
  @Column({ type: 'jsonb', nullable: true })
  snapshotData: any;

  // Whether this version is currently active/published
  @Column({ type: 'boolean', default: false })
  isActive: boolean;

  // AI Generation metadata
  @Column({ type: 'text', nullable: true })
  aiGenerationPrompt: string;

  @Column({ type: 'jsonb', nullable: true })
  aiGenerationResponse: any;

  @Column({ type: 'float', default: 0 })
  aiConfidenceScore: number;

  // Reason for this version
  @Column({ nullable: true })
  changeReason: string; // e.g., 'initial_generation', 'optimization', 'manual_edit'

  @Column({ nullable: true })
  changedDimensions: string; // comma-separated: 'title,price,description'

  // Who created this version
  @Column({ nullable: true })
  createdByUserId: string;

  @Column({ default: false })
  isAiGenerated: boolean;

  // Experiment tracking
  @Column({ nullable: true })
  experimentId: string;

  @Column({ default: false })
  isExperimentVariant: boolean;

  @CreateDateColumn()
  createdAt: Date;

  // Published tracking
  @Column({ type: 'timestamp', nullable: true })
  publishedAt: Date;

  @Column({ nullable: true })
  ebayRevisionId: string;
}
