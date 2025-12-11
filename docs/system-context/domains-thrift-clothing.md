# Thrift Clothing Domain - eBay Pro

> **Vertical**: THRIFT_CLOTHES  
> **Purpose**: Used/vintage clothing listings with measurements and condition details  
> **Last Updated**: December 7, 2025

---

## Domain Overview

The Thrift Clothing domain handles the complete lifecycle of used/vintage clothing listings for eBay. It supports 30+ clothing-specific fields including brand identification, size detection, detailed measurements, condition assessment, and material/style classification.

---

## Business Rules

### Product Scope
- **In Scope**: Used clothing, vintage apparel, thrift finds, pre-owned fashion
- **Out of Scope**: New with tags (NWT), wholesale lots, fabric/patterns, costumes (separate category)

### Data Quality Requirements
1. **Never fabricate measurements**: If AI cannot detect a measurement, return `null`
2. **Condition honesty**: Always disclose defects, wear, and damage
3. **Size accuracy**: Use brand-specific sizing when available
4. **Photo requirements**: Minimum 1 full-view image, recommended 3-5 images
5. **Measurement units**: Imperial (inches) for US marketplace, metric optional

### eBay Compliance
- Must include `Condition` (NEW, LIKE_NEW, USED_EXCELLENT, USED_GOOD, USED_ACCEPTABLE, FOR_PARTS)
- Required item specifics: Brand, Size, Color, Department, Style
- Recommended: Material, Pattern, Season, Occasion
- Must disclose known defects in condition description

---

## Core Entities & Data Model

### Listing Entity (Clothing-Specific Fields)

**Identity & Category** (5 fields):
- `brand`: String (e.g., "Nike", "Levi's", "Vintage Unknown")
- `productType`: String (e.g., "T-Shirt", "Jeans", "Dress", "Jacket")
- `department`: Enum (Men, Women, Unisex, Kids, Baby)
- `sizeType`: Enum (Regular, Petite, Plus, Big & Tall, Maternity)
- `size`: String (e.g., "M", "32x34", "8", "L/XL")

**Material & Style** (4 fields):
- `color`: String (primary color, e.g., "Blue", "Black", "Multicolor")
- `material`: String (e.g., "100% Cotton", "Polyester Blend", "Denim")
- `style`: String (e.g., "Casual", "Formal", "Athletic", "Vintage")
- `pattern`: String (e.g., "Solid", "Striped", "Floral", "Plaid")

**Use & Occasion** (3 fields):
- `season`: String (e.g., "All Season", "Summer", "Winter", "Fall/Spring")
- `occasion`: String (e.g., "Everyday", "Work", "Party", "Sports")
- `vintage`: Boolean (true if pre-1990s or vintage style)

**Measurements** (8 fields, all in inches):
- `chest`: Number (pit-to-pit × 2 or across chest)
- `waist`: Number (across waist or waistband)
- `hips`: Number (across hips)
- `inseam`: Number (inside leg seam)
- `length`: Number (total garment length)
- `sleeveLength`: Number (shoulder to cuff)
- `shoulderWidth`: Number (seam to seam)
- `rise`: Number (crotch to waistband for pants)

**Condition** (3 fields):
- `condition`: Enum (NEW, LIKE_NEW, USED_EXCELLENT, USED_GOOD, USED_ACCEPTABLE, FOR_PARTS)
- `conditionDescription`: Text (detailed condition notes)
- `defects`: Array<String> (list of specific flaws: "Small stain on sleeve", "Missing button", etc.)

**JSONB Storage** (`clothingMeasurements` column):
```json
{
  "chest": 22.5,
  "waist": 18.0,
  "inseam": 32.0,
  "length": 28.0,
  "sleeveLength": 24.5,
  "shoulderWidth": 17.0,
  "rise": null,
  "hips": null,
  "measurementNotes": "Measurements taken flat across",
  "fitNotes": "Runs small, fits like a Medium"
}
```

---

## AI Processing Pipeline

### OpenAI Prompt Strategy

**System Prompt** (`apps/backend/src/modules/ai-processing/prompts/thrift-clothing-prompt.ts`):

The AI is instructed to:
1. Identify clothing type from image
2. Extract brand from tags, labels, or packaging
3. Detect size from size tags (be conservative if unclear)
4. Determine department/gender from style and fit
5. Identify primary color and pattern
6. Detect material from fabric labels (if visible)
7. Assess condition from visible wear, stains, damage
8. Extract measurements if measuring tape visible in image (rare)
9. Suggest style, season, occasion based on garment type
10. Return confidence scores for each field

**Conservative Extraction Rules**:
- If no brand visible: `"Unknown"` or `"Unbranded"`
- If size tag unclear: Return `null`, not a guess
- Measurements: Only extract if tape measure clearly visible in photo
- Defects: List all visible flaws, even minor ones

**Structured Output** (JSON):
```json
{
  "title": "Vintage Levi's 501 Jeans Blue Denim Size 32x34",
  "description": "Classic Levi's 501 jeans in excellent condition...",
  "category": "Men's Jeans",
  "condition": {
    "label": "Used - Excellent",
    "condition_id": "3000",
    "description": "Light wear, no visible defects"
  },
  "brand": "Levi's",
  "productType": "Jeans",
  "department": "Men",
  "sizeType": "Regular",
  "size": "32x34",
  "color": "Blue",
  "material": "100% Cotton Denim",
  "style": "Casual",
  "pattern": "Solid",
  "season": "All Season",
  "occasion": "Everyday",
  "vintage": false,
  "measurements": {
    "waist": 16.5,
    "inseam": 34.0,
    "length": 42.0,
    "rise": 11.5
  },
  "defects": [],
  "extraItemSpecifics": [
    { "key": "Rise", "value": "Mid Rise" },
    { "key": "Fit", "value": "Regular Fit" },
    { "key": "Wash", "value": "Medium Wash" }
  ],
  "price": 35.00,
  "quantity": 1,
  "confidence": {
    "brand": "high",
    "size": "high",
    "measurements": "low",
    "condition": "medium"
  }
}
```

---

## Frontend Components

### ThriftClothingItemForm

**Location**: `apps/frontend/src/components/batch-listings/ThriftClothingItemForm.tsx`

**Sections** (8 total):

1. **Core Listing**
   - Title (max 80 chars)
   - Description (rich text)
   - Price (USD)
   - Quantity

2. **Identity & Category**
   - Brand (text input with suggestions)
   - Product Type (dropdown: T-Shirt, Jeans, Dress, etc.)
   - Department (radio: Men, Women, Unisex, Kids)

3. **Size & Fit**
   - Size Type (dropdown: Regular, Petite, Plus, etc.)
   - Size (text input: "M", "32x34", etc.)

4. **Material & Style**
   - Color (text input with color picker)
   - Material (text input)
   - Style (dropdown)
   - Pattern (dropdown)

5. **Use & Occasion**
   - Season (dropdown)
   - Occasion (dropdown)
   - Vintage (checkbox)

6. **Measurements** (8 inputs, all optional)
   - Chest, Waist, Hips, Inseam, Length, Sleeve Length, Shoulder Width, Rise
   - Each with inch suffix and decimal support

7. **Condition**
   - `ConditionSelector` component (dropdown with eBay conditions)
   - Condition description (textarea)
   - `DefectsInput` component (list manager for defects)

8. **Extra Item Specifics**
   - `ExtraItemSpecificsEditor` component (key/value pairs)
   - Add custom eBay aspects (Fit Type, Rise, Wash, etc.)

**Validation**:
- Title required (max 80 chars)
- Price required (> 0)
- Brand recommended
- Size recommended
- At least 1 image required

---

## Backend Services

### thrift-clothing.service.ts

**Location**: `apps/backend/src/modules/ai-processing/thrift-clothing.service.ts`

**Responsibilities**:
1. Receive array of base64-encoded images
2. Call OpenAI Vision API with thrift clothing prompt
3. Parse structured JSON response
4. Validate response against Zod schema
5. Return array of `ThriftClothingItem` objects

**Methods**:
- `analyzeClothingBatch(images: string[]): Promise<ThriftClothingItem[]>`
- `extractMeasurements(imageData: string): Promise<Measurements | null>`
- `detectBrand(imageData: string): Promise<string | null>`
- `assessCondition(imageData: string): Promise<Condition>`

**Error Handling**:
- OpenAI rate limits: Retry with exponential backoff (3 attempts)
- Invalid JSON: Log error, return partial data with warning
- Missing images: Throw validation error

---

## eBay Integration

### Category Mapping

**Common Clothing Categories** (eBay Category IDs):
- Men's T-Shirts: `185100`
- Men's Jeans: `11483`
- Women's Dresses: `63861`
- Women's Tops: `53159`
- Kids Clothing: `171146`
- Vintage Clothing: `175759`

**Category Selection Strategy**:
1. AI suggests category based on product type + department
2. Backend validates category exists in eBay Taxonomy API
3. User can override category in frontend form
4. Category determines required item specifics

### Required Item Specifics (Clothing)

**Universal**:
- Brand
- Size
- Color
- Department (Men/Women/Unisex)

**Category-Specific**:
- **Jeans**: Inseam, Rise, Fit Type, Wash
- **Dresses**: Sleeve Length, Neckline, Dress Length, Occasion
- **T-Shirts**: Sleeve Length, Neckline, Fit Type
- **Shoes**: US Shoe Size, Width, Style, Occasion

**Fetched Dynamically**:
- Backend calls `ebay-metadata.service.ts` → `getClothingRequirements(categoryId)`
- Returns required/recommended aspects for category
- Frontend displays dynamic form fields based on category

---

## User Workflows

### 1. Upload & Analyze Clothing Batch

**Steps**:
1. User navigates to `/ai-listings/batch`
2. Selects "Thrift Clothing" vertical type
3. Uploads 1-100 images via drag-and-drop
4. Clicks "Analyze with AI"
5. Frontend sends images to `/api/ai/batch-listings/v2/analyze`
6. Backend routes to `thrift-clothing.service`
7. Service calls OpenAI Vision API (30-60s per batch)
8. Returns array of extracted clothing items
9. Frontend renders `ThriftClothingItemForm` for each item

**User Actions**:
- Review AI-extracted data
- Edit any incorrect fields (brand, size, measurements)
- Add missing measurements manually
- Add defects to condition description
- Save all listings to database (TODO: implement save endpoint)

### 2. Edit Individual Clothing Listing

**Steps**:
1. User navigates to `/listings/:id`
2. Backend loads listing with `verticalType = THRIFT_CLOTHES`
3. Frontend renders `ThriftClothingItemForm` (pre-filled)
4. User edits fields
5. User saves → `PATCH /api/listings/:id`
6. Backend validates data
7. Backend updates listing in database
8. Frontend shows success message

### 3. Export Clothing Listings to CSV

**Steps**:
1. User selects multiple clothing listings
2. Clicks "Export to CSV"
3. Backend generates CSV with clothing-specific columns:
   - Title, Description, Category, Brand, Size, Color, Material
   - Measurements (Chest, Waist, Inseam, Length)
   - Condition, Defects
   - Item Specifics (dynamic based on category)
4. User downloads CSV
5. User uploads CSV to eBay File Exchange

---

## Measurement Standards

### How to Measure (Instructions for Sellers)

**Tops (Shirts, Blouses, Jackets)**:
- **Chest**: Lay flat, measure armpit to armpit, multiply by 2
- **Length**: Measure from highest shoulder point to hem
- **Sleeve Length**: Measure from shoulder seam to cuff
- **Shoulder Width**: Measure seam to seam across shoulders

**Bottoms (Jeans, Pants, Skirts)**:
- **Waist**: Lay flat, measure across waistband, multiply by 2
- **Inseam**: Measure from crotch seam to hem
- **Rise**: Measure from crotch seam to top of waistband
- **Hips**: Measure widest part below waist, multiply by 2

**Dresses**:
- **Bust**: Armpit to armpit × 2
- **Waist**: Narrowest part × 2
- **Hips**: Widest part × 2
- **Length**: Shoulder to hem

### Measurement Validation Rules

- All measurements in inches (imperial) for EBAY_US
- Allow decimals (e.g., 22.5")
- Min value: 1.0", Max value: 100.0"
- Negative values rejected
- Frontend shows measurement diagram (future enhancement)

---

## Common Challenges & Solutions

### Challenge 1: AI Cannot Detect Brand
**Solution**: 
- AI returns `"Unknown"` or `"Unbranded"`
- User must manually enter brand from physical tag
- Future: OCR enhancement for better tag reading

### Challenge 2: Size Tag Unclear or Missing
**Solution**:
- AI returns `null` for size
- User measures garment and compares to size chart
- User enters estimated size with note in description

### Challenge 3: Measurements Not Visible in Photo
**Solution**:
- AI returns `null` for all measurements
- User must measure garment manually
- Frontend provides measurement instructions/diagram

### Challenge 4: Defects Not Visible in Photo
**Solution**:
- AI can only detect visible defects (stains, holes, tears)
- User inspects garment physically and adds defects manually
- Always err on side of over-disclosure for buyer trust

### Challenge 5: Vintage Classification Ambiguous
**Solution**:
- AI marks `vintage: false` unless clear indicators (style, labels, wear)
- User overrides if item is genuinely vintage (pre-1990s)
- Add "Vintage" to title/description for better discoverability

---

## Performance Metrics

### AI Accuracy (Target vs Actual)
| Field | Target Accuracy | Current Accuracy | Notes |
|-------|----------------|------------------|-------|
| Brand | 85% | ~70% | Struggles with small/obscure brands |
| Size | 90% | ~80% | Unclear tags cause issues |
| Color | 95% | ~90% | Good for primary colors |
| Product Type | 90% | ~85% | Confuses similar items (blouse vs shirt) |
| Condition | 70% | ~60% | Conservative, users upgrade condition |
| Measurements | 20% | ~10% | Rarely visible in photos |
| Defects | 50% | ~40% | Only detects obvious flaws |

**Improvement Roadmap**:
1. Fine-tune prompt with more examples (few-shot learning)
2. Add OCR for better tag reading
3. Request users to include measurement photos
4. Multi-image analysis (front, back, tag, measurement)

---

## Future Enhancements

### Short-term [Q1 2026]
- Measurement diagram overlays on frontend
- Size chart integration (auto-convert between size systems)
- Brand autocomplete with popular brands
- Defect detection model (fine-tuned on clothing flaws)

### Medium-term [Q2 2026]
- Multi-image analysis (combine front/back/tag photos)
- OCR for tag reading (brand, size, material, care labels)
- Condition grading AI (trained on eBay condition standards)
- Price suggestion based on brand + condition + market research

### Long-term [2026+]
- Computer vision for fabric type detection
- 3D garment rendering from photos
- Virtual try-on integration
- Automated crossposting to Poshmark, Mercari, Depop

---

## Quick Reference

### Key Files
| Component | File Path |
|-----------|-----------|
| AI Service | `apps/backend/src/modules/ai-processing/thrift-clothing.service.ts` |
| AI Prompt | `apps/backend/src/modules/ai-processing/prompts/thrift-clothing-prompt.ts` |
| Frontend Form | `apps/frontend/src/components/batch-listings/ThriftClothingItemForm.tsx` |
| Types (Backend) | `apps/backend/src/modules/ai-processing/types/thrift-clothing-batch.types.ts` |
| Types (Frontend) | `apps/frontend/src/lib/types/thrift-clothing-batch.ts` |

### API Endpoints
- `POST /api/ai/batch-listings/v2/analyze` - Analyze clothing batch (body: `{ batchType: 'THRIFT_CLOTHING', images: [...] }`)

### Database Queries
```sql
-- Get all clothing listings
SELECT * FROM listings WHERE verticalType = 'THRIFT_CLOTHES';

-- Get listings with measurements
SELECT * FROM listings 
WHERE verticalType = 'THRIFT_CLOTHES' 
AND clothingMeasurements IS NOT NULL;

-- Get listings by brand
SELECT * FROM listings 
WHERE verticalType = 'THRIFT_CLOTHES' 
AND brand ILIKE '%Levi%';
```

---

**Related Domains**: See [domains-motor-parts.md](./domains-motor-parts.md)  
**Backend Details**: See [backend.md](./backend.md)  
**Frontend Details**: See [frontend.md](./frontend.md)
