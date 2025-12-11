# Deployment Guide

## Production Deployment

### Prerequisites

- Linux server (Ubuntu 20.04+ recommended)
- Docker & Docker Compose installed
- Domain name configured
- SSL certificate (Let's Encrypt recommended)
- PostgreSQL database (managed or self-hosted)
- Redis instance (managed or self-hosted)
- S3-compatible storage (AWS S3 or MinIO)
- OpenAI API key
- eBay Developer account & API credentials

### Environment Configuration

Create a production `.env` file:

```bash
# Production Database
DATABASE_HOST=your-postgres-host
DATABASE_PORT=5432
DATABASE_USER=your-db-user
DATABASE_PASSWORD=strong-password
DATABASE_NAME=ebay_pro_prod

# Backend
BACKEND_PORT=3001
BACKEND_URL=https://api.yourdomain.com
NODE_ENV=production

# Frontend
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=your-very-strong-secret

# OpenAI
OPENAI_API_KEY=sk-your-production-key

# eBay API (Production)
EBAY_APP_ID=your-production-app-id
EBAY_CERT_ID=your-production-cert-id
EBAY_DEV_ID=your-production-dev-id
EBAY_ENVIRONMENT=PRODUCTION
EBAY_MARKETPLACE=EBAY_US

# Redis
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password

# AWS S3
S3_ENDPOINT=https://s3.amazonaws.com
S3_ACCESS_KEY_ID=your-access-key
S3_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET_NAME=ebay-images-prod
S3_REGION=us-east-1
S3_USE_SSL=true

# JWT
JWT_SECRET=your-very-strong-jwt-secret
JWT_EXPIRATION=7d

# File Upload
MAX_FILE_SIZE=10485760
MAX_FILES_PER_BATCH=100

# AI Processing
AI_LISTING_VARIATIONS_COUNT=5
AI_MAX_RETRIES=3
```

### Docker Production Build

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  backend:
    build:
      context: .
      dockerfile: apps/backend/Dockerfile
    container_name: ebay-backend-prod
    restart: always
    ports:
      - "3001:3001"
    env_file:
      - .env
    depends_on:
      - redis
    networks:
      - ebay-network

  frontend:
    build:
      context: .
      dockerfile: apps/frontend/Dockerfile
    container_name: ebay-frontend-prod
    restart: always
    ports:
      - "3000:3000"
    env_file:
      - .env
    depends_on:
      - backend
    networks:
      - ebay-network

  redis:
    image: redis:7-alpine
    container_name: ebay-redis-prod
    restart: always
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    networks:
      - ebay-network

networks:
  ebay-network:
    driver: bridge

volumes:
  redis_data:
```

### Deployment Steps

1. **Prepare Server**
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install docker-compose -y

# Create app directory
sudo mkdir -p /opt/ebay-app
cd /opt/ebay-app
```

2. **Deploy Application**
```bash
# Clone repository
git clone <your-repo-url> .

# Create production .env
cp .env.example .env
nano .env  # Edit with production values

# Build and start services
docker-compose -f docker-compose.prod.yml up -d --build

# Run database migrations
docker-compose -f docker-compose.prod.yml exec backend npm run migration:run
```

3. **Configure Nginx (Reverse Proxy)**

Install Nginx:
```bash
sudo apt install nginx -y
```

Create `/etc/nginx/sites-available/ebay-app`:
```nginx
upstream backend {
    server localhost:3001;
}

upstream frontend {
    server localhost:3000;
}

server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        client_max_body_size 20M;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/ebay-app /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

4. **SSL Certificate (Let's Encrypt)**
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d api.yourdomain.com
sudo systemctl reload nginx
```

5. **Set Up Monitoring**

Create systemd service for auto-restart:

`/etc/systemd/system/ebay-app.service`:
```ini
[Unit]
Description=eBay Listing Generator
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/ebay-app
ExecStart=/usr/bin/docker-compose -f docker-compose.prod.yml up -d
ExecStop=/usr/bin/docker-compose -f docker-compose.prod.yml down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

Enable service:
```bash
sudo systemctl enable ebay-app
sudo systemctl start ebay-app
```

### AWS Deployment

#### Using AWS ECS/Fargate

1. Push Docker images to ECR
2. Create ECS task definitions
3. Configure Application Load Balancer
4. Set up RDS for PostgreSQL
5. Configure ElastiCache for Redis
6. Use S3 for image storage
7. Configure CloudWatch logging

#### Using AWS Elastic Beanstalk

```bash
eb init ebay-listing-generator
eb create production-env
eb deploy
```

### Database Backups

Set up automated backups:

```bash
# Create backup script
cat > /opt/ebay-app/backup.sh << 'EOF'
#!/bin/bash
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
pg_dump -h $DATABASE_HOST -U $DATABASE_USER $DATABASE_NAME | gzip > /backups/ebay_$TIMESTAMP.sql.gz
find /backups -name "ebay_*.sql.gz" -mtime +7 -delete
EOF

chmod +x /opt/ebay-app/backup.sh

# Add to crontab (daily at 2 AM)
echo "0 2 * * * /opt/ebay-app/backup.sh" | crontab -
```

### Monitoring & Logging

View logs:
```bash
# Backend logs
docker-compose -f docker-compose.prod.yml logs -f backend

# Frontend logs
docker-compose -f docker-compose.prod.yml logs -f frontend

# All logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Scaling

Horizontal scaling with Docker Swarm:

```bash
docker swarm init
docker stack deploy -c docker-compose.prod.yml ebay-stack
docker service scale ebay-stack_backend=3
docker service scale ebay-stack_frontend=2
```

### Health Checks

Add health check endpoints to your backend and configure monitoring.

### Security Checklist

- [ ] Use strong passwords for all services
- [ ] Enable SSL/TLS for all connections
- [ ] Configure firewall (UFW/iptables)
- [ ] Set up fail2ban for SSH protection
- [ ] Enable Redis password authentication
- [ ] Use environment variables for secrets
- [ ] Configure CORS properly
- [ ] Implement rate limiting
- [ ] Regular security updates
- [ ] Database access controls
- [ ] S3 bucket policies

### Performance Optimization

1. **Frontend**
   - Enable Next.js production build
   - Configure CDN for static assets
   - Implement caching strategies

2. **Backend**
   - Enable database connection pooling
   - Configure Redis caching
   - Optimize database queries

3. **Images**
   - Use CDN for image delivery
   - Implement lazy loading
   - Optimize image compression

### Maintenance

Update application:
```bash
cd /opt/ebay-app
git pull
docker-compose -f docker-compose.prod.yml up -d --build
docker-compose -f docker-compose.prod.yml exec backend npm run migration:run
```

### Rollback

```bash
git checkout <previous-commit>
docker-compose -f docker-compose.prod.yml up -d --build
```

### Support

For deployment issues, check:
1. Docker logs
2. Nginx error logs (`/var/log/nginx/error.log`)
3. System logs (`journalctl -u ebay-app`)
4. Application logs in containers
