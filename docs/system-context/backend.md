# Backend Architecture - eBay Pro

> **Framework**: NestJS 10.3.0  
> **Language**: TypeScript 5.3.3  
> **Database**: PostgreSQL 16 + TypeORM 0.3.19  
> **Last Updated**: December 7, 2025

---

## Overview

The backend is a NestJS application providing RESTful APIs for eBay listing generation. It orchestrates AI-powered product recognition, eBay API integration, queue-based background processing, and data persistence across two specialized verticals (Thrift Clothing and Motor Parts).

---

## Tech Stack Detail

### Core Framework
- **NestJS 10.3.0**: Progressive Node.js framework with dependency injection
- **TypeScript 5.3.3**: Strict mode enabled
- **Reflect-metadata 0.2.1**: Required for decorators/DI
- **RxJS 7.8.1**: Reactive programming for streams

### Database & ORM
- **TypeORM 0.3.19**: ORM with active record pattern
- **PostgreSQL Driver (pg) 8.11.3**: Native PostgreSQL client
- **Migration System**: TypeORM CLI for schema versioning

### Queue & Background Jobs
- **BullMQ 5.1.5**: Redis-based queue system
- **IORedis 5.3.2**: High-performance Redis client
- **Separate Worker Process**: `workers.main.ts` runs independently

### Authentication & Security
- **Passport 0.7.0**: Authentication middleware
- **Passport JWT 4.0.1**: JWT strategy
- **Passport Local 1.0.0**: Username/password strategy
- **bcryptjs 2.4.3**: Password hashing
- **@nestjs/jwt 10.2.0**: JWT token generation/validation

### AI Integration
- **OpenAI SDK 4.24.1**: GPT-4o Vision API client
- **Custom Prompt Engineering**: Vertical-specific system prompts

### External APIs
- **Axios 1.6.5**: HTTP client for eBay API
- **eBay Developer API v2**: REST APIs for metadata, validation, listing

### File Storage
- **AWS SDK S3 Client 3.490.0**: S3-compatible storage
- **S3 Request Presigner 3.490.0**: Pre-signed URL generation
- **Sharp 0.33.1**: Image processing (compression, thumbnails, resizing)
- **Multer 1.4.5-lts.1**: Multipart form data handling

### Validation & Transformation
- **class-validator 0.14.0**: DTO validation with decorators
- **class-transformer 0.5.1**: Plain object ↔ Class instance transformation

### Utilities
- **csv-stringify 6.4.5**: CSV file generation
- **uuid 9.0.1**: UUID generation for entities

### Documentation
- **@nestjs/swagger 7.1.17**: OpenAPI/Swagger spec generation

---

## Module Architecture

### Top-Level Module Graph

```
AppModule (app.module.ts)
├── ConfigModule (global)
├── DatabaseModule
├── BullModule (global queue config)
├── AuthModule
├── UsersModule
├── StorageModule
├── AIProcessingModule
├── EbayIntegrationModule
├── QueueClientModule
├── ImagesModule
├── ListingsModule
├── BatchProcessingModule
├── CSVExportModule
├── StoresModule          # NEW - Multi-tenant store management
├── MonitoringModule      # NEW - Real-time performance tracking
├── OptimizationModule    # NEW - AI-driven optimization
├── PublishingModule      # NEW - eBay listing publishing
├── JobsModule            # NEW - Pipeline job tracking
└── WorkersModule
```
├── EbayIntegrationModule
├── QueueClientModule
├── ImagesModule
├── ListingsModule
├── BatchProcessingModule
├── CSVExportModule
└── WorkersModule
```

---

## Module Breakdown

### 1. AuthModule (`modules/auth/`)

**Purpose**: JWT-based authentication with user registration and login.

**Components**:
- `auth.controller.ts`: `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`
- `auth.service.ts`: User credential validation, token generation
- `strategies/jwt.strategy.ts`: JWT validation for protected routes
- `strategies/local.strategy.ts`: Username/password validation
- `guards/jwt-auth.guard.ts`: Route protection decorator
- `decorators/current-user.decorator.ts`: Extract user from JWT payload

**DTOs**:
- `dto/register.dto.ts`: `{ email, password, firstName, lastName }`
- `dto/login.dto.ts`: `{ email, password }`

**Flow**:
1. User registers → hash password → create user → return JWT
2. User logs in → validate credentials → return JWT + refresh token
3. Protected routes → JWT guard → validate token → extract user

**Status**: [MVP] Functional

---

### 2. UsersModule (`modules/users/`)

**Purpose**: User management and profile operations.

**Components**:
- `user.entity.ts`: User entity with email, password, profile data
- `users.controller.ts`: `/api/users/:id`, `/api/users/profile`
- `users.service.ts`: CRUD operations for users

**Entity Fields**:
- `id` (UUID), `email`, `password` (hashed), `firstName`, `lastName`
- `role` (admin/user), `isActive`, `createdAt`, `updatedAt`
- Relations: `listings` (OneToMany), `images` (OneToMany), `batches` (OneToMany)

**Status**: [MVP] Functional

---

### 3. DatabaseModule (`modules/database/`)

**Purpose**: TypeORM configuration and connection management.

**Components**:
- `database.module.ts`: TypeORM module with config injection
- `config/typeorm.config.ts`: Database connection config from environment

**Configuration**:
```typescript
{
  type: 'postgres',
  host: DATABASE_HOST,
  port: DATABASE_PORT,
  username: DATABASE_USER,
  password: DATABASE_PASSWORD,
  database: DATABASE_NAME,
  entities: ['dist/**/*.entity.js'],
  migrations: ['dist/migrations/*.js'],
  synchronize: false, // Use migrations in production
}
```

**Migrations**:
- `migrations/1765049445305-InitialSchema.ts`: Base schema
- `migrations/1764938314864-AddVerticalTypeSupport.ts`: Vertical enum
- `migrations/1764941725784-AddEbayMotorsSupport.ts`: Motor parts fields
- `migrations/1764943211056-AddMissingEbayFields.ts`: Additional eBay fields
- `migrations/1733515000000-AddBatchListingsV2Fields.ts`: JSONB columns for v2

**Status**: [MVP] Functional, migrations executed

---

### 4. StorageModule (`modules/storage/`)

**Purpose**: S3-compatible storage for images and files.

**Components**:
- `storage.service.ts`: Upload, download, delete, pre-signed URLs
- S3 client configuration via AWS SDK

**Methods**:
- `uploadFile(buffer, key, contentType)`: Upload file to S3
- `getPresignedUrl(key, expiresIn)`: Generate download URL
- `deleteFile(key)`: Delete file from S3
- `listFiles(prefix)`: List files by prefix

**Configuration**:
- `S3_ENDPOINT`: S3 endpoint URL (MinIO or AWS)
- `S3_BUCKET_NAME`: Bucket name
- `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`: Credentials
- `S3_REGION`: AWS region
- `S3_USE_SSL`: Enable HTTPS

**Status**: [MVP] Functional

---

### 5. ImagesModule (`modules/images/`)

**Purpose**: Image upload, processing, and management.

**Components**:
- `image.entity.ts`: Image metadata entity
- `images.controller.ts`: `/api/images/upload`, `/api/images/:id`
- `images.service.ts`: Image processing and S3 upload

**Entity Fields**:
- `id`, `userId`, `originalName`, `fileName`, `s3Key`, `s3Url`
- `mimeType`, `size`, `width`, `height`
- `thumbnailUrl`, `createdAt`, `updatedAt`
- Relations: `user` (ManyToOne), `listings` (OneToMany)

**Flow**:
1. Upload image via multipart form
2. Validate file type and size
3. Compress with Sharp (JPEG quality 85%)
4. Generate thumbnail (300x300)
5. Upload to S3
6. Save metadata to database
7. Return image URL

**Status**: [MVP] Functional

---

### 6. BatchProcessingModule (`modules/batch-processing/`)

**Purpose**: Group images into batches for AI processing.

**Components**:
- `batch.entity.ts`: Batch entity
- `batch-processing.controller.ts`: `/api/batches`, `/api/batches/:id`
- `batch-processing.service.ts`: Batch CRUD and status management

**Entity Fields**:
- `id`, `userId`, `name`, `verticalType` (THRIFT_CLOTHES | MOTOR_PARTS)
- `status` (PENDING | PROCESSING | COMPLETED | FAILED)
- `totalImages`, `processedImages`, `failedImages`
- `createdAt`, `updatedAt`, `completedAt`
- Relations: `user` (ManyToOne), `images` (OneToMany)

**Batch Statuses**:
- `PENDING`: Created, not yet queued
- `PROCESSING`: AI extraction in progress
- `COMPLETED`: All images processed successfully
- `FAILED`: Processing failed with errors

**Status**: [MVP] Functional

---

### 7. AIProcessingModule (`modules/ai-processing/`) [CORE]

**Purpose**: OpenAI GPT-4o Vision integration for product extraction.

**Components**:

#### Services
- `openai.service.ts`: Core OpenAI SDK wrapper, API key config
- `openai-listing-extractor.service.ts`: Vision API integration, image encoding
- `thrift-clothing.service.ts`: Thrift clothing vertical processor
- `motor-parts.service.ts`: Motor parts vertical processor
- `batch-listings-v2.service.ts`: Unified v2 batch processor
- `ai-processing.service.ts`: Legacy single-item processor (deprecated)

#### Controllers
- `batch-listings-v2.controller.ts`: `/api/ai/batch-listings/v2/analyze`
- `motors-extraction.controller.ts`: `/api/ai/motors/extract` (specialized motor endpoint)

#### Entities
- `ai-processing-log.entity.ts`: Logs every AI API call with request/response/errors

#### Prompts (`prompts/`)
- `thrift-clothing-prompt.ts`: 30+ field extraction prompt for clothing
- `motor-parts-prompt.ts`: 25+ field extraction prompt with fitment
- System prompts with strict instructions:
  - Never fabricate data
  - Return `null` or `"unknown"` when uncertain
  - Extract from visible text, labels, packaging only
  - Provide confidence scores

#### Types (`types/`)
- `batch-listing-shared.types.ts`: Shared types (Condition, ItemSpecific, BatchType)
- `thrift-clothing-batch.types.ts`: Clothing-specific types
- `motor-part-batch.types.ts`: Motor parts types

#### DTOs (`dto/`)
- `batch-listings-v2.dto.ts`: Request/response DTOs for v2 API

**V2 Batch Processing Flow**:
1. Frontend sends array of base64-encoded images + batch type
2. Controller validates DTO
3. Service routes to `thrift-clothing.service` or `motor-parts.service`
4. Service calls OpenAI Vision API with vertical-specific prompt
5. OpenAI returns structured JSON with extracted fields
6. Service validates response against schema
7. Response returned to frontend for user review
8. (Future) Save to database after user edits

**AI Processing Log**:
- Tracks every OpenAI API call
- Fields: `requestPrompt`, `responseData`, `tokensUsed`, `executionTime`, `error`
- Useful for debugging, cost tracking, and prompt optimization

**Status**: [MVP] V2 fully functional, legacy deprecated

---

### 8. ListingsModule (`modules/listings/`) [CORE]

**Purpose**: Manage product listings with vertical-specific fields.

**Components**:

#### Main Entity
- `listing.entity.ts`: Core listing entity (80+ fields)

**Entity Fields** (key highlights):
- **Core**: `id`, `verticalType`, `title`, `subtitle`, `description`, `price`, `quantity`, `sku`
- **Condition**: `condition` (enum), `conditionDescription`
- **eBay**: `ebayCategoryId`, `ebayValidationStatus`, `validationErrors`, `listingFormat`
- **Motors-specific**: `brand`, `manufacturerPartNumber`, `oeOemPartNumbers`, `interchangePartNumbers`, `partType`, `placementOnVehicle`, `warranty`, `performancePart`, `universalFitment`, `material`, `finish`
- **Compliance**: `hazmat`, `epaWarnings`, `prop65Warnings`, `coreCharge`
- **Shipping**: `shippingCost`, `freeShipping`, `shippingService`, `handlingTime`
- **Returns**: `returnsAccepted`, `returnPeriod`, `returnShippingPaidBy`, `restockingFee`
- **AI Batch V2 (JSONB)**: `extraItemSpecifics`, `compatibleVehicles`, `clothingMeasurements`, `batchMetadata`
- **Status**: `status` (DRAFT | PENDING_REVIEW | APPROVED | REJECTED | EXPORTED | PUBLISHED)
- **Relations**: `user`, `image`, `variations`, `specifics`, `fitment`, `media`, `measurements`

#### Related Entities
- `listing-variation.entity.ts`: Size/color variants for listings
- `listing-specific.entity.ts`: eBay item specifics (key/value pairs)
- `listing-fitment.entity.ts`: Vehicle compatibility for motor parts
- `listing-measurements.entity.ts`: Clothing measurements (chest, waist, etc.)
- `listing-media.entity.ts`: Additional images/videos for listings

#### Controller & Service
- `listings.controller.ts`: RESTful CRUD for listings
- `listings.service.ts`: Business logic, validation, eBay integration

**Endpoints**:
- `GET /api/listings`: List all listings (filters: status, vertical, category)
- `GET /api/listings/:id`: Get single listing with relations
- `POST /api/listings`: Create new listing
- `PATCH /api/listings/:id`: Update listing
- `DELETE /api/listings/:id`: Delete listing

**Status**: [MVP] Core CRUD functional, v2 JSONB fields added

---

### 9. EbayIntegrationModule (`modules/ebay-integration/`) [CORE]

**Purpose**: eBay Developer API integration for metadata, validation, and publishing.

**Components**:
- `ebay-api.service.ts`: Core HTTP client for eBay APIs
- `ebay-integration.service.ts`: Business logic for eBay operations
- `ebay-metadata.service.ts`: Category/aspect metadata caching
- `ebay-clothing-requirements.ts`: Clothing vertical-specific rules

**eBay APIs Used**:
- **Taxonomy API**: Fetch category trees, aspects, item specifics
- **Sell API**: Create/update listings, validate listings
- **Motors API**: Compatibility and fitment APIs
- **Finding API**: Price comparables and market research (future)

**Methods**:
- `getCategoryAspects(categoryId)`: Fetch required/recommended item specifics
- `validateListing(listing)`: Validate against eBay requirements
- `getCompatibilityProperties(categoryId)`: Get fitment properties for motors
- `getClothingRequirements(categoryId)`: Get clothing-specific aspects

**Caching Strategy**:
- Category metadata cached in memory (TTL: 24 hours)
- Reduces eBay API calls and improves performance

**Status**: [WIP] Metadata fetching functional, validation in progress

---

### 10. CSVExportModule (`modules/csv-export/`)

**Purpose**: Generate eBay File Exchange-compatible CSV files.

**Components**:
- `csv-export.controller.ts`: `/api/exports/csv`
- `csv-export.service.ts`: CSV generation logic with vertical-specific columns

**CSV Columns** (varies by vertical):
- **Common**: Title, Description, Category, Condition, Price, Quantity, SKU, Images
- **Motors**: MPN, Brand, Part Type, Fitment (Year/Make/Model), Warranty
- **Clothing**: Brand, Size, Color, Material, Measurements

**Flow**:
1. User selects listings to export
2. Service generates CSV with proper escaping and formatting
3. CSV file stored temporarily or returned as download
4. User uploads CSV to eBay File Exchange

**Status**: [PLANNED] Basic structure, needs full vertical support

---

### 11. StoresModule (`modules/stores/`) [NEW]

**Purpose**: Multi-tenant store management with eBay OAuth integration.

**Components**:
- `store.entity.ts`: Store entity with eBay OAuth tokens
- `store-user.entity.ts`: User-to-store assignments with roles
- `stores.controller.ts`: CRUD + OAuth endpoints
- `stores.service.ts`: Store management and token handling
- `dto/create-store.dto.ts`, `dto/update-store.dto.ts`: Validation DTOs

**Entity Fields (Store)**:
- `id` (UUID), `name`, `description`, `ebayAccountId`
- `ebayAccessToken`, `ebayRefreshToken`, `ebayTokenExpiresAt`
- `settings` (JSONB): `{ autoPublish, monitoringInterval, optimizationMode }`
- `isActive`, `createdAt`, `updatedAt`
- Relations: `listings` (OneToMany), `users` (OneToMany StoreUser)

**Entity Fields (StoreUser)**:
- `storeId`, `userId`, `role` (owner/admin/editor/viewer)
- `permissions` (JSONB), `invitedBy`, `invitedAt`

**API Endpoints**:
- `GET /api/stores`: List user's stores
- `POST /api/stores`: Create new store
- `GET /api/stores/:id`: Get store details
- `PATCH /api/stores/:id`: Update store
- `DELETE /api/stores/:id`: Delete store
- `POST /api/stores/:id/ebay/connect`: Start eBay OAuth flow
- `GET /api/stores/:id/ebay/callback`: Handle OAuth callback
- `POST /api/stores/:id/ebay/refresh`: Refresh eBay tokens
- `POST /api/stores/:id/ebay/disconnect`: Disconnect eBay account

**Status**: [NEW] Complete implementation

---

### 12. MonitoringModule (`modules/monitoring/`) [NEW]

**Purpose**: Real-time performance tracking and health scoring.

**Components**:
- `monitoring.service.ts`: Metrics collection and aggregation
- `monitoring.controller.ts`: Performance data endpoints
- `health-scoring.service.ts`: Health score calculation algorithm

**Performance Metric Snapshot Entity**:
- `id`, `listingId`, `collectedAt`, `source`
- Metrics: `impressions`, `pageViews`, `watchers`, `quantitySold`, `totalRevenue`
- Calculated: `ctr`, `conversionRate`, `averagePrice`
- Relations: `listing` (ManyToOne)

**Health Scoring Algorithm**:
```typescript
weights = {
  impressions: 0.20,    // 20% weight
  ctr: 0.25,            // 25% weight
  conversionRate: 0.25, // 25% weight
  revenue: 0.15,        // 15% weight
  trend: 0.15           // 15% weight
}
// Score: 0-100, maps to states: excellent/good/fair/poor/critical
```

**API Endpoints**:
- `GET /api/monitoring/stores/:storeId/summary`: Store metrics summary
- `GET /api/monitoring/listings/:listingId/health`: Listing health data
- `GET /api/monitoring/listings/:listingId/history`: Performance history
- `GET /api/monitoring/stores/:storeId/distribution`: Health distribution

**Status**: [NEW] Complete implementation

---

### 13. OptimizationModule (`modules/optimization/`) [NEW]

**Purpose**: AI-driven listing optimization with A/B testing.

**Components**:
- `optimization.service.ts`: Optimization action management
- `optimization.controller.ts`: Optimization endpoints
- `optimization-analyzer.service.ts`: GPT-4 powered analysis
- `ab-testing.service.ts`: Experiment management and evaluation

**Optimization Action Entity**:
- `id`, `listingId`, `storeId`, `status`
- `trigger`: `low_impressions`, `low_ctr`, `high_views_low_sales`, etc.
- `dimensions`: `['title', 'price', 'description', ...]`
- `originalData`, `proposedData` (JSONB)
- `aiReasoning`, `confidenceScore`, `predictedImpact`
- `isAbTest`, `experimentEnded`, `experimentMetrics`
- `approvedBy`, `approvedAt`, `appliedAt`

**A/B Testing Flow**:
1. AI analyzes listing and proposes changes
2. User approves action (direct or as A/B test)
3. If A/B test: create version variant, split traffic
4. Monitor both versions for configured duration
5. Evaluate statistical significance
6. Apply winner or revert

**API Endpoints**:
- `GET /api/optimization/stores/:storeId/summary`: Optimization summary
- `GET /api/optimization/stores/:storeId/actions/pending`: Pending approvals
- `POST /api/optimization/listings/:listingId/analyze`: Trigger analysis
- `POST /api/optimization/actions/:id/approve`: Approve optimization
- `POST /api/optimization/actions/:id/reject`: Reject optimization
- `POST /api/optimization/actions/:id/apply`: Apply approved action
- `GET /api/optimization/stores/:storeId/experiments/active`: Active A/B tests
- `GET /api/optimization/stores/:storeId/experiments/completed`: Results
- `POST /api/optimization/experiments/:id/end`: End experiment early

**Status**: [NEW] Complete implementation

---

### 14. PublishingModule (`modules/publishing/`) [NEW]

**Purpose**: eBay listing publishing and lifecycle management.

**Components**:
- `publishing.service.ts`: Publishing orchestration
- `publishing.controller.ts`: Publishing endpoints
- `ebay-api-client.service.ts`: eBay API integration

**eBay API Client Methods**:
- `createListing(store, listing)`: Create new eBay listing
- `updateListing(store, ebayItemId, changes)`: Update existing listing
- `endListing(store, ebayItemId)`: End/remove listing
- `getListingStatus(store, ebayItemId)`: Get current status
- `refreshTokenIfNeeded(store)`: Auto token refresh

**Publishing States**:
- `draft` → `pending_publish` → `active` → `ended`
- Supports: create, update, end, relist operations

**API Endpoints**:
- `POST /api/publishing/listings/:id/publish`: Publish to eBay
- `POST /api/publishing/listings/:id/update`: Update on eBay
- `POST /api/publishing/listings/:id/end`: End listing
- `POST /api/publishing/listings/:id/relist`: Relist ended item
- `GET /api/publishing/listings/:id/status`: Get eBay status

**Status**: [NEW] Complete implementation

---

### 15. JobsModule (`modules/jobs/`) [NEW]

**Purpose**: Pipeline job tracking and status management.

**Components**:
- `job.entity.ts`: Job tracking entity
- `jobs.service.ts`: Job lifecycle management
- `jobs.controller.ts`: Job status endpoints

**Job Entity Fields**:
- `id`, `type`, `status` (pending/running/completed/failed)
- `storeId`, `listingId`, `batchId` (optional references)
- `input`, `output`, `error` (JSONB)
- `startedAt`, `completedAt`, `progress`
- `parentJobId`, `childJobIds` (job hierarchy)

**Job Types**:
- `image_analysis`, `category_routing`, `listing_generation`
- `listing_publish`, `listing_revision`
- `monitoring_sweep`, `optimization_analysis`, `learning_update`

**API Endpoints**:
- `GET /api/jobs`: List jobs (with filters)
- `GET /api/jobs/:id`: Get job details
- `POST /api/jobs/:id/cancel`: Cancel running job
- `POST /api/jobs/:id/retry`: Retry failed job
- `GET /api/jobs/stores/:storeId/summary`: Store job summary

**Status**: [NEW] Complete implementation

---

### 16. QueueClientModule & WorkersModule (`modules/queue/`)

**Purpose**: Background job processing with BullMQ.

**Components**:

#### Queue Client (used by API)
- `queue-client.module.ts`: BullMQ queue registration
- `queue.service.ts`: Job enqueueing methods

#### Workers (separate process)
- `workers.module.ts`: Worker process module
- `workers/image-processor.worker.ts`: Image compression/thumbnail jobs
- `workers/listing-generator.worker.ts`: AI extraction jobs
- `workers/monitoring.worker.ts`: Health monitoring jobs [NEW]
- `workers/optimization.worker.ts`: AI optimization analysis [NEW]
- `workers/listing-publish.worker.ts`: eBay publishing jobs [NEW]
- `workers/listing-revision.worker.ts`: Listing updates [NEW]
- `workers/learning.worker.ts`: ML data collection [NEW]

**Queue Definitions** (QUEUE_NAMES):
```typescript
// Original queues
IMAGE_PROCESSING: 'image-processing',
LISTING_GENERATION: 'listing-generation',

// New pipeline queues [NEW]
IMAGE_ANALYSIS: 'image-analysis',
CATEGORY_ROUTING: 'category-routing',
LISTING_PUBLISH: 'listing-publish',
LISTING_REVISION: 'listing-revision',
MONITORING: 'monitoring',
OPTIMIZATION_ANALYSIS: 'optimization-analysis',
LEARNING: 'learning',

// Dead Letter Queues [NEW]
IMAGE_ANALYSIS_DLQ: 'image-analysis-dlq',
CATEGORY_ROUTING_DLQ: 'category-routing-dlq',
LISTING_GENERATION_DLQ: 'listing-generation-dlq',
LISTING_PUBLISH_DLQ: 'listing-publish-dlq',
OPTIMIZATION_DLQ: 'optimization-dlq',
```

**Default Job Options**:
```typescript
{
  attempts: 3,
  backoff: { type: 'exponential', delay: 5000 },
  removeOnComplete: { age: 24 * 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600 },
}
```

**Worker Process**:
- Runs via `npm run start:workers` (separate from main API)
- Connects to same Redis instance
- Processes jobs concurrently with configurable concurrency

**Retry Logic**:
- Max retries: 3 (configurable via `AI_MAX_RETRIES`)
- Backoff: Exponential with 5s initial delay (`AI_RETRY_DELAY`)

**Status**: [MVP] Basic structure, workers run in main app for now

---

## Database Schema Summary

### Core Entities
| Entity | Purpose | Key Relations |
|--------|---------|---------------|
| `User` | User accounts | → Listings, Images, Batches |
| `Image` | Uploaded images | → User, Listings |
| `Batch` | Image processing batches | → User, Images |
| `Listing` | Product listings | → User, Image, Store, Versions, Variations, Specifics, Fitment |
| `ListingVariation` | Size/color variants | → Listing |
| `ListingSpecific` | eBay item specifics | → Listing |
| `ListingFitment` | Vehicle compatibility | → Listing |
| `ListingMeasurements` | Clothing measurements | → Listing |
| `ListingMedia` | Additional images/videos | → Listing |
| `AIProcessingLog` | AI API call logs | Standalone |

### New Entities [NEW]
| Entity | Purpose | Key Relations |
|--------|---------|---------------|
| `Store` | Multi-tenant stores | → Users (via StoreUser), Listings |
| `StoreUser` | Store membership | → Store, User |
| `ListingVersion` | Immutable snapshots | → Listing, OptimizationAction |
| `PerformanceMetricSnapshot` | Performance data | → Listing |
| `OptimizationAction` | AI recommendations | → Listing, Store |
| `Job` | Pipeline job tracking | → Store, Listing, Batch |

### Enums (PostgreSQL Enum Types)
- `VerticalType`: `THRIFT_CLOTHES`, `MOTOR_PARTS`
- `EbayValidationStatus`: `PENDING`, `VALID`, `INVALID`, `ERROR`
- `ListingStatus`: `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `REJECTED`, `EXPORTED`, `PUBLISHED`
- `ListingCondition`: `NEW`, `LIKE_NEW`, `USED_EXCELLENT`, `USED_GOOD`, `USED_ACCEPTABLE`, `FOR_PARTS`
- `ListingFormat`: `FIXED_PRICE`, `AUCTION`, `CLASSIFIED_AD`
- `PlacementOnVehicle`: `FRONT`, `REAR`, `LEFT`, `RIGHT`, `FRONT_LEFT`, `FRONT_RIGHT`, etc.
- `HealthState` [NEW]: `excellent`, `good`, `fair`, `poor`, `critical`
- `OptimizationActionStatus` [NEW]: `pending_approval`, `approved`, `rejected`, `applied`, `failed`, `expired`
- `JobStatus` [NEW]: `pending`, `running`, `completed`, `failed`, `cancelled`


---

## API Endpoint Summary

### Authentication
- `POST /api/auth/register`: Register new user
- `POST /api/auth/login`: Login (returns JWT)
- `POST /api/auth/refresh`: Refresh JWT token

### Users
- `GET /api/users/profile`: Get current user profile
- `PATCH /api/users/profile`: Update profile

### Stores [NEW]
- `GET /api/stores`: List user's stores
- `POST /api/stores`: Create new store
- `GET /api/stores/:id`: Get store details
- `PATCH /api/stores/:id`: Update store
- `DELETE /api/stores/:id`: Delete store
- `POST /api/stores/:id/ebay/connect`: Start eBay OAuth
- `GET /api/stores/:id/ebay/callback`: Handle OAuth callback
- `POST /api/stores/:id/ebay/refresh`: Refresh tokens
- `POST /api/stores/:id/ebay/disconnect`: Disconnect eBay

### Images
- `POST /api/images/upload`: Upload image(s)
- `GET /api/images/:id`: Get image metadata
- `DELETE /api/images/:id`: Delete image

### Batches
- `POST /api/batches`: Create batch
- `GET /api/batches`: List all batches
- `GET /api/batches/:id`: Get batch with images
- `PATCH /api/batches/:id`: Update batch
- `DELETE /api/batches/:id`: Delete batch

### Listings
- `POST /api/listings`: Create listing
- `GET /api/listings`: List all listings (filterable)
- `GET /api/listings/:id`: Get single listing
- `PATCH /api/listings/:id`: Update listing
- `DELETE /api/listings/:id`: Delete listing

### Monitoring [NEW]
- `GET /api/monitoring/stores/:storeId/summary`: Store metrics
- `GET /api/monitoring/listings/:listingId/health`: Listing health
- `GET /api/monitoring/listings/:listingId/history`: Performance history
- `GET /api/monitoring/stores/:storeId/distribution`: Health distribution

### Optimization [NEW]
- `GET /api/optimization/stores/:storeId/summary`: Optimization summary
- `GET /api/optimization/stores/:storeId/actions/pending`: Pending approvals
- `POST /api/optimization/listings/:listingId/analyze`: Trigger analysis
- `POST /api/optimization/actions/:id/approve`: Approve action
- `POST /api/optimization/actions/:id/reject`: Reject action
- `POST /api/optimization/actions/:id/apply`: Apply approved action
- `GET /api/optimization/stores/:storeId/experiments/active`: Active A/B tests
- `GET /api/optimization/stores/:storeId/experiments/completed`: Results
- `POST /api/optimization/experiments/:id/end`: End experiment

### Publishing [NEW]
- `POST /api/publishing/listings/:id/publish`: Publish to eBay
- `POST /api/publishing/listings/:id/update`: Update on eBay
- `POST /api/publishing/listings/:id/end`: End listing
- `POST /api/publishing/listings/:id/relist`: Relist ended item
- `GET /api/publishing/listings/:id/status`: Get eBay status

### Jobs [NEW]
- `GET /api/jobs`: List jobs (with filters)
- `GET /api/jobs/:id`: Get job details
- `POST /api/jobs/:id/cancel`: Cancel running job
- `POST /api/jobs/:id/retry`: Retry failed job
- `GET /api/jobs/stores/:storeId/summary`: Store job summary

### AI Processing (V2)
- `POST /api/ai/batch-listings/v2/analyze`: Analyze images and extract data
  - Body: `{ batchType: 'MOTOR_PARTS' | 'THRIFT_CLOTHING', images: [base64...] }`
  - Returns: Array of extracted items with 25-30+ fields

### AI Processing (Legacy - Deprecated)
- `POST /api/ai/motors/extract`: Extract motor parts data
- `POST /api/ai/process`: Process single image (deprecated)

### CSV Export
- `POST /api/exports/csv`: Generate CSV for selected listings
- `GET /api/exports/history`: List previous exports

---

## Configuration & Environment

### Required Environment Variables

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=your-password
DATABASE_NAME=ebay_pro

# Backend
BACKEND_PORT=3001
BACKEND_URL=http://localhost:3001
NODE_ENV=development|production

# OpenAI
OPENAI_API_KEY=sk-...

# eBay API
EBAY_APP_ID=your-app-id
EBAY_CERT_ID=your-cert-id
EBAY_DEV_ID=your-dev-id
EBAY_ENVIRONMENT=SANDBOX|PRODUCTION
EBAY_MARKETPLACE=EBAY_US

# Redis (BullMQ)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# S3 Storage
S3_ENDPOINT=https://s3.amazonaws.com
S3_ACCESS_KEY_ID=your-key
S3_SECRET_ACCESS_KEY=your-secret
S3_BUCKET_NAME=ebay-images
S3_REGION=us-east-1
S3_USE_SSL=true

# JWT
JWT_SECRET=your-jwt-secret
JWT_EXPIRATION=7d

# File Upload
MAX_FILE_SIZE=10485760  # 10MB
MAX_FILES_PER_BATCH=100

# AI Processing
AI_MAX_RETRIES=3
AI_RETRY_DELAY=5000  # milliseconds
```

---

## Entry Points

### Main API Server
**File**: `apps/backend/src/main.ts`

**Responsibilities**:
- Bootstrap NestJS application
- Configure CORS
- Enable global validation pipe
- Setup Swagger documentation
- Listen on `BACKEND_PORT` (default: 3001)

### Workers Process
**File**: `apps/backend/src/workers.main.ts`

**Responsibilities**:
- Bootstrap worker-only module
- Connect to BullMQ queues
- Process background jobs
- No HTTP server

**Run**: `npm run start:workers`

---

## Critical Backend Rules

### DO
✅ Use dependency injection for all services  
✅ Validate all DTOs with class-validator decorators  
✅ Use TypeORM migrations for schema changes (never `synchronize: true` in prod)  
✅ Log errors with context (user ID, request ID, etc.)  
✅ Use transactions for multi-step database operations  
✅ Handle OpenAI rate limits with retry logic  
✅ Cache eBay metadata to reduce API calls  
✅ Use queues for long-running operations (AI, eBay validation)  
✅ Return proper HTTP status codes (200, 201, 400, 401, 404, 500)  
✅ Sanitize user input before database queries  

### DON'T
❌ Never expose raw database errors to clients  
❌ Never log sensitive data (passwords, API keys, tokens)  
❌ Avoid synchronous operations in request handlers  
❌ Don't fabricate data - AI must return `null` when uncertain  
❌ Never bypass validation pipes  
❌ Avoid N+1 queries - use eager loading or joins  
❌ Don't hardcode configuration - use environment variables  
❌ Never store passwords in plain text  

---

## Testing Strategy [PLANNED]

### Unit Tests
- Service layer tests with mocked dependencies
- Controller tests with mocked services
- Utility function tests

### Integration Tests
- API endpoint tests with test database
- eBay API integration tests (sandbox)
- OpenAI API tests with mocked responses

### E2E Tests
- Complete user flows (register → upload → AI → export)
- Queue processing tests
- Database migration tests

**Current Status**: Test infrastructure setup, limited test coverage

---

## Performance Optimizations

### Current
- Database indexes on foreign keys and frequently queried fields
- BullMQ for async processing (prevents API timeouts)
- Sharp for efficient image processing
- Connection pooling for PostgreSQL
- In-memory caching for eBay metadata

### Planned
- Redis caching for frequently accessed data (categories, users)
- Database query optimization with EXPLAIN ANALYZE
- Horizontal scaling with multiple worker processes
- CDN for image delivery
- API rate limiting and throttling

---

## Security Measures

### Implemented
- JWT authentication with HTTP-only cookies
- Password hashing with bcryptjs (salt rounds: 10)
- CORS configuration (whitelist allowed origins)
- Input validation with class-validator
- SQL injection protection via TypeORM parameterized queries
- File upload validation (type, size limits)

### Planned [ROADMAP]
- Rate limiting per user/IP
- CSRF protection
- Helmet.js for security headers
- API key rotation
- Audit logs for sensitive operations
- OWASP security best practices audit

---

## Known Issues & Technical Debt

1. **Workers in main process**: Workers should run separately but currently bundled in app
2. **No request logging**: Missing structured logging (Winston, Pino)
3. **Limited error handling**: Generic error messages, need more specific error types
4. **No API versioning**: Should implement `/api/v1/` prefix
5. **eBay API rate limit handling**: Need better rate limit detection and backoff
6. **OpenAI cost tracking**: Need better token usage monitoring
7. **Database connection leaks**: Need better connection pool management
8. **No health check endpoints**: Missing `/health`, `/readiness` endpoints

---

## Quick Reference: Key Backend Files

| Purpose | File Path |
|---------|-----------|
| Main Entry | `apps/backend/src/main.ts` |
| Workers Entry | `apps/backend/src/workers.main.ts` |
| App Module | `apps/backend/src/app.module.ts` |
| TypeORM Config | `apps/backend/src/config/typeorm.config.ts` |
| Listing Entity | `apps/backend/src/modules/listings/listing.entity.ts` |
| AI V2 Service | `apps/backend/src/modules/ai-processing/batch-listings-v2.service.ts` |
| Clothing Prompt | `apps/backend/src/modules/ai-processing/prompts/thrift-clothing-prompt.ts` |
| Motor Prompt | `apps/backend/src/modules/ai-processing/prompts/motor-parts-prompt.ts` |
| eBay API Service | `apps/backend/src/modules/ebay-integration/ebay-api.service.ts` |

---

**For Frontend Integration**: See [frontend.md](./frontend.md)  
**For Infrastructure**: See [infrastructure.md](./infrastructure.md)  
**For Domain Details**: See domain-specific docs
