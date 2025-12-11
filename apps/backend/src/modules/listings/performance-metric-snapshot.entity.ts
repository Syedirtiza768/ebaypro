import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';
import { Store } from '../stores/store.entity';

/**
 * PerformanceMetricSnapshot stores point-in-time metrics for listings
 * Collected periodically from eBay Analytics and Traffic APIs
 */
@Entity('performance_metric_snapshots')
@Index(['listingId', 'snapshotDate'])
@Index(['storeId', 'snapshotDate'])
@Index(['snapshotDate'])
export class PerformanceMetricSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Listing, (listing) => listing.metricSnapshots, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column()
  listingId: string;

  @ManyToOne(() => Store, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'storeId' })
  store: Store;

  @Column()
  storeId: string;

  // Date this snapshot represents
  @Column({ type: 'date' })
  snapshotDate: Date;

  // Traffic metrics
  @Column({ type: 'int', default: 0 })
  impressions: number;

  @Column({ type: 'int', default: 0 })
  pageViews: number;

  @Column({ type: 'float', default: 0 })
  clickThroughRate: number; // percentage

  @Column({ type: 'int', default: 0 })
  watchers: number;

  @Column({ type: 'int', default: 0 })
  watchersAdded: number;

  @Column({ type: 'int', default: 0 })
  watchersRemoved: number;

  // Sales metrics
  @Column({ type: 'int', default: 0 })
  quantitySold: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  revenue: number;

  @Column({ type: 'float', default: 0 })
  conversionRate: number; // percentage

  // Competitive metrics
  @Column({ type: 'int', nullable: true })
  searchRankPosition: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  competitorAvgPrice: number;

  @Column({ type: 'int', nullable: true })
  competitorCount: number;

  // Best offer metrics
  @Column({ type: 'int', default: 0 })
  bestOfferCount: number;

  @Column({ type: 'int', default: 0 })
  bestOfferAccepted: number;

  @Column({ type: 'int', default: 0 })
  bestOfferDeclined: number;

  // eBay-provided recommendations count
  @Column({ type: 'int', default: 0 })
  pendingRecommendations: number;

  // Calculated health score (0-100)
  @Column({ type: 'float', default: 0 })
  healthScore: number;

  // Version that was active during this snapshot
  @Column({ nullable: true })
  activeVersionId: string;

  @CreateDateColumn()
  createdAt: Date;
}
