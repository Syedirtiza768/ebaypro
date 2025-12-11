# API Documentation

## Base URL

```
http://localhost:3001/api
```

## Authentication

All authenticated endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Endpoints

### Authentication

#### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}

Response: 201 Created
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response: 200 OK
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": { ... }
}
```

### Batches

#### Create Batch
```http
POST /batches
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Product Images - January 2024"
}

Response: 201 Created
{
  "id": "batch-uuid",
  "name": "Product Images - January 2024",
  "status": "pending",
  "totalImages": 0,
  "processedImages": 0,
  "totalListings": 0,
  "createdAt": "2024-01-15T10:30:00Z"
}
```

#### List Batches
```http
GET /batches?page=1&limit=20
Authorization: Bearer <token>

Response: 200 OK
{
  "batches": [...],
  "total": 45,
  "page": 1,
  "pages": 3
}
```

#### Get Batch
```http
GET /batches/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "id": "batch-uuid",
  "name": "Product Images",
  "status": "processing",
  "totalImages": 10,
  "processedImages": 7,
  "failedImages": 0,
  "totalListings": 7,
  "images": [...]
}
```

#### Get Batch Progress
```http
GET /batches/:id/progress
Authorization: Bearer <token>

Response: 200 OK
{
  "batch": {
    "id": "batch-uuid",
    "status": "processing",
    "totalImages": 10,
    "processedImages": 7
  },
  "queue": {
    "waiting": 2,
    "active": 1,
    "completed": 7,
    "failed": 0
  },
  "progress": 70
}
```

### Images

#### Upload Images
```http
POST /images/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Data:
- batchId: "batch-uuid"
- files: [File, File, File...]

Response: 201 Created
[
  {
    "id": "image-uuid",
    "originalName": "product1.jpg",
    "s3Url": "https://...",
    "thumbnailS3Url": "https://...",
    "status": "pending"
  },
  ...
]
```

### Listings

#### List Listings
```http
GET /listings?page=1&limit=20&status=pending_review
Authorization: Bearer <token>

Response: 200 OK
{
  "listings": [...],
  "total": 25,
  "page": 1,
  "pages": 2
}
```

#### Get Batch Listings
```http
GET /listings/batch/:batchId
Authorization: Bearer <token>

Response: 200 OK
[
  {
    "id": "listing-uuid",
    "title": "Brand New Product - Model XYZ",
    "price": 99.99,
    "status": "pending_review",
    "variations": [...],
    "image": {...}
  },
  ...
]
```

#### Get Listing
```http
GET /listings/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "id": "listing-uuid",
  "title": "Product Title",
  "subtitle": "Optional subtitle",
  "description": "Full HTML description",
  "price": 99.99,
  "condition": "USED_GOOD",
  "status": "pending_review",
  "variations": [
    {
      "id": "var-uuid",
      "title": "Alternative Title",
      "suggestedPrice": 95.99,
      "seoKeywords": ["keyword1", "keyword2"],
      "focusAreas": ["Brand emphasis"],
      "isSelected": false
    }
  ],
  "specifics": [
    {
      "id": "spec-uuid",
      "name": "Brand",
      "value": "Apple",
      "isRequired": true
    }
  ],
  "image": {...}
}
```

#### Update Listing
```http
PUT /listings/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated Title",
  "price": 89.99,
  "quantity": 2
}

Response: 200 OK
{
  "id": "listing-uuid",
  ...updated fields
}
```

#### Approve Listing
```http
POST /listings/:id/approve
Authorization: Bearer <token>
Content-Type: application/json

{
  "selectedVariationId": "variation-uuid"
}

Response: 200 OK
{
  "id": "listing-uuid",
  "status": "approved",
  "approvedAt": "2024-01-15T12:00:00Z"
}
```

#### Reject Listing
```http
POST /listings/:id/reject
Authorization: Bearer <token>

Response: 200 OK
{
  "success": true
}
```

### CSV Export

#### Export Listings
```http
POST /csv-export
Authorization: Bearer <token>
Content-Type: application/json

{
  "listingIds": ["listing-uuid-1", "listing-uuid-2"]
}

Response: 200 OK
{
  "fileName": "ebay-listings-1705320000000.csv",
  "fileUrl": "https://...",
  "s3Key": "exports/ebay-listings-1705320000000.csv",
  "listingCount": 2,
  "generatedAt": "2024-01-15T12:00:00Z"
}
```

#### Export Batch
```http
POST /csv-export/batch/:batchId
Authorization: Bearer <token>

Response: 200 OK
{
  "fileName": "ebay-listings-1705320000000.csv",
  "fileUrl": "https://...",
  "listingCount": 15,
  "generatedAt": "2024-01-15T12:00:00Z"
}
```

### AI Batch Listings V2

#### Analyze Images (Thrift Clothing / Motor Parts)
```http
POST /ai/batch-listings/v2/analyze
Authorization: Bearer <token>
Content-Type: application/json

{
  "images": [
    "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
    "data:image/png;base64,iVBORw0KGgo..."
  ],
  "batch_type": "THRIFT_CLOTHING",
  "notes": "Optional batch notes"
}

Response: 200 OK
{
  "batch_type": "THRIFT_CLOTHING",
  "items": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "brand": "Nike",
      "product_type": "T-Shirt",
      "department": "Men",
      "size": "L",
      "color": "Navy Blue",
      "material": "100% Cotton",
      "condition": {
        "condition_code": "1000",
        "condition_label": "New with tags"
      },
      "measurements": {
        "chest": "22",
        "length": "28"
      },
      "defects": [],
      "extra_item_specifics": []
    }
  ],
  "processing_time_ms": 2500,
  "items_count": 1
}
```

### Optimization System

#### List Optimizations
```http
GET /optimization?page=1&limit=20
Authorization: Bearer <token>

Response: 200 OK
{
  "optimizations": [...],
  "total": 45,
  "page": 1,
  "pages": 3
}
```

#### Get Optimization
```http
GET /optimization/:id
Authorization: Bearer <token>

Response: 200 OK
{
  "id": "opt-uuid",
  "listing": {...},
  "type": "SEO_OPTIMIZATION",
  "status": "completed",
  "metrics": {...}
}
```

### Monitoring

#### Get System Metrics
```http
GET /monitoring/metrics
Authorization: Bearer <token>

Response: 200 OK
{
  "queue": {
    "waiting": 5,
    "active": 2,
    "completed": 150,
    "failed": 3
  },
  "processing": {
    "averageTime": 2500,
    "successRate": 98.5
  }
}
```

## Error Responses

All endpoints may return error responses:

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

Common status codes:
- `400` - Bad Request (validation error)
- `401` - Unauthorized (invalid/missing token)
- `404` - Not Found
- `500` - Internal Server Error

## Rate Limiting

No rate limiting currently implemented. Production deployment should add rate limiting middleware.

## Pagination

List endpoints support pagination:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)

## Interactive Documentation

Full interactive API documentation available at:
```
http://localhost:3001/api/docs
```

Swagger UI allows you to test all endpoints directly from your browser.
