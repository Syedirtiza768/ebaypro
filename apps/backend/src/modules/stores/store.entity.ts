import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';
import {
  StoreStatus,
  PricingStrategy,
  AutomationLevel,
} from '../../common/enums/store.enum';
import { VerticalType } from '../../common/enums/vertical-type.enum';

export interface EbayOAuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
  tokenType: string;
  scope?: string;
}

export interface StoreSettings {
  defaultVerticalType: VerticalType;
  pricingStrategy: PricingStrategy;
  automationLevel: AutomationLevel;
  abTestingEnabled: boolean;
  abTestingAggressiveness: number; // 0-100
  defaultShippingPolicy?: string;
  defaultReturnPolicy?: string;
  defaultPaymentPolicy?: string;
  autoApplyRecommendations: boolean;
  // Optimization cooldowns (in hours)
  priceCooldownHours: number;
  titleCooldownHours: number;
  descriptionCooldownHours: number;
  // Threshold settings
  lowImpressionsThreshold: number;
  lowCtrThreshold: number; // percentage
  healthScoreOptimizeThreshold: number;
  healthScoreCriticalThreshold: number;
}

export interface EbaySellerInfo {
  userId: string;
  username: string;
  storeName?: string;
  storeUrl?: string;
  feedbackScore?: number;
  feedbackPercentage?: number;
  registrationDate?: Date;
}

@Entity('stores')
@Index(['userId'])
@Index(['tenantId'])
@Index(['status'])
export class Store {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Multi-tenant support
  @ManyToOne(() => import('../tenants/tenant.entity').Tenant, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'tenantId' })
  tenant: import('../tenants/tenant.entity').Tenant;

  @Column({ nullable: true })
  @Index()
  tenantId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: StoreStatus,
    default: StoreStatus.PENDING_SETUP,
  })
  status: StoreStatus;

  // eBay OAuth Integration
  @Column({ type: 'jsonb', nullable: true })
  ebayTokens: EbayOAuthTokens;

  @Column({ type: 'jsonb', nullable: true })
  ebaySellerInfo: EbaySellerInfo;

  @Column({ nullable: true })
  ebayMarketplace: string; // e.g., EBAY_US, EBAY_UK, EBAY_DE

  @Column({ default: false })
  ebayConnected: boolean;

  @Column({ type: 'timestamp', nullable: true })
  ebayConnectedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  ebayTokenLastRefreshed: Date;

  // eBay access token (for API calls)
  @Column({ type: 'text', nullable: true })
  ebayAccessToken: string;

  @Column({ type: 'timestamp', nullable: true })
  ebayTokenExpiresAt: Date;

  // Store Settings
  @Column({
    type: 'jsonb',
    default: () => `'${JSON.stringify({
      defaultVerticalType: VerticalType.THRIFT_CLOTHES,
      pricingStrategy: PricingStrategy.BALANCED,
      automationLevel: AutomationLevel.SEMI_AUTO,
      abTestingEnabled: false,
      abTestingAggressiveness: 50,
      autoApplyRecommendations: false,
      priceCooldownHours: 24,
      titleCooldownHours: 48,
      descriptionCooldownHours: 72,
      lowImpressionsThreshold: 100,
      lowCtrThreshold: 1.0,
      healthScoreOptimizeThreshold: 50,
      healthScoreCriticalThreshold: 30,
    })}'::jsonb`,
  })
  settings: StoreSettings;

  // Statistics (denormalized for quick access)
  @Column({ type: 'int', default: 0 })
  totalListings: number;

  @Column({ type: 'int', default: 0 })
  activeListings: number;

  @Column({ type: 'int', default: 0 })
  totalSales: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  totalRevenue: number;

  // Owner relationship
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastSyncedAt: Date;
}
