import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOptimizationSystemTables1733600000000 implements MigrationInterface {
  name = 'AddOptimizationSystemTables1733600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create new enums
    await queryRunner.query(`
      CREATE TYPE "public"."store_status_enum" AS ENUM (
        'pending_setup',
        'active',
        'suspended',
        'deactivated'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."pricing_strategy_enum" AS ENUM (
        'aggressive',
        'balanced',
        'high_margin'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."automation_level_enum" AS ENUM (
        'manual',
        'semi_auto',
        'full_auto'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."store_user_role_enum" AS ENUM (
        'owner',
        'manager',
        'lister',
        'viewer'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."listing_health_state_enum" AS ENUM (
        'healthy',
        'watch',
        'optimize',
        'critical'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."listing_publish_status_enum" AS ENUM (
        'draft',
        'draft_category_selected',
        'draft_ready_for_review',
        'draft_auto_publish_pending',
        'pending_publish',
        'publishing',
        'published',
        'publish_failed',
        'ended',
        'sold',
        'revision_pending',
        'revision_publishing'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."optimization_dimension_enum" AS ENUM (
        'title',
        'description',
        'price',
        'item_specifics',
        'images',
        'category',
        'shipping'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."optimization_trigger_enum" AS ENUM (
        'low_impressions',
        'low_ctr',
        'high_views_low_sales',
        'high_watchers_low_sales',
        'price_undercut',
        'ebay_recommendation',
        'scheduled',
        'manual'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."optimization_action_status_enum" AS ENUM (
        'pending_approval',
        'approved',
        'rejected',
        'applied',
        'failed',
        'expired'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."job_type_enum" AS ENUM (
        'image_analysis',
        'category_routing',
        'listing_generation',
        'listing_publish',
        'listing_revision',
        'metrics_collection',
        'optimization_analysis',
        'learning_aggregation'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "public"."job_status_enum" AS ENUM (
        'pending',
        'queued',
        'processing',
        'completed',
        'failed',
        'retrying',
        'cancelled'
      )
    `);

    // Create stores table
    await queryRunner.query(`
      CREATE TABLE "stores" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "description" character varying,
        "status" "public"."store_status_enum" NOT NULL DEFAULT 'pending_setup',
        "ebayTokens" jsonb,
        "ebaySellerInfo" jsonb,
        "ebayMarketplace" character varying,
        "ebayConnected" boolean NOT NULL DEFAULT false,
        "ebayConnectedAt" TIMESTAMP,
        "ebayTokenLastRefreshed" TIMESTAMP,
        "settings" jsonb NOT NULL DEFAULT '{"defaultVerticalType":"THRIFT_CLOTHES","pricingStrategy":"balanced","automationLevel":"semi_auto","abTestingEnabled":false,"abTestingAggressiveness":50,"autoApplyRecommendations":false,"priceCooldownHours":24,"titleCooldownHours":48,"descriptionCooldownHours":72,"lowImpressionsThreshold":100,"lowCtrThreshold":1.0,"healthScoreOptimizeThreshold":50,"healthScoreCriticalThreshold":30}'::jsonb,
        "totalListings" integer NOT NULL DEFAULT 0,
        "activeListings" integer NOT NULL DEFAULT 0,
        "totalSales" integer NOT NULL DEFAULT 0,
        "totalRevenue" numeric(10,2) NOT NULL DEFAULT 0,
        "userId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "lastSyncedAt" TIMESTAMP,
        CONSTRAINT "PK_stores" PRIMARY KEY ("id")
      )
    `);

    // Create store_users table
    await queryRunner.query(`
      CREATE TABLE "store_users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "storeId" uuid NOT NULL,
        "userId" uuid NOT NULL,
        "role" "public"."store_user_role_enum" NOT NULL DEFAULT 'viewer',
        "isActive" boolean NOT NULL DEFAULT true,
        "invitedAt" TIMESTAMP,
        "acceptedAt" TIMESTAMP,
        "invitedByUserId" character varying,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_store_users" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_store_users_store_user" UNIQUE ("storeId", "userId")
      )
    `);

    // Create listing_versions table
    await queryRunner.query(`
      CREATE TABLE "listing_versions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "listingId" uuid NOT NULL,
        "versionNumber" integer NOT NULL,
        "title" character varying(80) NOT NULL,
        "subtitle" character varying(55),
        "description" text NOT NULL,
        "price" numeric(10,2) NOT NULL,
        "ebayCategoryId" character varying,
        "itemSpecifics" jsonb,
        "imageUrls" jsonb,
        "aiGenerationPrompt" text,
        "aiGenerationResponse" jsonb,
        "aiConfidenceScore" float NOT NULL DEFAULT 0,
        "changeReason" character varying,
        "changedDimensions" character varying,
        "createdByUserId" character varying,
        "isAiGenerated" boolean NOT NULL DEFAULT false,
        "experimentId" character varying,
        "isExperimentVariant" boolean NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "publishedAt" TIMESTAMP,
        "ebayRevisionId" character varying,
        CONSTRAINT "PK_listing_versions" PRIMARY KEY ("id")
      )
    `);

    // Create performance_metric_snapshots table
    await queryRunner.query(`
      CREATE TABLE "performance_metric_snapshots" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "listingId" uuid NOT NULL,
        "storeId" uuid NOT NULL,
        "snapshotDate" date NOT NULL,
        "impressions" integer NOT NULL DEFAULT 0,
        "pageViews" integer NOT NULL DEFAULT 0,
        "clickThroughRate" float NOT NULL DEFAULT 0,
        "watchers" integer NOT NULL DEFAULT 0,
        "watchersAdded" integer NOT NULL DEFAULT 0,
        "watchersRemoved" integer NOT NULL DEFAULT 0,
        "quantitySold" integer NOT NULL DEFAULT 0,
        "revenue" numeric(10,2) NOT NULL DEFAULT 0,
        "conversionRate" float NOT NULL DEFAULT 0,
        "searchRankPosition" integer,
        "competitorAvgPrice" numeric(10,2),
        "competitorCount" integer,
        "bestOfferCount" integer NOT NULL DEFAULT 0,
        "bestOfferAccepted" integer NOT NULL DEFAULT 0,
        "bestOfferDeclined" integer NOT NULL DEFAULT 0,
        "pendingRecommendations" integer NOT NULL DEFAULT 0,
        "healthScore" float NOT NULL DEFAULT 0,
        "activeVersionId" character varying,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_performance_metric_snapshots" PRIMARY KEY ("id")
      )
    `);

    // Create optimization_actions table
    await queryRunner.query(`
      CREATE TABLE "optimization_actions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "listingId" uuid NOT NULL,
        "storeId" uuid NOT NULL,
        "trigger" "public"."optimization_trigger_enum" NOT NULL,
        "triggerDetails" text,
        "dimensions" "public"."optimization_dimension_enum"[] NOT NULL,
        "beforeVersionId" uuid,
        "proposedVersionId" uuid,
        "aiReasoning" text,
        "aiAnalysis" jsonb,
        "changes" jsonb,
        "status" "public"."optimization_action_status_enum" NOT NULL DEFAULT 'pending_approval',
        "approvedByUserId" character varying,
        "approvedAt" TIMESTAMP,
        "rejectedAt" TIMESTAMP,
        "rejectionReason" text,
        "appliedAt" TIMESTAMP,
        "applicationError" text,
        "experimentId" character varying,
        "isAbTest" boolean NOT NULL DEFAULT false,
        "experimentStartedAt" TIMESTAMP,
        "experimentEndedAt" TIMESTAMP,
        "outcomeMetrics" jsonb,
        "outcomePositive" boolean NOT NULL DEFAULT false,
        "outcomeEvaluatedAt" TIMESTAMP,
        "expiresAt" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_optimization_actions" PRIMARY KEY ("id")
      )
    `);

    // Create jobs table
    await queryRunner.query(`
      CREATE TABLE "jobs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "storeId" uuid,
        "type" "public"."job_type_enum" NOT NULL,
        "status" "public"."job_status_enum" NOT NULL DEFAULT 'pending',
        "batchId" uuid,
        "imageId" uuid,
        "listingId" uuid,
        "payload" jsonb,
        "bullmqJobId" character varying,
        "queueName" character varying,
        "progress" integer NOT NULL DEFAULT 0,
        "progressMessage" text,
        "attemptCount" integer NOT NULL DEFAULT 0,
        "maxAttempts" integer NOT NULL DEFAULT 3,
        "lastAttemptAt" TIMESTAMP,
        "nextRetryAt" TIMESTAMP,
        "result" jsonb,
        "errorMessage" text,
        "errorDetails" jsonb,
        "startedAt" TIMESTAMP,
        "completedAt" TIMESTAMP,
        "durationMs" integer,
        "priority" integer NOT NULL DEFAULT 0,
        "scheduledFor" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_jobs" PRIMARY KEY ("id")
      )
    `);

    // Add new columns to listings table
    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "storeId" uuid
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "currentVersionId" character varying
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "publishStatus" "public"."listing_publish_status_enum" DEFAULT 'draft'
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "healthState" "public"."listing_health_state_enum" DEFAULT 'healthy'
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "healthScore" float DEFAULT 100
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "lastHealthCheckAt" TIMESTAMP
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayListingId" character varying
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayItemId" character varying
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayOfferId" character varying
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayInventoryItemId" character varying
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayLastSyncedAt" TIMESTAMP
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "lastPriceChangeAt" TIMESTAMP
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "lastTitleChangeAt" TIMESTAMP
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "lastDescriptionChangeAt" TIMESTAMP
    `);

    // Add indexes
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_stores_userId" ON "stores" ("userId")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_stores_status" ON "stores" ("status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_store_users_storeId_userId" ON "store_users" ("storeId", "userId")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_listing_versions_listingId" ON "listing_versions" ("listingId")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_listing_versions_createdAt" ON "listing_versions" ("createdAt")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_performance_metric_snapshots_listingId_snapshotDate" ON "performance_metric_snapshots" ("listingId", "snapshotDate")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_performance_metric_snapshots_storeId_snapshotDate" ON "performance_metric_snapshots" ("storeId", "snapshotDate")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_optimization_actions_listingId" ON "optimization_actions" ("listingId")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_optimization_actions_storeId" ON "optimization_actions" ("storeId")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_optimization_actions_status" ON "optimization_actions" ("status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_jobs_storeId_status" ON "jobs" ("storeId", "status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_jobs_batchId" ON "jobs" ("batchId")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_jobs_type_status" ON "jobs" ("type", "status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_listings_storeId" ON "listings" ("storeId")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_listings_publishStatus" ON "listings" ("publishStatus")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_listings_healthState" ON "listings" ("healthState")`);

    // Add foreign keys
    await queryRunner.query(`
      ALTER TABLE "stores" ADD CONSTRAINT "FK_stores_userId" 
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "store_users" ADD CONSTRAINT "FK_store_users_storeId" 
      FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "store_users" ADD CONSTRAINT "FK_store_users_userId" 
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "listing_versions" ADD CONSTRAINT "FK_listing_versions_listingId" 
      FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "performance_metric_snapshots" ADD CONSTRAINT "FK_performance_metric_snapshots_listingId" 
      FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "performance_metric_snapshots" ADD CONSTRAINT "FK_performance_metric_snapshots_storeId" 
      FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "optimization_actions" ADD CONSTRAINT "FK_optimization_actions_listingId" 
      FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "optimization_actions" ADD CONSTRAINT "FK_optimization_actions_storeId" 
      FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "optimization_actions" ADD CONSTRAINT "FK_optimization_actions_beforeVersionId" 
      FOREIGN KEY ("beforeVersionId") REFERENCES "listing_versions"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "optimization_actions" ADD CONSTRAINT "FK_optimization_actions_proposedVersionId" 
      FOREIGN KEY ("proposedVersionId") REFERENCES "listing_versions"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "listings" ADD CONSTRAINT "FK_listings_storeId" 
      FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    await queryRunner.query(`ALTER TABLE "listings" DROP CONSTRAINT IF EXISTS "FK_listings_storeId"`);
    await queryRunner.query(`ALTER TABLE "optimization_actions" DROP CONSTRAINT IF EXISTS "FK_optimization_actions_proposedVersionId"`);
    await queryRunner.query(`ALTER TABLE "optimization_actions" DROP CONSTRAINT IF EXISTS "FK_optimization_actions_beforeVersionId"`);
    await queryRunner.query(`ALTER TABLE "optimization_actions" DROP CONSTRAINT IF EXISTS "FK_optimization_actions_storeId"`);
    await queryRunner.query(`ALTER TABLE "optimization_actions" DROP CONSTRAINT IF EXISTS "FK_optimization_actions_listingId"`);
    await queryRunner.query(`ALTER TABLE "performance_metric_snapshots" DROP CONSTRAINT IF EXISTS "FK_performance_metric_snapshots_storeId"`);
    await queryRunner.query(`ALTER TABLE "performance_metric_snapshots" DROP CONSTRAINT IF EXISTS "FK_performance_metric_snapshots_listingId"`);
    await queryRunner.query(`ALTER TABLE "listing_versions" DROP CONSTRAINT IF EXISTS "FK_listing_versions_listingId"`);
    await queryRunner.query(`ALTER TABLE "store_users" DROP CONSTRAINT IF EXISTS "FK_store_users_userId"`);
    await queryRunner.query(`ALTER TABLE "store_users" DROP CONSTRAINT IF EXISTS "FK_store_users_storeId"`);
    await queryRunner.query(`ALTER TABLE "stores" DROP CONSTRAINT IF EXISTS "FK_stores_userId"`);

    // Drop columns from listings
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "lastDescriptionChangeAt"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "lastTitleChangeAt"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "lastPriceChangeAt"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayLastSyncedAt"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayInventoryItemId"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayOfferId"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayItemId"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayListingId"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "lastHealthCheckAt"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "healthScore"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "healthState"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "publishStatus"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "currentVersionId"`);
    await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "storeId"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "jobs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "optimization_actions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "performance_metric_snapshots"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "listing_versions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "store_users"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "stores"`);

    // Drop enums
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."job_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."job_type_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."optimization_action_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."optimization_trigger_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."optimization_dimension_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."listing_publish_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."listing_health_state_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."store_user_role_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."automation_level_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."pricing_strategy_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."store_status_enum"`);
  }
}
