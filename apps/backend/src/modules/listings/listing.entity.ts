import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Image } from '../images/image.entity';
import { ListingVariation } from './listing-variation.entity';
import { ListingSpecific } from './listing-specific.entity';
import { ListingFitment } from './listing-fitment.entity';
import { ListingMeasurements } from './listing-measurements.entity';
import { ListingMedia } from './listing-media.entity';
import { ListingVersion } from './listing-version.entity';
import { PerformanceMetricSnapshot } from './performance-metric-snapshot.entity';
import { OptimizationAction } from './optimization-action.entity';
import { Store } from '../stores/store.entity';
import { VerticalType } from '../../common/enums/vertical-type.enum';
import { EbayValidationStatus } from '../../common/enums/ebay-validation-status.enum';
import { ListingFormat, PlacementOnVehicle } from '../../common/enums/ebay-motors.enum';
import { ListingHealthState, ListingPublishStatus } from '../../common/enums/listing.enum';

export enum ListingStatus {
  DRAFT = 'draft',
  PENDING_REVIEW = 'pending_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  EXPORTED = 'exported',
  PUBLISHED = 'published',
}

export enum ListingCondition {
  NEW = 'NEW',
  LIKE_NEW = 'LIKE_NEW',
  USED_EXCELLENT = 'USED_EXCELLENT',
  USED_GOOD = 'USED_GOOD',
  USED_ACCEPTABLE = 'USED_ACCEPTABLE',
  FOR_PARTS = 'FOR_PARTS',
}

@Entity('listings')
@Index(['storeId'])
@Index(['userId'])
@Index(['publishStatus'])
@Index(['healthState'])
@Index(['verticalType'])
export class Listing {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Store relationship (multi-tenant)
  @ManyToOne(() => Store, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'storeId' })
  store: Store;

  @Column({ nullable: true })
  storeId: string;

  @Column({
    type: 'enum',
    enum: VerticalType,
    default: VerticalType.THRIFT_CLOTHES,
  })
  verticalType: VerticalType;

  @Column({ type: 'varchar', length: 80 })
  title: string;

  @Column({ type: 'varchar', length: 55, nullable: true })
  subtitle: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  compareAtPrice: number;

  @Column({
    type: 'enum',
    enum: ListingCondition,
    default: ListingCondition.USED_GOOD,
  })
  condition: ListingCondition;

  @Column({ type: 'text', nullable: true })
  conditionDescription: string;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column({ nullable: true })
  sku: string;

  @Column({ nullable: true })
  upc: string;

  @Column({ nullable: true })
  ean: string;

  @Column({ nullable: true })
  isbn: string;

  @Column({ nullable: true })
  country: string;

  @Column({ nullable: true })
  itemLocation: string;

  @Column({ nullable: true })
  storeCategory: string;

  // eBay Motors-specific fields
  @Column({ nullable: true })
  brand: string;

  @Column({ nullable: true })
  manufacturerPartNumber: string; // MPN

  @Column({ type: 'text', nullable: true })
  oeOemPartNumbers: string; // Comma-separated OE/OEM part numbers

  @Column({ type: 'text', nullable: true })
  interchangePartNumbers: string; // Comma-separated interchange part numbers

  @Column({ nullable: true })
  partType: string;

  @Column({
    type: 'enum',
    enum: PlacementOnVehicle,
    nullable: true,
  })
  placementOnVehicle: PlacementOnVehicle;

  @Column({ nullable: true })
  warranty: string;

  @Column({ default: false })
  performancePart: boolean;

  @Column({ default: false })
  universalFitment: boolean;

  @Column({ default: false })
  vintagePart: boolean;

  @Column({ default: false })
  classicPart: boolean;

  @Column({ nullable: true })
  material: string;

  @Column({ nullable: true })
  finish: string;

  @Column({ nullable: true })
  countryOfManufacture: string;

  @Column({ default: false })
  customBundle: boolean;

  @Column({ type: 'text', nullable: true })
  bundleDescription: string;

  // Compliance fields
  @Column({ default: false })
  hazmat: boolean;

  @Column({ type: 'text', nullable: true })
  epaWarnings: string;

  @Column({ type: 'text', nullable: true })
  prop65Warnings: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  coreCharge: number;

  @Column({ type: 'text', nullable: true })
  usedPartConditionNotes: string;

  // Best offer settings
  @Column({ default: false })
  bestOfferEnabled: boolean;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  bestOfferMinPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  bestOfferAutoAccept: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  bestOfferAutoDecline: number;

  @Column({ nullable: true })
  ebayCategory: string;

  @Column({ nullable: true })
  ebayCategoryId: string;

  @Column({
    type: 'enum',
    enum: ListingFormat,
    default: ListingFormat.FIXED_PRICE,
  })
  listingFormat: ListingFormat;

  @Column({ type: 'int', default: 30, nullable: true })
  duration: number; // Days for auction/listing duration

  @Column({
    type: 'enum',
    enum: EbayValidationStatus,
    default: EbayValidationStatus.PENDING,
  })
  ebayValidationStatus: EbayValidationStatus;

  @Column({ type: 'jsonb', nullable: true })
  validationErrors: Record<string, any>;

  @Column({
    type: 'enum',
    enum: ListingStatus,
    default: ListingStatus.DRAFT,
  })
  status: ListingStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  shippingCost: number;

  @Column({ default: false })
  freeShipping: boolean;

  @Column({ type: 'varchar', nullable: true })
  shippingService: string;

  @Column({ type: 'int', default: 3 })
  handlingTime: number;

  @Column({ default: true })
  returnsAccepted: boolean;

  @Column({ type: 'int', default: 30, nullable: true })
  returnPeriod: number;

  @Column({ nullable: true })
  returnShippingPaidBy: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  restockingFee: number;

  @Column({ type: 'int', default: 0 })
  variationCount: number;

  @Column({ type: 'jsonb', nullable: true })
  seoKeywords: string[];

  @Column({ type: 'jsonb', nullable: true })
  imageUrls: string[];

  @Column({ type: 'float', default: 0 })
  aiConfidenceScore: number;

  // AI Batch Listings v2 - Extra fields (nullable, non-breaking)
  @Column({ type: 'jsonb', nullable: true })
  extraItemSpecifics: Record<string, any>; // Stores ItemSpecific[] for future-proofing

  @Column({ type: 'jsonb', nullable: true })
  compatibleVehicles: Record<string, any>; // Stores CompatibilityVehicle[] for motor parts

  @Column({ type: 'jsonb', nullable: true })
  clothingMeasurements: Record<string, any>; // Extended measurements for thrift clothing

  @Column({ type: 'jsonb', nullable: true })
  batchMetadata: Record<string, any>; // General metadata for batch processing

  @ManyToOne(() => User, (user) => user.listings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @ManyToOne(() => Image, (image) => image.listings, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'imageId' })
  image: Image;

  @Column({ nullable: true })
  imageId: string;

  @OneToMany(() => ListingVariation, (variation) => variation.listing, {
    cascade: true,
  })
  variations: ListingVariation[];

  @OneToMany(() => ListingSpecific, (specific) => specific.listing, {
    cascade: true,
  })
  specifics: ListingSpecific[];

  @OneToMany(() => ListingFitment, (fitment) => fitment.listing, {
    cascade: true,
  })
  fitment: ListingFitment[];

  @OneToMany(() => ListingMedia, (media) => media.listing, {
    cascade: true,
  })
  media: ListingMedia[];

  @OneToOne(() => ListingMeasurements, (measurements) => measurements.listing, {
    cascade: true,
  })
  measurements: ListingMeasurements;

  // New: Versioning relationship
  @OneToMany(() => ListingVersion, (version) => version.listing, {
    cascade: true,
  })
  versions: ListingVersion[];

  @Column({ nullable: true })
  currentVersionId: string;

  // New: Performance metrics
  @OneToMany(() => PerformanceMetricSnapshot, (snapshot) => snapshot.listing, {
    cascade: true,
  })
  metricSnapshots: PerformanceMetricSnapshot[];

  // New: Optimization actions
  @OneToMany(() => OptimizationAction, (action) => action.listing, {
    cascade: true,
  })
  optimizationActions: OptimizationAction[];

  // New: Publishing status (more granular than status)
  @Column({
    type: 'enum',
    enum: ListingPublishStatus,
    default: ListingPublishStatus.DRAFT,
  })
  publishStatus: ListingPublishStatus;

  // New: Health state for monitoring
  @Column({
    type: 'enum',
    enum: ListingHealthState,
    default: ListingHealthState.HEALTHY,
  })
  healthState: ListingHealthState;

  @Column({ type: 'float', default: 100 })
  healthScore: number; // 0-100

  @Column({ type: 'timestamp', nullable: true })
  lastHealthCheckAt: Date;

  // New: eBay listing reference
  @Column({ nullable: true })
  ebayListingId: string;

  @Column({ nullable: true })
  ebayItemId: string;

  @Column({ nullable: true })
  ebayOfferId: string;

  @Column({ nullable: true })
  ebayInventoryItemId: string;

  @Column({ type: 'timestamp', nullable: true })
  ebayLastSyncedAt: Date;

  // eBay listing status (from eBay API)
  @Column({ nullable: true })
  ebayListingStatus: string; // e.g., 'ACTIVE', 'ENDED', 'SUSPENDED'

  // Category for categorization
  @Column({ nullable: true })
  category: string;

  // New: Cooldown tracking for optimizations
  @Column({ type: 'timestamp', nullable: true })
  lastPriceChangeAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastTitleChangeAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastDescriptionChangeAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  exportedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt: Date;
}
