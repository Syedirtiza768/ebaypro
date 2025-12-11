# Infrastructure - eBay Pro

> **Deployment**: Docker + Docker Compose  
> **Environments**: Development, Sandbox, Production  
> **Last Updated**: December 7, 2025

---

## Overview

eBay Pro uses a containerized infrastructure with Docker for local development and production deployments. The system integrates with external services (PostgreSQL, Redis, S3, OpenAI, eBay APIs) and supports multiple deployment environments.

---

## Technology Stack

### Containerization
- **Docker**: Container runtime (20.0+)
- **Docker Compose 3.8**: Multi-container orchestration
- **Node.js 20+ (Alpine)**: Base image for frontend/backend

### Databases & Storage
- **PostgreSQL 16 (Alpine)**: Primary relational database
- **Redis 7 (Alpine)**: Queue backend and caching
- **MinIO** (dev): S3-compatible local storage
- **AWS S3** (prod): Production object storage

### External Services
- **OpenAI GPT-4o Vision API**: AI product extraction
- **eBay Developer API v2**: Category metadata, validation, listing creation
- **AWS S3 / MinIO**: Image and file storage

---

## Environments

### 1. Development (Local)

**Purpose**: Local development with hot reload

**Services**:
- PostgreSQL (Docker container on :5432)
- Redis (Docker container on :6379)
- MinIO (Docker container on :9000/:9001)
- Backend (local `npm run dev` on :3001)
- Frontend (local `npm run dev` on :3000)

**Configuration**:
- `.env` file in `apps/backend/`
- Database: `ebay_pro` on localhost
- eBay API: Sandbox environment
- Storage: MinIO at `http://localhost:9000`

**Start Development**:
```bash
# Start infrastructure services
docker-compose up -d postgres redis minio

# Run migrations
npm run migration:run

# Start backend and frontend
npm run dev
```

**Advantages**:
- Fast hot reload
- Easy debugging with VS Code
- Direct access to logs
- No container rebuilds on code changes

---

### 2. Sandbox (eBay Sandbox API)

**Purpose**: Integration testing with eBay Sandbox APIs

**Services**: Same as development

**Configuration**:
- `EBAY_ENVIRONMENT=SANDBOX`
- eBay Sandbox credentials
- Test listings don't appear on live eBay

**Usage**:
- Test eBay API integration
- Validate listing creation/updates
- Test CSV imports to eBay File Exchange sandbox

---

### 3. Production

**Purpose**: Live deployment with real eBay listings

**Services**:
- **Backend**: Docker container or VM/cloud instance
- **Frontend**: Docker container or static hosting (Vercel, AWS S3 + CloudFront)
- **PostgreSQL**: Managed database (AWS RDS, Azure Database, DigitalOcean Managed DB)
- **Redis**: Managed Redis (AWS ElastiCache, Redis Cloud)
- **Storage**: AWS S3 with CDN
- **eBay API**: Production environment
- **Workers**: Separate process or container for background jobs

**Configuration**:
- Production `.env` with strong secrets
- `EBAY_ENVIRONMENT=PRODUCTION`
- `NODE_ENV=production`
- SSL/TLS certificates for HTTPS
- Domain with DNS configuration

---

## Docker Compose Configuration

### Development (`docker-compose.yml`)

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: ebay-postgres
    environment:
      POSTGRES_DB: ebay_pro
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - ebay-network

  redis:
    image: redis:7-alpine
    container_name: ebay-redis
    ports:
      - "6379:6379"
    networks:
      - ebay-network
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data

  minio:
    image: minio/minio:latest
    container_name: ebay-minio
    ports:
      - "9000:9000"   # API
      - "9001:9001"   # Console
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    command: server /data --console-address ":9001"
    volumes:
      - minio_data:/data
    networks:
      - ebay-network

  backend:
    build:
      context: .
      dockerfile: apps/backend/Dockerfile
    container_name: ebay-backend
    ports:
      - "3001:3001"
    env_file:
      - apps/backend/.env
    depends_on:
      - postgres
      - redis
    networks:
      - ebay-network
    volumes:
      - ./apps/backend:/app/backend

  frontend:
    build:
      context: .
      dockerfile: apps/frontend/Dockerfile
    container_name: ebay-frontend
    ports:
      - "3000:3000"
    env_file:
      - apps/frontend/.env.local
    depends_on:
      - backend
    networks:
      - ebay-network

volumes:
  postgres_data:
  redis_data:
  minio_data:

networks:
  ebay-network:
    driver: bridge
```

---

## Dockerfiles

### Backend Dockerfile (`apps/backend/Dockerfile`)

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
COPY apps/backend/package.json ./apps/backend/
RUN npm install --workspace=apps/backend

# Copy source code
COPY apps/backend ./apps/backend

# Build application
WORKDIR /app/apps/backend
RUN npm run build

# Expose port
EXPOSE 3001

# Start application
CMD ["npm", "run", "start:prod"]
```

### Frontend Dockerfile (`apps/frontend/Dockerfile`)

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
COPY apps/frontend/package.json ./apps/frontend/
RUN npm install --workspace=apps/frontend

# Copy source code
COPY apps/frontend ./apps/frontend

# Build Next.js application
WORKDIR /app/apps/frontend
RUN npm run build

# Production image
FROM node:20-alpine

WORKDIR /app

# Copy built application
COPY --from=builder /app/apps/frontend/.next ./.next
COPY --from=builder /app/apps/frontend/public ./public
COPY --from=builder /app/apps/frontend/package.json ./
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

CMD ["npm", "start"]
```

---

## Database Management

### Migrations

**Create Migration**:
```bash
npm run migration:generate -- src/migrations/MigrationName
```

**Run Migrations**:
```bash
npm run migration:run
```

**Revert Migration**:
```bash
npm run migration:revert
```

**Migration Files**: `apps/backend/src/migrations/`

**Current Migrations**:
1. `1765049445305-InitialSchema.ts` - Base schema (users, images, batches, listings)
2. `1764938314864-AddVerticalTypeSupport.ts` - Add `VerticalType` enum
3. `1764941725784-AddEbayMotorsSupport.ts` - Add motor parts fields
4. `1764943211056-AddMissingEbayFields.ts` - Add additional eBay fields
5. `1733515000000-AddBatchListingsV2Fields.ts` - Add JSONB columns for v2

**Important**: Always use migrations in production (never `synchronize: true`)

---

## Storage Configuration

### Development (MinIO)

**Access**:
- API: `http://localhost:9000`
- Console: `http://localhost:9001`
- Credentials: `minioadmin` / `minioadmin`

**Configuration**:
```bash
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY_ID=minioadmin
S3_SECRET_ACCESS_KEY=minioadmin
S3_BUCKET_NAME=ebay-images
S3_REGION=us-east-1
S3_USE_SSL=false
```

**Create Bucket**:
1. Open console at http://localhost:9001
2. Login with minioadmin/minioadmin
3. Create bucket: `ebay-images`
4. Set public read policy (for image URLs)

### Production (AWS S3)

**Configuration**:
```bash
S3_ENDPOINT=https://s3.amazonaws.com
S3_ACCESS_KEY_ID=AKIA...
S3_SECRET_ACCESS_KEY=...
S3_BUCKET_NAME=ebay-images-prod
S3_REGION=us-east-1
S3_USE_SSL=true
```

**S3 Bucket Setup**:
1. Create S3 bucket in us-east-1
2. Enable versioning (recommended)
3. Configure CORS for frontend access:
   ```json
   [
     {
       "AllowedHeaders": ["*"],
       "AllowedMethods": ["GET", "PUT", "POST"],
       "AllowedOrigins": ["https://yourdomain.com"],
       "ExposeHeaders": ["ETag"]
     }
   ]
   ```
4. Set lifecycle rules to delete old images after 90 days (optional)
5. Enable CloudFront CDN for faster delivery (optional)

---

## External API Integration

### OpenAI API

**Configuration**:
```bash
OPENAI_API_KEY=sk-...
```

**Usage**:
- GPT-4o Vision for product image analysis
- Structured output for listing generation
- Rate limits: 10,000 TPM (tokens per minute) on standard tier
- Cost tracking via `AIProcessingLog` entity

**Best Practices**:
- Implement retry logic for rate limits (429 errors)
- Cache responses where appropriate
- Monitor token usage to control costs
- Use structured outputs to reduce parsing errors

---

### eBay Developer API

**Configuration**:
```bash
EBAY_APP_ID=YourAppId-...
EBAY_CERT_ID=...
EBAY_DEV_ID=...
EBAY_ENVIRONMENT=SANDBOX|PRODUCTION
EBAY_MARKETPLACE=EBAY_US
```

**Sandbox vs Production**:
- **Sandbox**: Test environment, doesn't affect live eBay
  - Use for development and testing
  - Listings don't appear on eBay.com
  - Some APIs have limited functionality
- **Production**: Live environment
  - Real listings on eBay.com
  - Real money transactions
  - Stricter rate limits

**eBay APIs Used**:
1. **Taxonomy API**: Category trees, aspects, item specifics
2. **Sell API**: Listing creation, updates, validation
3. **Motors API**: Compatibility and fitment
4. **Finding API**: Market research, price comparables (future)

**Rate Limits** (Production):
- 5,000 calls per day (default)
- Burst limit: 100 calls per second
- Caching required for metadata (categories, aspects)

---

## CI/CD Pipeline [PLANNED]

### Current State
- Manual deployment
- Local Docker builds
- Manual migration execution

### Planned Pipeline

**GitHub Actions Workflow**:
1. **Lint & Test**: Run ESLint, TypeScript checks, unit tests
2. **Build**: Build Docker images for backend/frontend
3. **Push**: Push images to Docker Hub or AWS ECR
4. **Deploy**: Deploy to staging/production
5. **Migrations**: Auto-run database migrations
6. **Health Check**: Verify deployment with health endpoint

**Stages**:
- `develop` branch → Deploy to staging
- `main` branch → Deploy to production (manual approval)

---

## Monitoring & Logging [PLANNED]

### Logging Strategy
- **Application Logs**: Winston or Pino for structured JSON logs
- **HTTP Logs**: Morgan middleware for request/response logging
- **Error Tracking**: Sentry for error monitoring
- **Log Aggregation**: CloudWatch, Datadog, or ELK stack

### Monitoring
- **Health Checks**: `/health`, `/readiness` endpoints
- **Metrics**: Prometheus + Grafana for system metrics
- **Uptime**: Uptime Robot or Pingdom
- **APM**: New Relic or Datadog for performance monitoring

### Alerts
- API downtime
- Database connection failures
- Redis connection failures
- High error rates
- OpenAI API failures
- eBay API rate limit exceeded

---

## Backup & Disaster Recovery

### Database Backups
- **PostgreSQL**:
  - Daily automated backups (pg_dump)
  - Retention: 30 days
  - Point-in-time recovery (PITR) enabled
  - Store backups in separate AWS region

### S3 Backups
- **Images**:
  - S3 versioning enabled
  - Cross-region replication (optional)
  - Lifecycle rules to archive old versions to Glacier

### Redis Backups
- **BullMQ Queues**:
  - AOF (Append-Only File) persistence enabled
  - Daily RDB snapshots
  - Jobs can be replayed from database if needed

### Disaster Recovery Plan
1. Database restore from latest backup (< 15 minutes)
2. Redis restore from snapshot (< 5 minutes)
3. Deploy backend/frontend from Docker images (< 10 minutes)
4. Verify data integrity and run health checks
5. **RTO** (Recovery Time Objective): < 30 minutes
6. **RPO** (Recovery Point Objective): < 24 hours

---

## Security Infrastructure

### SSL/TLS Certificates
- Let's Encrypt for free SSL certificates
- Auto-renewal with Certbot or AWS Certificate Manager
- Enforce HTTPS (redirect HTTP → HTTPS)

### Firewall Rules
- PostgreSQL: Only allow backend containers/IPs
- Redis: Only allow backend containers/IPs
- Backend API: Only allow frontend + public (authenticated requests)
- MinIO/S3: Public read for images, write restricted to backend

### Secrets Management
- **Development**: `.env` files (gitignored)
- **Production**: AWS Secrets Manager or HashiCorp Vault
- Environment variables injected at runtime
- Never commit secrets to Git

### Network Security
- Private VPC for database and Redis (AWS/Azure/GCP)
- Public subnet for backend API (with load balancer)
- Separate security groups for each service
- DDoS protection (AWS Shield, Cloudflare)

---

## Scaling Strategy

### Horizontal Scaling

**Backend API**:
- Load balancer (AWS ALB, Nginx)
- Multiple backend containers/instances
- Session state stored in Redis (stateless API)

**Workers**:
- Multiple worker processes for BullMQ
- Configurable concurrency per worker
- Auto-scaling based on queue depth

**Database**:
- PostgreSQL read replicas for read-heavy queries
- Connection pooling (PgBouncer)
- Vertical scaling for write performance

### Vertical Scaling

**Database**:
- Upgrade PostgreSQL instance size (CPU, RAM, storage)
- Use faster storage (SSD, Provisioned IOPS)

**Redis**:
- Upgrade Redis instance size for larger queues

---

## Cost Optimization

### Current Costs (Estimated Monthly)

**Development**:
- $0 (local Docker)

**Production** (estimated):
- **Database**: $20-50 (managed PostgreSQL)
- **Redis**: $10-20 (managed Redis)
- **S3 Storage**: $5-20 (depends on image volume)
- **EC2/Container Hosting**: $30-100 (depends on traffic)
- **OpenAI API**: $50-500 (depends on usage)
- **eBay API**: Free tier, then volume-based pricing
- **Total**: ~$115-690/month

### Optimization Strategies
- Use spot instances for workers (AWS)
- Implement aggressive image compression
- Cache eBay metadata aggressively
- Optimize OpenAI prompts to reduce tokens
- Use S3 lifecycle rules to archive old images
- Monitor and alert on anomalous costs

---

## Deployment Checklist

### Pre-Deployment
- [ ] Run all tests (unit, integration, E2E)
- [ ] Review and merge migrations
- [ ] Update environment variables
- [ ] Build and test Docker images locally
- [ ] Review security configurations
- [ ] Update documentation

### Deployment
- [ ] Backup production database
- [ ] Deploy backend (blue-green or rolling)
- [ ] Run database migrations
- [ ] Deploy workers
- [ ] Deploy frontend
- [ ] Verify health checks

### Post-Deployment
- [ ] Monitor logs for errors
- [ ] Test critical user flows (upload, AI, export)
- [ ] Monitor performance metrics
- [ ] Check error tracking (Sentry)
- [ ] Verify background jobs are processing
- [ ] Notify team of successful deployment

---

## Environment Variables Reference

See [backend.md](./backend.md) for complete list. Key infrastructure variables:

```bash
# Database
DATABASE_HOST=
DATABASE_PORT=5432
DATABASE_USER=
DATABASE_PASSWORD=
DATABASE_NAME=

# Redis
REDIS_HOST=
REDIS_PORT=6379
REDIS_PASSWORD=

# S3
S3_ENDPOINT=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_BUCKET_NAME=
S3_REGION=
S3_USE_SSL=

# Node Environment
NODE_ENV=development|production
BACKEND_PORT=3001
```

---

## Troubleshooting

### Database Connection Failed
```bash
# Check PostgreSQL is running
docker ps | grep postgres

# Check connection from backend
docker exec -it ebay-backend psql -h postgres -U postgres -d ebay_pro

# Check logs
docker logs ebay-postgres
```

### Redis Connection Failed
```bash
# Check Redis is running
docker ps | grep redis

# Test connection
docker exec -it ebay-redis redis-cli ping

# Check logs
docker logs ebay-redis
```

### MinIO Access Denied
```bash
# Verify bucket exists
# Open console: http://localhost:9001
# Check bucket policy (should allow public read)

# Test S3 endpoint
curl http://localhost:9000/ebay-images/
```

### Worker Jobs Not Processing
```bash
# Check worker process is running
ps aux | grep workers

# Check Redis queue depth
docker exec -it ebay-redis redis-cli
> LLEN bull:image-processing:wait

# Restart workers
npm run start:workers
```

---

## Quick Reference

| Service | Local Port | Production |
|---------|------------|------------|
| Frontend | 3000 | HTTPS (Vercel/Cloudflare) |
| Backend API | 3001 | HTTPS (ALB/Nginx) |
| PostgreSQL | 5432 | Managed DB (private) |
| Redis | 6379 | Managed Redis (private) |
| MinIO | 9000 | AWS S3 (public read) |
| MinIO Console | 9001 | N/A |

---

**For Frontend Details**: See [frontend.md](./frontend.md)  
**For Backend Details**: See [backend.md](./backend.md)
