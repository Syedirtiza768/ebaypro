# eBay Pro - System Context Documentation

> **Last Updated**: December 7, 2025  
> **Status**: Active Development  
> **Version**: 1.0.0

---

## System Summary

**eBay Pro** (formerly "AutoList AI") is an AI-powered eBay listing generator that automates the creation of SEO-optimized, eBay-compliant product listings from product images. The system supports two specialized verticals:

1. **Thrift Clothes** - Used/vintage clothing with measurements, condition assessment, and style categorization
2. **Motor Parts** - eBay Motors parts with fitment data, compatibility tables, and OEM/interchange part numbers

Users upload product images in batches, the system uses OpenAI GPT-4o Vision to extract product data, generates multiple listing variations per item, and exports eBay File Exchange-compatible CSV files for bulk uploads to eBay.

---

## Tech Stack Summary

### Frontend
- **Framework**: Next.js 15.1.3 (App Router, React 19, React Server Components)
- **Language**: TypeScript 5.3.3
- **Styling**: Tailwind CSS 3.4.1 + PostCSS
- **UI Components**: Lucide React (icons), custom component library
- **Forms**: React Hook Form 7.49.3 + Zod validation
- **File Upload**: React Dropzone 14.2.3
- **API Client**: Axios 1.6.5
- **Authentication**: NextAuth 4.24.5 (JWT-based)
- **State Management**: React hooks + SWR patterns (implicit via API calls)

### Backend
- **Framework**: NestJS 10.3.0 (TypeScript, Dependency Injection)
- **Language**: TypeScript 5.3.3
- **Database**: PostgreSQL 16+ with TypeORM 0.3.19
- **Queue System**: BullMQ 5.1.5 + Redis (IORedis 5.3.2)
- **Authentication**: Passport JWT + Local strategies, bcryptjs hashing
- **AI Integration**: OpenAI SDK 4.24.1 (GPT-4o Vision)
- **eBay API**: Custom integration via Axios (eBay Developer API v2)
- **Storage**: S3-compatible (AWS S3 SDK 3.490.0, supports MinIO)
- **Image Processing**: Sharp 0.33.1
- **CSV Generation**: csv-stringify 6.4.5
- **Validation**: class-validator 0.14.0 + class-transformer 0.5.1
- **API Documentation**: Swagger 7.1.17

### Infrastructure
- **Containerization**: Docker + Docker Compose
- **Database**: PostgreSQL 16 (Alpine Linux container)
- **Cache/Queue**: Redis 7 (Alpine Linux container)
- **Local Storage**: MinIO (S3-compatible, dev environment)
- **Production Storage**: AWS S3 (us-east-1)
- **Node Version**: 20.0.0+ required
- **Environments**: Development (local), Sandbox (eBay Sandbox API), Production

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER BROWSER                             │
│                    (Next.js 15 Frontend)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │ Upload   │  │ Batches  │  │ Listings │  │ Exports  │        │
│  │ Images   │  │ Manager  │  │ Editor   │  │ CSV      │        │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
└─────────────────────────┬───────────────────────────────────────┘
                          │ HTTP/REST (JWT Auth)
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NESTJS BACKEND API                            │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Auth │ Users │ Images │ Batches │ Listings │ AI │ CSV    │ │
│  └────────────────────────────────────────────────────────────┘ │
│                          │                                        │
│         ┌────────────────┼────────────────┐                      │
│         ▼                ▼                ▼                      │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐                  │
│  │PostgreSQL│    │  Redis   │    │ OpenAI   │                  │
│  │(TypeORM) │    │ (BullMQ) │    │ GPT-4o   │                  │
│  └──────────┘    └──────────┘    └──────────┘                  │
│         │                ▲                                        │
│         └────────────────┘                                        │
│              Background Workers                                   │
└─────────────────────────┬───────────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
    ┌──────────┐  ┌──────────┐  ┌──────────┐
    │    S3    │  │   eBay   │  │  eBay    │
    │ Storage  │  │   API    │  │ File Exch│
    └──────────┘  └──────────┘  └──────────┘
```

**Flow Summary**:
1. User uploads images via frontend → stored in S3
2. Backend enqueues batch processing jobs → Redis/BullMQ
3. Workers process images → OpenAI Vision API extracts product data
4. AI generates 5+ listing variations per product → stored in PostgreSQL
5. User reviews/edits listings via frontend editor
6. User exports approved listings → CSV file generated
7. CSV imported to eBay via File Exchange or Trading API

---

## Domain Map

### 1. **Authentication & Authorization**
- JWT-based authentication with refresh tokens
- User registration, login, session management
- Role-based access control (future: Admin, User, Viewer roles)
- **Backend**: `apps/backend/src/modules/auth/`
- **Frontend**: `apps/frontend/src/app/login/`, `apps/frontend/src/app/register/`

### 2. **User Management**
- User profile CRUD operations
- Account settings and preferences
- **Backend**: `apps/backend/src/modules/users/`
- **Frontend**: User profile pages (integrated into dashboard)

### 3. **Image Upload & Storage**
- Batch image upload with drag-and-drop
- S3-compatible storage with pre-signed URLs
- Image compression and format optimization via Sharp
- Thumbnail generation
- **Backend**: `apps/backend/src/modules/images/`, `apps/backend/src/modules/storage/`
- **Frontend**: `apps/frontend/src/app/upload/`

### 4. **Batch Processing**
- Group images into processing batches
- Track batch status (Pending, Processing, Completed, Failed)
- Assign vertical type (THRIFT_CLOTHES or MOTOR_PARTS) per batch
- Batch metadata and progress tracking
- **Backend**: `apps/backend/src/modules/batch-processing/`
- **Frontend**: `apps/frontend/src/app/batches/`, `apps/frontend/src/app/ai-listings/`

### 5. **AI Processing** [CORE DOMAIN]
- OpenAI GPT-4o Vision integration for product recognition
- Vertical-specific AI prompts and extractors:
  - Thrift Clothing: 30+ fields (brand, size, measurements, defects)
  - Motor Parts: 25+ fields (MPN, OEM, compatibility, fitment)
- Generate 5+ SEO-optimized listing variations per product
- Confidence scoring and uncertainty handling
- AI processing logs and error tracking
- **Backend**: `apps/backend/src/modules/ai-processing/`
- **Services**: 
  - `openai.service.ts` - Core OpenAI SDK wrapper
  - `openai-listing-extractor.service.ts` - Vision API integration
  - `thrift-clothing.service.ts` - Clothing vertical processor
  - `motor-parts.service.ts` - Motor parts vertical processor
  - `batch-listings-v2.service.ts` - Unified batch processor
- **Frontend**: `apps/frontend/src/app/ai-listings/`, `apps/frontend/src/components/batch-listings/`

### 6. **Listings Management** [CORE DOMAIN]
- CRUD operations for product listings
- Multi-entity data model:
  - Core listing (title, description, price, SKU, category)
  - Listing media (images, videos)
  - Listing specifics (eBay item specifics, key/value pairs)
  - Listing fitment (vehicle compatibility for motor parts)
  - Listing measurements (clothing measurements for thrift)
  - Listing variations (size/color variants)
- Vertical-specific fields stored in JSONB columns:
  - `extraItemSpecifics` - Flexible item specifics
  - `compatibleVehicles` - Vehicle compatibility (motor parts)
  - `clothingMeasurements` - Extended measurements (thrift)
  - `batchMetadata` - General batch metadata
- eBay validation status tracking
- **Backend**: `apps/backend/src/modules/listings/`
- **Entities**: `listing.entity.ts`, `listing-media.entity.ts`, `listing-specific.entity.ts`, `listing-fitment.entity.ts`, `listing-measurements.entity.ts`, `listing-variation.entity.ts`
- **Frontend**: `apps/frontend/src/app/listings/`, `apps/frontend/src/components/listings/`

### 7. **eBay Integration** [CORE DOMAIN]
- eBay Developer API v2 integration
- Category metadata fetching (aspects, item specifics, conditions)
- Listing validation against eBay requirements
- eBay Motors-specific APIs (compatibility, fitment)
- Clothing category requirements (size charts, aspects)
- Price comparables and market research (future)
- **Backend**: `apps/backend/src/modules/ebay-integration/`
- **Services**:
  - `ebay-api.service.ts` - Core API wrapper
  - `ebay-integration.service.ts` - Business logic
  - `ebay-metadata.service.ts` - Category/aspect caching
  - `ebay-clothing-requirements.ts` - Clothing vertical rules

### 8. **CSV Export & File Exchange**
- Generate eBay File Exchange-compatible CSV files
- Support for both verticals with vertical-specific columns
- Bulk listing upload format
- Download history and re-export capability
- **Backend**: `apps/backend/src/modules/csv-export/`
- **Frontend**: `apps/frontend/src/app/exports/`

### 9. **Queue & Background Workers**
- BullMQ-based job processing
- Job types:
  - Image processing (compression, thumbnails)
  - AI extraction (OpenAI Vision calls)
  - eBay validation (API calls)
  - CSV generation (bulk exports)
- Retry logic with exponential backoff
- Job progress tracking and error handling
- **Backend**: `apps/backend/src/modules/queue/`
- **Workers**: Runs in separate process via `workers.main.ts`

### 10. **eBay Motors (Vertical)**
- Motor parts fitment and compatibility
- OEM/OE part number tracking
- Interchange part numbers
- Vehicle year/make/model/trim compatibility tables
- Universal vs explicit fitment detection
- **Backend**: Integrated into Listings + AI Processing modules
- **Frontend**: `apps/frontend/src/components/ebay-motors/`, `apps/frontend/src/types/ebay-motors.ts`

### 11. **Thrift Clothing (Vertical)**
- Clothing measurements (chest, waist, inseam, length, etc.)
- Size type detection (Regular, Petite, Plus, etc.)
- Department/gender categorization
- Vintage and style classification
- Defect and condition tracking
- **Backend**: Integrated into Listings + AI Processing modules
- **Frontend**: Clothing-specific forms in `apps/frontend/src/components/batch-listings/`

---

## System Status & Implementation Notes

### Completed [MVP]
- ✅ Dual vertical architecture (Thrift Clothes + Motor Parts)
- ✅ OpenAI Vision integration with vertical-specific prompts
- ✅ Database schema with vertical type support
- ✅ Rich frontend forms for 30+ clothing fields, 25+ motor parts fields
- ✅ Batch upload and image processing
- ✅ JWT authentication and user management
- ✅ S3 storage integration
- ✅ BullMQ queue system
- ✅ TypeORM migrations executed
- ✅ eBay category metadata fetching

### In Progress [WIP]
- 🔄 eBay listing validation against API requirements
- 🔄 CSV export with full vertical field support
- 🔄 Frontend save/persist functionality for edited listings
- 🔄 Background worker deployment

### Planned [ROADMAP]
- 📋 eBay Trading API direct listing creation
- 📋 Price comparables and market research
- 📋 Listing templates and bulk editing
- 📋 Multi-user team collaboration
- 📋 Analytics dashboard (listing performance)
- 📋 Additional verticals (Electronics, Home Goods, etc.)

---

## Key Architectural Decisions

1. **Monorepo Structure**: Yarn workspaces with separate frontend/backend apps for independent deployment
2. **Vertical-Specific Processing**: Each vertical has dedicated service classes with custom AI prompts and validation logic
3. **JSONB Flexibility**: New vertical-specific fields added as nullable JSONB columns to avoid schema changes per vertical
4. **Job Queue Pattern**: All heavy AI/API operations run async via BullMQ to prevent API timeouts
5. **Multi-Entity Listings**: Listings are normalized across 6+ entities for complex eBay requirements
6. **Confidence Scoring**: AI returns confidence levels; system never fabricates data when uncertain

---

## Critical Constraints & Rules

### Business Rules
- **Never fabricate data**: AI must return `null` or `"unknown"` when uncertain
- **eBay compliance first**: All listings must pass eBay validation before export
- **Vertical isolation**: Thrift Clothes and Motor Parts have separate processing pipelines
- **Image limit**: Max 100 images per batch (configurable via `MAX_FILES_PER_BATCH`)
- **File size limit**: Max 10MB per image (configurable via `MAX_FILE_SIZE`)

### Technical Constraints
- **Node.js 20+** required for both frontend and backend
- **PostgreSQL 16+** required for advanced JSONB features
- **Redis 7+** required for BullMQ
- **OpenAI API rate limits**: Retry logic with exponential backoff (3 retries, 5s delay)
- **eBay API rate limits**: Production has strict limits; use caching for metadata

---

## Navigation Guide

For detailed information on each layer:
- **Frontend**: See [docs/system-context/frontend.md](./frontend.md)
- **Backend**: See [docs/system-context/backend.md](./backend.md)
- **Infrastructure**: See [docs/system-context/infrastructure.md](./infrastructure.md)
- **Thrift Clothing Domain**: See [docs/system-context/domains-thrift-clothing.md](./domains-thrift-clothing.md)
- **Motor Parts Domain**: See [docs/system-context/domains-motor-parts.md](./domains-motor-parts.md)

---

## Quick Reference: Key Files

| Component | Path |
|-----------|------|
| Backend Entry | `apps/backend/src/main.ts` |
| Workers Entry | `apps/backend/src/workers.main.ts` |
| Frontend Entry | `apps/frontend/src/app/page.tsx` |
| Database Config | `apps/backend/src/config/typeorm.config.ts` |
| Environment | `apps/backend/.env` |
| Docker Compose | `docker-compose.yml` |
| Main App Module | `apps/backend/src/app.module.ts` |
| API Client | `apps/frontend/src/lib/api-client.ts` |

---

**Next Steps for Developers**:
1. Read this index for system overview
2. Dive into layer-specific docs (frontend, backend, infrastructure)
3. Review domain docs for feature areas you're working on
4. Use `grep_search` or `semantic_search` to locate specific implementations
5. Update this documentation when you make architectural changes
