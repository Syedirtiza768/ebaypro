# AutoList AI - Dual Vertical Architecture

## Overview

AutoList AI now supports two specialized verticals for automated eBay listing generation:

1. **Thrift Clothes** - Used/vintage clothing with measurements and condition details
2. **Motor Parts** - eBay Motors parts with fitment/compatibility data

Each vertical has its own AI prompts, required fields, item specifics, and validation rules fetched dynamically from eBay Developer APIs.

---

## Architecture Components

### 1. Database Schema

#### New Enums
- **VerticalType**: `THRIFT_CLOTHES | MOTOR_PARTS`
- **EbayValidationStatus**: `PENDING | VALID | INVALID | ERROR`
- **ItemSpecificSource**: `EBAY_METADATA | AI | USER`

#### Updated Entities

**Batch Entity**
```typescript
{
  id: string;
  name: string;
  verticalType: VerticalType; // NEW: Routes to correct pipeline
  status: BatchStatus;
  // ... existing fields
}
```

**Listing Entity**
```typescript
{
  id: string;
  verticalType: VerticalType; // NEW: Tracks listing vertical
  ebayCategoryId: string;
  ebayValidationStatus: EbayValidationStatus; // NEW: eBay compliance status
  validationErrors: Record<string, any>; // NEW: Field-level errors
  // ... existing fields
}
```

**New Entities**

1. **ListingFitment** (for Motor Parts)
```typescript
{
  id: string;
  listingId: string;
  year: string;
  make: string;
  model: string;
  trim?: string;
  engine?: string;
  isVerified: boolean;
}
```

2. **ListingMeasurements** (for Thrift Clothes)
```typescript
{
  id: string;
  listingId: string;
  unit: 'INCHES' | 'CM';
  chest?: number;
  waist?: number;
  inseam?: number;
  sleeve?: number;
  // ... other measurements
}
```

3. **ListingSpecific** (updated)
```typescript
{
  id: string;
  listingId: string;
  name: string;
  value: string;
  isRequired: boolean;
  source: ItemSpecificSource; // NEW: Tracks origin of data
}
```

---

### 2. eBay API Integration

#### EbayMetadataService

**Purpose**: Fetch category-specific requirements from eBay Developer APIs

**Key Methods**:

```typescript
// Get all required/recommended item specifics for a category
async getCategoryMetadata(categoryId: string): Promise<EbayCategoryMetadata>

// Get fitment requirements for Motor Parts categories
async getFitmentRequirements(categoryId: string): Promise<any>

// Validate listing against eBay compliance rules
async validateListing(listing: any): Promise<EbayComplianceValidation>

// Suggest category based on product type
async suggestCategory(productType: string, attributes: Record<string, any>): Promise<string>
```

**eBay APIs Used**:
- Taxonomy API: `/commerce/taxonomy/v1/category_tree/0/get_item_aspects_for_category`
- Metadata API: Condition requirements, listing policies
- Compliance API: `/sell/compliance/v1/listing_violation/validate`
- Motors Compatibility API: Fitment schemas

---

### 3. Vertical-Specific Services

#### ThriftClothingService

**Location**: `apps/backend/src/modules/ai-processing/thrift-clothing.service.ts`

**Responsibilities**:
- Analyze clothing images with apparel-specific AI prompts
- Extract: brand, size, gender, material, color, pattern, style, fit
- Extract measurements: chest, waist, length, inseam, sleeve, etc.
- Detect defects: stains, tears, fading, pilling, missing buttons
- Map attributes to eBay clothing category item specifics
- Generate SEO-optimized titles for apparel
- Generate descriptions with measurements and condition details

**AI Prompt Focus**:
```
- Product Type (shirt, jeans, jacket, dress)
- Brand & Tags
- Size (tag size vs measured size)
- Material/Fabric composition
- Condition with thorough defect inspection
- Measurements in inches
```

**Key Methods**:
```typescript
async analyzeClothingImage(imageUrl: string): Promise<ClothingAttributes>
async generateClothingListing(listingId, attributes, ebayCategory)
generateClothingTitle(attributes): string
generateClothingDescription(attributes): string
```

#### MotorPartsService

**Location**: `apps/backend/src/modules/ai-processing/motor-parts.service.ts`

**Responsibilities**:
- Analyze auto part images with parts-specific AI prompts
- Extract: part type, brand, MPN, interchange numbers
- Extract compatibility: year/make/model/trim/engine
- Detect placement: front/rear/left/right
- Map attributes to eBay Motors category item specifics
- Generate fitment/compatibility tables
- Generate SEO-optimized titles for parts
- Generate descriptions with fitment and disclaimers

**AI Prompt Focus**:
```
- Part Type (alternator, bumper, headlight)
- OEM vs Aftermarket brand
- Manufacturer Part Number (MPN) from labels/castings
- Placement on vehicle
- Vehicle compatibility from packaging/labels
- Testing status
```

**Key Methods**:
```typescript
async analyzeMotorPartImage(imageUrl: string): Promise<MotorPartAttributes>
async generateMotorPartListing(listingId, attributes, ebayCategory)
generateMotorPartTitle(attributes): string
generateMotorPartDescription(attributes): string
```

---

### 4. Batch Processing Flow

#### Vertical Routing

**1. Batch Creation**
```typescript
POST /api/batches
{
  "name": "Winter Jackets Batch",
  "verticalType": "THRIFT_CLOTHES" // or "MOTOR_PARTS"
}
```

**2. Image Upload**
- Images inherit `verticalType` from parent batch
- Workers route to correct service based on `verticalType`

**3. Worker Processing**

```typescript
// ImageProcessorWorker routes based on batch.verticalType
if (batch.verticalType === VerticalType.THRIFT_CLOTHES) {
  await thriftClothingService.analyzeClothingImage(imageUrl);
} else if (batch.verticalType === VerticalType.MOTOR_PARTS) {
  await motorPartsService.analyzeMotorPartImage(imageUrl);
}
```

**4. eBay Metadata Fetch**
```typescript
// Get category-specific requirements
const ebayMetadata = await ebayMetadataService.getCategoryMetadata(categoryId);

// ebayMetadata contains:
// - requiredItemSpecifics: Array<{name, required, dataType, possibleValues}>
// - recommendedItemSpecifics
// - conditionRequirements
```

**5. Item Specifics Mapping**
```typescript
// Map AI-extracted attributes to eBay required fields
for (const requiredSpec of ebayMetadata.requiredItemSpecifics) {
  const value = getAttributeValue(attributes, requiredSpec.name);
  
  await listingSpecificRepo.save({
    listingId,
    name: requiredSpec.name,
    value,
    isRequired: true,
    source: ItemSpecificSource.AI
  });
}
```

**6. Validation**
```typescript
// Validate listing has all required fields
const validation = await ebayMetadataService.validateListing(listing);

if (!validation.valid) {
  listing.ebayValidationStatus = EbayValidationStatus.INVALID;
  listing.validationErrors = validation.errors;
} else {
  listing.ebayValidationStatus = EbayValidationStatus.VALID;
}
```

---

### 5. Frontend Integration

#### Batch Creation Page

**Location**: `apps/frontend/src/app/batches/new/page.tsx`

**Features**:
- Radio buttons or dropdown to select vertical type
- Different help text for THRIFT_CLOTHES vs MOTOR_PARTS
- Upload multiple images
- Optional hints (SKU prefixes, default brand, etc.)

```tsx
<select name="verticalType" required>
  <option value="THRIFT_CLOTHES">Thrift Clothes (Apparel)</option>
  <option value="MOTOR_PARTS">Motor Parts (Auto Parts)</option>
</select>
```

#### Listing Editor - Clothing

**Location**: `apps/frontend/src/app/listings/[id]/edit/clothing.tsx`

**Fields**:
- Title (with SEO suggestions)
- Condition selector
- Item specifics form (dynamically rendered from eBay metadata)
- Measurements block (chest, waist, length, inseam, sleeve, etc.)
- Flaws/defects textarea
- Pricing recommendation panel

#### Listing Editor - Motor Parts

**Location**: `apps/frontend/src/app/listings/[id]/edit/motor-parts.tsx`

**Fields**:
- Title
- Condition
- Item specifics (brand, MPN, placement, etc.)
- Compatibility table editor
  - Add/remove year/make/model rows
  - Bulk import from CSV
- Fitment warnings
- Pricing recommendation panel

---

### 6. CSV Export

#### Vertical-Specific Templates

**Thrift Clothes CSV Columns**:
```
Title, Description, Condition, Price, Category, Brand, Size, Size Type, 
Department, Color, Material, Pattern, Style, Fit, 
Chest, Waist, Length, Inseam, Sleeve, Defects
```

**Motor Parts CSV Columns**:
```
Title, Description, Condition, Price, Category, Brand, MPN, 
Other Part Number, Placement on Vehicle, OEM/Aftermarket,
Year, Make, Model, Trim, Engine, Fitment Notes
```

#### Implementation

```typescript
// CSVExportService
async exportBatch(batchId: string): Promise<string> {
  const batch = await batchRepo.findOne({ where: { id: batchId }, relations: ['listings'] });
  
  if (batch.verticalType === VerticalType.THRIFT_CLOTHES) {
    return this.exportClothingCSV(batch.listings);
  } else {
    return this.exportMotorPartsCSV(batch.listings);
  }
}
```

---

### 7. Validation & Compliance

#### Required Fields Tracking

**For each listing**:
1. Fetch eBay category metadata
2. Store required item specifics in database
3. Mark fields as `isRequired: true` with `source: EBAY_METADATA`
4. Validate all required fields are populated before export/publish

**UI Indicators**:
- Red asterisk (*) for required fields
- Error messages for missing required data
- Validation warnings panel

#### Compliance Validation

**Before Export/Publish**:
```typescript
const validation = await ebayMetadataService.validateListing(listing);

if (!validation.valid) {
  // Show field-level errors in UI
  return {
    canExport: false,
    errors: validation.errors.map(e => ({
      field: e.field,
      message: e.message,
      errorCode: e.errorCode
    }))
  };
}
```

---

### 8. Settings Pages

#### /settings/ebay

**Fields**:
- eBay App ID
- eBay Cert ID
- eBay Dev ID
- Environment (Sandbox/Production)
- Marketplace (EBAY_US, EBAY_UK, etc.)

#### /settings/clothing

**Fields**:
- Default measurement unit (INCHES/CM)
- Measurement templates (by clothing type)
- Default condition descriptions
- Defect keywords to auto-detect

#### /settings/motors

**Fields**:
- Fitment templates (common vehicle lists)
- Default disclaimers
- Auto-populate compatibility from VIN decoder
- OEM brand mappings

---

## Extension Pattern for New Verticals

To add a new vertical (e.g., Electronics, Books):

1. **Add to VerticalType enum**:
```typescript
export enum VerticalType {
  THRIFT_CLOTHES = 'THRIFT_CLOTHES',
  MOTOR_PARTS = 'MOTOR_PARTS',
  ELECTRONICS = 'ELECTRONICS', // NEW
}
```

2. **Create vertical service**:
```typescript
@Injectable()
export class ElectronicsService {
  async analyzeElectronicsImage(imageUrl: string): Promise<ElectronicsAttributes> {
    // Custom AI prompt for electronics
  }
  
  async generateElectronicsListing(...) {
    // Map to eBay Electronics category specifics
  }
}
```

3. **Update worker routing**:
```typescript
switch (batch.verticalType) {
  case VerticalType.THRIFT_CLOTHES:
    await thriftClothingService.analyzeClothingImage(imageUrl);
    break;
  case VerticalType.MOTOR_PARTS:
    await motorPartsService.analyzeMotorPartImage(imageUrl);
    break;
  case VerticalType.ELECTRONICS:
    await electronicsService.analyzeElectronicsImage(imageUrl);
    break;
}
```

4. **Create frontend editor component**:
```tsx
// apps/frontend/src/app/listings/[id]/edit/electronics.tsx
```

5. **Add CSV template**:
```typescript
async exportElectronicsCSV(listings: Listing[]): Promise<string> {
  // Electronics-specific columns
}
```

---

## Testing Strategy

### Unit Tests

**Vertical Services**:
- Test AI prompt generation
- Test attribute parsing
- Test item specifics mapping
- Test title/description generation

**eBay Metadata Service**:
- Mock eBay API responses
- Test category metadata parsing
- Test validation logic
- Test fitment data extraction

### Integration Tests

**End-to-End Flow**:
1. Create batch with `verticalType`
2. Upload image
3. Verify worker routes to correct service
4. Verify eBay metadata is fetched
5. Verify all required fields are populated
6. Verify validation passes
7. Verify CSV export has correct columns

### Manual Testing

**Thrift Clothes**:
- Upload various clothing types (shirts, jeans, dresses, jackets)
- Verify measurements are extracted
- Verify defects are detected
- Verify size/brand mapping works

**Motor Parts**:
- Upload various parts (bumpers, alternators, headlights)
- Verify MPN extraction from images
- Verify compatibility is parsed from labels
- Verify placement is detected

---

## Deployment Notes

### Environment Variables

Add to `.env`:
```bash
# eBay Developer Credentials
EBAY_APP_ID=your-app-id
EBAY_CERT_ID=your-cert-id
EBAY_DEV_ID=your-dev-id
EBAY_ENVIRONMENT=SANDBOX # or PRODUCTION
EBAY_MARKETPLACE=EBAY_US
```

### Database Migration

Run migration to add new columns:
```bash
npm run migration:generate -- AddVerticalTypeSupport
npm run migration:run
```

### Production Checklist

- [ ] Set `synchronize: false` in TypeORM config
- [ ] Run all migrations
- [ ] Test eBay API credentials
- [ ] Verify OAuth token refresh works
- [ ] Test validation for both verticals
- [ ] Monitor eBay API rate limits
- [ ] Set up error alerting for missing required fields

---

## API Endpoints Summary

### Batches
```
POST   /api/batches                    # Create batch with verticalType
GET    /api/batches                    # List user batches
GET    /api/batches/:id                # Get batch details
GET    /api/batches/:id/progress       # Get processing status
POST   /api/batches/:id/retry          # Retry failed images
```

### Listings
```
GET    /api/listings/batch/:batchId    # Get listings for batch
GET    /api/listings/:id               # Get listing details
PUT    /api/listings/:id               # Update listing
POST   /api/listings/:id/approve       # Approve listing
POST   /api/listings/:id/validate      # Validate against eBay rules
```

### eBay Integration
```
GET    /api/ebay/categories/suggest    # Suggest category from product type
GET    /api/ebay/categories/:id/metadata  # Get category requirements
POST   /api/ebay/validate              # Validate listing compliance
```

### CSV Export
```
POST   /api/csv-export/batch/:batchId  # Export batch to eBay CSV
```

---

## Future Enhancements

1. **Auto-Detection**: AI classifier to detect vertical from image (clothing vs parts)
2. **VIN Decoder Integration**: Auto-fill compatibility from VIN for motor parts
3. **Size Chart Integration**: Suggest measured size based on tag size for clothing
4. **Pricing Intelligence**: Use eBay Terapeak/sold listings API for better pricing
5. **Multi-Category**: Support listings that span multiple eBay categories
6. **Bulk Editing**: Edit item specifics across multiple listings at once
7. **Templates**: Save category/vertical templates for faster listing creation

---

## Support & Documentation

- **eBay Developer Portal**: https://developer.ebay.com/
- **Taxonomy API Docs**: https://developer.ebay.com/api-docs/commerce/taxonomy/overview.html
- **Compliance API Docs**: https://developer.ebay.com/api-docs/sell/compliance/overview.html
- **Motors Compatibility**: https://developer.ebay.com/api-docs/sell/metadata/overview.html

---

**Last Updated**: December 5, 2025
**Version**: 2.0.0 (Dual Vertical Support)
