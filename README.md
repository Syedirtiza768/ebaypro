# AutoList AI - eBay Listing Generator

> Automated eBay listing generation system with AI-powered product recognition and SEO optimization

## 🎯 Overview

AutoList AI is a dual-vertical eBay listing platform that automatically creates SEO-optimized, compliant eBay listings from product images using GPT-4o Vision. The system supports two specialized verticals:

- **Thrift Clothing**: Used/vintage clothing with detailed measurements and condition tracking
- **Motor Parts**: eBay Motors parts with fitment data and compatibility tracking

Upload images, let AI extract product details, review and edit comprehensive forms, and export eBay-ready CSV files.

## 🏗️ Tech Stack

- **Frontend**: Next.js 15 (App Router, React 19, Server Components)
- **Backend**: NestJS 10 (TypeScript, Dependency Injection)
- **Database**: PostgreSQL 16 + TypeORM
- **Queue**: BullMQ + Redis
- **AI**: OpenAI GPT-4o Vision
- **APIs**: eBay Developer API (Trading/Finding/Taxonomy)
- **Storage**: AWS S3
- **Authentication**: JWT + NextAuth

## 🚀 Features

### Core Functionality

- **Image Upload**: Drag-and-drop batch image uploads
- **AI Analysis**: Automatic product identification using GPT-4o Vision
- **Listing Generation**: 5+ SEO-optimized listing variations per image
- **eBay Integration**: Category mapping, price comparables, item specifics
- **Review Dashboard**: Edit, approve, or regenerate listings
- **CSV Export**: eBay File Exchange compatible bulk upload files

### AI Capabilities

**Thrift Clothing:**
- Brand, product type, and style identification
- Size and fit analysis (department, size type, measurements)
- Material, color, and pattern detection
- Comprehensive measurements (chest, waist, inseam, etc.)
- Condition assessment with defect tracking
- Season and occasion recommendations

**Motor Parts:**
- Brand and MPN extraction
- OEM/Interchange part number identification
- Part type and placement detection
- Vehicle compatibility analysis
- Warranty and compliance information
- Material, finish, and color extraction
- Fitment data generation

## 📁 Project Structure

```
ebay/
├── apps/
│   ├── backend/              # NestJS backend
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/           # Authentication
│   │   │   │   ├── users/          # User management
│   │   │   │   ├── images/         # Image upload
│   │   │   │   ├── batch-processing/ # Batch management
│   │   │   │   ├── listings/       # Listing CRUD
│   │   │   │   ├── ai-processing/  # OpenAI integration
│   │   │   │   ├── ebay-integration/ # eBay API
│   │   │   │   ├── csv-export/     # CSV generation
│   │   │   │   ├── queue/          # BullMQ workers
│   │   │   │   └── storage/        # S3 storage
│   │   │   ├── config/
│   │   │   ├── main.ts
│   │   │   └── app.module.ts
│   │   └── package.json
│   │
│   └── frontend/             # Next.js frontend
│       ├── src/
│       │   ├── app/
│       │   │   ├── page.tsx         # Landing page
│       │   │   ├── login/           # Authentication
│       │   │   ├── register/
│       │   │   ├── dashboard/       # Main dashboard
│       │   │   ├── upload/          # Image upload
│       │   │   ├── batches/         # Batch list & detail
│       │   │   ├── listings/        # Listing editor
│       │   │   └── exports/         # CSV downloads
│       │   └── lib/
│       │       ├── api.ts           # API client
│       │       └── utils.ts         # Utilities
│       └── package.json
│
├── docker-compose.yml
├── .env.example
└── package.json
```

## 🛠️ Setup & Installation

### Prerequisites

- Node.js 20+
- PostgreSQL 16+
- Redis 7+
- Docker & Docker Compose (optional)

### Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=ebay_pro

# Backend
BACKEND_PORT=3001
BACKEND_URL=http://localhost:3001

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-change-this-in-production

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key

# eBay API
EBAY_APP_ID=your-ebay-app-id
EBAY_CERT_ID=your-ebay-cert-id
EBAY_DEV_ID=your-ebay-dev-id
EBAY_ENVIRONMENT=SANDBOX
EBAY_MARKETPLACE=EBAY_US

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# S3 Storage
S3_ENDPOINT=https://s3.us-east-1.amazonaws.com
S3_ACCESS_KEY_ID=your-access-key
S3_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET_NAME=your-bucket-name
S3_REGION=us-east-1
S3_USE_SSL=true

# JWT
JWT_SECRET=your-secret-key
```

### Installation (Docker)

```bash
# Clone repository
git clone <repository-url>
cd ebay

# Start all services
docker-compose up -d

# Access application
# Frontend: http://localhost:3000
# Backend API: http://localhost:3001/api
# API Docs: http://localhost:3001/api/docs
```

### Installation (Manual)

```bash
# Install dependencies
npm install

# Install backend dependencies
cd apps/backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

# Start PostgreSQL and Redis
# (via Docker or local installation)

# Run database migrations
cd apps/backend
npm run migration:run

# Start backend
npm run dev

# Start frontend (in new terminal)
cd apps/frontend
npm run dev
```

## 📊 Database Schema

### Main Entities

- **User**: User accounts and eBay credentials
- **Batch**: Image upload batches with processing status
- **Image**: Uploaded images with AI analysis results
- **Listing**: Generated eBay listings
- **ListingVariation**: AI-generated listing alternatives
- **ListingSpecific**: eBay item specifics (attributes)
- **AIProcessingLog**: AI operation logs and metrics

## 🔄 Workflow

1. **User Registration/Login**
   - Create account or login
   - JWT token authentication

2. **Create Batch**
   - User creates a new batch
   - Upload multiple product images

3. **Image Processing (Automated)**
   - Images uploaded to S3
   - Thumbnails generated
   - Added to processing queue

4. **AI Analysis (Worker)**
   - GPT-4o Vision analyzes each image
   - Extract product attributes
   - Identify category and pricing

5. **Listing Generation (Worker)**
   - Generate 5 listing variations
   - Fetch eBay category data
   - Find price comparables
   - Create item specifics

6. **Review & Edit**
   - User views generated listings
   - Select preferred variation
   - Edit title, description, price
   - Approve or reject

7. **CSV Export**
   - Generate eBay File Exchange CSV
   - Download for bulk upload to eBay

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/users/me` - Get profile

### Batches
- `POST /api/batches` - Create batch
- `GET /api/batches` - List batches
- `GET /api/batches/:id` - Get batch
- `GET /api/batches/:id/progress` - Get progress
- `POST /api/batches/:id/retry` - Retry failed
- `DELETE /api/batches/:id` - Delete batch

### Images
- `POST /api/images/upload` - Upload images
- `GET /api/images/:id` - Get image
- `DELETE /api/images/:id` - Delete image

### Listings
- `GET /api/listings` - List listings
- `GET /api/listings/:id` - Get listing
- `PUT /api/listings/:id` - Update listing
- `POST /api/listings/:id/approve` - Approve
- `POST /api/listings/:id/reject` - Reject
- `POST /api/listings/:id/specifics` - Add specific
- `DELETE /api/listings/:id` - Delete listing

### CSV Export
- `POST /api/csv-export` - Export selected listings
- `POST /api/csv-export/batch/:id` - Export batch

## 🤖 AI Processing

### Vision Analysis
- **Model**: GPT-4o
- **Input**: Product image URL
- **Output**: Structured JSON with product attributes

### Listing Generation
- **Model**: GPT-4o
- **Input**: Product analysis + image
- **Output**: 5 SEO-optimized variations

### Features Extracted
- Product type and category
- Brand and model
- Condition assessment
- Colors and materials
- Key features
- Text on product
- Estimated value range

## 🎨 Frontend Pages

- `/` - Landing page
- `/login` - User login
- `/register` - User registration
- `/dashboard` - Main dashboard
- `/upload` - Image upload interface
- `/batches` - Batch list
- `/batches/[id]` - Batch detail & progress
- `/listings/[id]` - Listing editor
- `/exports` - CSV export list

## 📦 eBay CSV Format

Generated CSV files include:

- Action (Add/Revise)
- Category
- Title (max 80 chars)
- Subtitle (max 55 chars)
- Description (HTML formatted)
- Condition
- Price
- Quantity
- SKU
- Image URLs
- Shipping details
- Return policy
- Item specifics (C:Brand, C:Model, etc.)

## 🚦 Queue System

### Queues
- **image-processing**: Image upload & AI analysis
- **listing-generation**: Listing creation

### Workers
- **ImageProcessorWorker**: Processes images with AI
- **ListingGeneratorWorker**: Generates listings

### Features
- Automatic retry on failure
- Progress tracking
- Batch status updates
- Job prioritization

## 🔒 Security

- JWT authentication
- Password hashing (bcrypt)
- Input validation (class-validator)
- File upload limits
- S3 signed URLs
- CORS protection

## 📈 Monitoring

- API request logging
- AI processing logs
- Queue metrics
- Error tracking
- Performance monitoring

## 🧪 Testing

```bash
# Backend tests
cd apps/backend
npm test

# Frontend tests
cd apps/frontend
npm test
```

## 🚀 Deployment

### Production Checklist

1. Set production environment variables
2. Configure production database
3. Set up Redis instance
4. Configure S3 bucket
5. Obtain production eBay API credentials
6. Set strong JWT secret
7. Enable SSL/TLS
8. Configure domain and DNS
9. Set up monitoring
10. Configure backups

### Docker Production

```bash
# Build images
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! Please read contributing guidelines first.

## 📧 Support

For issues and questions, please open a GitHub issue.

---

**Built with ❤️ using Next.js, NestJS, and OpenAI**
