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
import { Listing } from './listing.entity';
import { ListingVersion } from './listing-version.entity';
import { Store } from '../stores/store.entity';
import {
  OptimizationDimension,
  OptimizationTrigger,
  OptimizationActionStatus,
} from '../../common/enums/listing.enum';

/**
 * OptimizationAction tracks optimization suggestions and their outcomes
 */
@Entity('optimization_actions')
@Index(['listingId'])
@Index(['storeId'])
@Index(['status'])
@Index(['createdAt'])
export class OptimizationAction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Listing, (listing) => listing.optimizationActions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column()
  listingId: string;

  @ManyToOne(() => Store, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'storeId' })
  store: Store;

  @Column()
  storeId: string;

  // What triggered this optimization
  @Column({
    type: 'enum',
    enum: OptimizationTrigger,
  })
  trigger: OptimizationTrigger;

  @Column({ type: 'text', nullable: true })
  triggerDetails: string; // JSON with specific metric values that triggered

  // What dimensions are being optimized
  @Column({
    type: 'enum',
    enum: OptimizationDimension,
    array: true,
  })
  dimensions: OptimizationDimension[];

  // Before state (version ID)
  @ManyToOne(() => ListingVersion, { nullable: true })
  @JoinColumn({ name: 'beforeVersionId' })
  beforeVersion: ListingVersion;

  @Column({ nullable: true })
  beforeVersionId: string;

  // After state (proposed version ID)
  @ManyToOne(() => ListingVersion, { nullable: true })
  @JoinColumn({ name: 'proposedVersionId' })
  proposedVersion: ListingVersion;

  @Column({ nullable: true })
  proposedVersionId: string;

  // AI reasoning
  @Column({ type: 'text', nullable: true })
  aiReasoning: string;

  @Column({ type: 'jsonb', nullable: true })
  aiAnalysis: any;

  // Specific changes (for UI display)
  @Column({ type: 'jsonb', nullable: true })
  changes: {
    dimension: string;
    before: string;
    after: string;
  }[];

  // Proposed changes data
  @Column({ type: 'jsonb', nullable: true })
  proposedData: any;

  // Outcome data after experiment
  @Column({ type: 'jsonb', nullable: true })
  outcomeData: any;

  // Error message if action failed
  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  // Resulting version ID after applying this action
  @Column({ nullable: true })
  resultingVersionId: string;

  // Detailed change analysis
  @Column({ type: 'jsonb', nullable: true })
  changeAnalysis: any;

  // When outcome was determined
  @Column({ type: 'timestamp', nullable: true })
  outcomeDeterminedAt: Date;

  // Flag for experiment ended
  @Column({ type: 'boolean', default: false })
  experimentEnded: boolean;

  // Status tracking
  @Column({
    type: 'enum',
    enum: OptimizationActionStatus,
    default: OptimizationActionStatus.PENDING_APPROVAL,
  })
  status: OptimizationActionStatus;

  // Approval tracking
  @Column({ nullable: true })
  approvedByUserId: string;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  rejectedAt: Date;

  @Column({ type: 'text', nullable: true })
  rejectionReason: string;

  // Application tracking
  @Column({ type: 'timestamp', nullable: true })
  appliedAt: Date;

  @Column({ type: 'text', nullable: true })
  applicationError: string;

  // Experiment tracking
  @Column({ nullable: true })
  experimentId: string;

  @Column({ default: false })
  isAbTest: boolean;

  @Column({ type: 'timestamp', nullable: true })
  experimentStartedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  experimentEndedAt: Date;

  // Outcome tracking
  @Column({ type: 'jsonb', nullable: true })
  outcomeMetrics: {
    impressionsDelta: number;
    ctrDelta: number;
    viewsDelta: number;
    salesDelta: number;
    revenueDelta: number;
  };

  @Column({ default: false })
  outcomePositive: boolean;

  @Column({ type: 'timestamp', nullable: true })
  outcomeEvaluatedAt: Date;

  // Expiry (for pending actions)
  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
