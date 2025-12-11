/**
 * Extended listing enums for the optimization system
 */

export enum ListingHealthState {
  HEALTHY = 'healthy',           // Performance is good (health score >= 70)
  WATCH = 'watch',               // Minor concerns (health score 50-69)
  OPTIMIZE = 'optimize',         // Needs optimization (health score 30-49)
  CRITICAL = 'critical',         // Urgent attention (health score < 30)
}

export enum ListingPublishStatus {
  DRAFT = 'draft',
  DRAFT_CATEGORY_SELECTED = 'draft_category_selected',
  DRAFT_READY_FOR_REVIEW = 'draft_ready_for_review',
  DRAFT_AUTO_PUBLISH_PENDING = 'draft_auto_publish_pending',
  PENDING_PUBLISH = 'pending_publish',
  PUBLISHING = 'publishing',
  PUBLISHED = 'published',
  PUBLISH_FAILED = 'publish_failed',
  ENDED = 'ended',
  SOLD = 'sold',
  REVISION_PENDING = 'revision_pending',
  REVISION_PUBLISHING = 'revision_publishing',
}

export enum OptimizationDimension {
  TITLE = 'title',
  DESCRIPTION = 'description',
  PRICE = 'price',
  ITEM_SPECIFICS = 'item_specifics',
  IMAGES = 'images',
  CATEGORY = 'category',
  SHIPPING = 'shipping',
}

export enum OptimizationTrigger {
  LOW_IMPRESSIONS = 'low_impressions',
  LOW_CTR = 'low_ctr',
  HIGH_VIEWS_LOW_SALES = 'high_views_low_sales',
  HIGH_WATCHERS_LOW_SALES = 'high_watchers_low_sales',
  PRICE_UNDERCUT = 'price_undercut',
  EBAY_RECOMMENDATION = 'ebay_recommendation',
  SCHEDULED = 'scheduled',
  MANUAL = 'manual',
}

export enum OptimizationActionStatus {
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  APPLIED = 'applied',
  FAILED = 'failed',
  EXPIRED = 'expired',
}

export enum ExperimentStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum JobType {
  IMAGE_ANALYSIS = 'image_analysis',
  CATEGORY_ROUTING = 'category_routing',
  LISTING_GENERATION = 'listing_generation',
  LISTING_PUBLISH = 'listing_publish',
  LISTING_REVISION = 'listing_revision',
  METRICS_COLLECTION = 'metrics_collection',
  OPTIMIZATION_ANALYSIS = 'optimization_analysis',
  LEARNING_AGGREGATION = 'learning_aggregation',
}

export enum JobStatus {
  PENDING = 'pending',
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  RETRYING = 'retrying',
  CANCELLED = 'cancelled',
}
