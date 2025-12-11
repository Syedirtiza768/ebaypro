# eBay Listing Generator - Quick Start Guide

## Getting Started in 5 Minutes

### 1. Prerequisites
- Node.js 20+ installed
- Docker and Docker Compose installed
- OpenAI API key ([get one here](https://platform.openai.com/api-keys))

### 2. Setup

```bash
# Clone the repository
cd ebay

# Copy environment file
copy .env.example .env

# Edit .env and add your OpenAI API key
# OPENAI_API_KEY=sk-your-key-here
```

### 3. Start the Application

```bash
# Start all services with Docker
docker-compose up -d

# Wait for services to start (about 30 seconds)
```

### 4. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Documentation**: http://localhost:3001/api/docs
- **MinIO Console**: http://localhost:9001 (admin/minioadmin)

### 5. First Use

1. Open http://localhost:3000
2. Click "Register" to create an account
3. Login with your credentials
4. Click "Upload Images" to start
5. Drag and drop product images
6. Click "Upload" and watch the magic happen!

## What Happens Next?

1. **Images are uploaded** to MinIO (S3-compatible storage)
2. **AI analyzes** each image using GPT-4o Vision
3. **Listings are generated** with multiple SEO variations
4. **You review** and edit the generated listings
5. **Export CSV** for eBay bulk upload

## Troubleshooting

### Services won't start
```bash
# Check service status
docker-compose ps

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Can't upload images
- Make sure MinIO is running: http://localhost:9001
- Check backend logs for errors
- Verify .env file has correct S3 settings

### AI processing fails
- Verify OPENAI_API_KEY in .env
- Check OpenAI API quota
- View backend logs for errors

## Manual Installation (Without Docker)

If you prefer not to use Docker:

```bash
# Install dependencies
npm install

# Start PostgreSQL (port 5432)
# Start Redis (port 6379)
# Start MinIO (port 9000)

# Run migrations
cd apps/backend
npm run migration:run

# Start backend
npm run dev

# In another terminal, start frontend
cd apps/frontend
npm run dev
```

## Next Steps

- Configure eBay API credentials for real category/pricing data
- Customize AI prompts in `apps/backend/src/modules/ai-processing/openai.service.ts`
- Add your logo and branding
- Set up production deployment

## Need Help?

- Check the full README.md for detailed documentation
- View API docs at http://localhost:3001/api/docs
- Open an issue on GitHub

---

Happy listing! 🚀
