# Motor Parts Domain - eBay Pro

> **Vertical**: MOTOR_PARTS  
> **Purpose**: eBay Motors parts listings with fitment data and compatibility  
> **Last Updated**: December 7, 2025

---

## Domain Overview

The Motor Parts domain handles automotive parts listings for eBay Motors. It supports 25+ parts-specific fields including manufacturer part numbers (MPN), OEM/interchange numbers, vehicle compatibility tables, fitment data, and technical specifications critical for eBay Motors compliance.

---

## Business Rules

### Product Scope
- **In Scope**: Aftermarket parts, OEM parts, used parts, performance parts, vintage auto parts
- **Out of Scope**: Complete vehicles, motorcycles (separate category), boats/marine (separate)

### Data Quality Requirements
1. **MPN is critical**: Manufacturer Part Number must be accurate or marked "Does Not Apply"
2. **Never fabricate fitment**: If compatibility unknown, mark as "Universal" or "Contact Seller"
3. **OEM accuracy**: Only list OE numbers if visible on part or packaging
4. **Condition honesty**: Disclose all damage, wear, core charges
5. **Photo requirements**: Minimum 2 images (full part + part number label)

### eBay Motors Compliance
- **Required Fields**: MPN, Brand, Part Type, Condition
- **Fitment Required**: Explicit fitment (Year/Make/Model) OR marked as "Universal Fitment"
- **Item Specifics**: Placement on Vehicle (Front/Rear/Left/Right)
- **Compatibility Table**: Required for non-universal parts (max 1000 vehicle entries)
- **Interchange Numbers**: Recommended for better discoverability

---

## Core Entities & Data Model

### Listing Entity (Motor Parts-Specific Fields)

**Identifiers** (4 fields):
- `brand`: String (e.g., "Moog", "ACDelco", "OEM")
- `manufacturerPartNumber` (MPN): String (CRITICAL, e.g., "K80037")
- `oeOemPartNumbers`: String (comma-separated OE numbers, e.g., "88944483, 15825339")
- `interchangePartNumbers`: String (comma-separated compatible part numbers)

**Part Details** (2 fields):
- `partType`: String (e.g., "Control Arm", "Alternator", "Brake Pad Set")
- `placementOnVehicle`: Enum (FRONT, REAR, LEFT, RIGHT, FRONT_LEFT, FRONT_RIGHT, REAR_LEFT, REAR_RIGHT, UPPER, LOWER, FRONT_UPPER, etc.)

**Technical Specs** (3 fields):
- `material`: String (e.g., "Steel", "Aluminum", "Cast Iron")
- `finish`: String (e.g., "Powder Coated", "Chrome", "Painted")
- `color`: String (e.g., "Black", "Silver", "Red")

**Specifications** (7 fields):
- `warranty`: String (e.g., "No Warranty", "30 Days", "1 Year", "Lifetime")
- `performancePart`: Boolean (true for performance/racing parts)
- `universalFitment`: Boolean (true if fits multiple vehicles without modification)
- `vintagePart`: Boolean (true for pre-1980s parts)
- `classicPart`: Boolean (true for classic car parts)
- `hazmat`: Boolean (true for hazardous materials - fluids, batteries)
- `coreCharge`: Number (deposit for rebuildable parts like alternators)

**Compliance** (2 fields):
- `epaWarnings`: String (EPA compliance warnings)
- `prop65Warnings`: String (California Prop 65 warnings)

**JSONB Storage** (`compatibleVehicles` column):
```json
{
  "isUniversal": false,
  "fitmentType": "explicit_fitment",
  "vehicles": [
    {
      "year": "2015",
      "make": "Chevrolet",
      "model": "Silverado 1500",
      "trim": "LT",
      "engine": "5.3L V8",
      "notes": "With 4WD"
    },
    {
      "year": "2016",
      "make": "Chevrolet",
      "model": "Silverado 1500",
      "trim": "LT",
      "engine": "5.3L V8",
      "notes": "With 4WD"
    }
  ]
}
```

---

## ListingFitment Entity

**Purpose**: Normalized vehicle compatibility data for motor parts listings.

**Schema** (`listing-fitment.entity.ts`):
```typescript
{
  id: string;
  listingId: string;
  year: number;          // e.g., 2015
  make: string;          // e.g., "Chevrolet"
  model: string;         // e.g., "Silverado 1500"
  trim: string;          // e.g., "LT", "LS", "High Country"
  engine: string;        // e.g., "5.3L V8", "3.6L V6"
  submodel: string;      // e.g., "Crew Cab", "Extended Cab"
  driveType: string;     // e.g., "4WD", "RWD", "AWD"
  bodyType: string;      // e.g., "Pickup", "SUV"
  fitmentNotes: string;  // e.g., "With factory tow package"
  createdAt: Date;
}
```

**Relations**:
- `listing` (ManyToOne): Parent listing

**Usage**:
- Store one row per compatible vehicle
- Bulk insert when user adds compatibility table
- Used for CSV export and eBay compatibility API

---

## AI Processing Pipeline

### OpenAI Prompt Strategy

**System Prompt** (`apps/backend/src/modules/ai-processing/prompts/motor-parts-prompt.ts`):

The AI is instructed to:
1. Identify part type from image (control arm, alternator, etc.)
2. Extract MPN from part label, packaging, or visible stampings
3. Extract brand from labels or packaging
4. Detect OEM/OE numbers from packaging or part
5. Identify placement (front/rear, left/right, upper/lower)
6. Detect material and finish from visual inspection
7. Assess condition (new, used, for parts)
8. Determine if universal or vehicle-specific
9. Extract visible compatibility info (if on packaging)
10. Return confidence scores for critical fields (MPN, brand)

**Conservative Extraction Rules**:
- **MPN**: Only extract if clearly visible; never guess
- **OEM Numbers**: Only if on packaging or label
- **Fitment**: Return `"unknown"` if not visible on packaging
- **Universal Parts**: Only mark universal if explicitly stated or obvious (spark plugs, filters)

**Structured Output** (JSON):
```json
{
  "title": "Front Lower Control Arm Moog K80037 for Chevy Silverado 2007-2013",
  "description": "Moog K80037 front lower control arm with ball joint...",
  "category": "Suspension & Steering",
  "condition": {
    "label": "New",
    "condition_id": "1000",
    "description": "Brand new in box, never installed"
  },
  "brand": "Moog",
  "manufacturerPartNumber": "K80037",
  "oeOemPartNumbers": ["88944483", "15825339"],
  "interchangePartNumbers": ["K80036", "RK80037"],
  "partType": "Control Arm",
  "placementOnVehicle": "Front Lower",
  "material": "Steel",
  "finish": "Powder Coated",
  "color": "Black",
  "warranty": "Lifetime Limited Warranty",
  "performancePart": false,
  "universalFitment": false,
  "vintagePart": false,
  "classicPart": false,
  "hazmat": false,
  "fitment": {
    "isUniversal": false,
    "fitmentType": "explicit_fitment",
    "vehicles": [
      {
        "yearFrom": 2007,
        "yearTo": 2013,
        "make": "Chevrolet",
        "model": "Silverado 1500",
        "trim": null,
        "engine": "All Engines",
        "notes": "With 4WD or AWD"
      },
      {
        "yearFrom": 2007,
        "yearTo": 2013,
        "make": "GMC",
        "model": "Sierra 1500",
        "trim": null,
        "engine": "All Engines",
        "notes": "With 4WD or AWD"
      }
    ]
  },
  "extraItemSpecifics": [
    { "key": "Greasable", "value": "Yes" },
    { "key": "Includes Ball Joint", "value": "Yes" },
    { "key": "Country of Manufacture", "value": "USA" }
  ],
  "price": 89.99,
  "quantity": 1,
  "confidence": {
    "mpn": "high",
    "brand": "high",
    "fitment": "medium",
    "oemNumbers": "high"
  }
}
```

---

## Frontend Components

### MotorPartItemForm

**Location**: `apps/frontend/src/components/batch-listings/MotorPartItemForm.tsx`

**Sections** (7 total):

1. **Core Listing**
   - Title (max 80 chars)
   - Description (rich text)
   - Price (USD)
   - Quantity

2. **Identifiers**
   - Brand (text input with autocomplete)
   - Manufacturer Part Number (MPN) - CRITICAL field
   - OE/OEM Part Numbers (comma-separated)
   - Interchange Part Numbers (comma-separated)

3. **Part Details**
   - Part Type (dropdown: Control Arm, Alternator, Brake Pads, etc.)
   - Placement on Vehicle (dropdown: Front, Rear, Left, Right, combinations)

4. **Technical Specs**
   - Material (text input)
   - Finish (dropdown)
   - Color (text input)

5. **Specifications**
   - Warranty (dropdown: No Warranty, 30 Days, 1 Year, Lifetime)
   - Performance Part (checkbox)
   - Universal Fitment (checkbox)
   - Vintage Part (checkbox)
   - Classic Car Part (checkbox)
   - Hazmat (checkbox)
   - Core Charge (number input, USD)

6. **Vehicle Compatibility**
   - `CompatibilityEditor` component (complex table)
   - Columns: Year (From/To), Make, Model, Trim, Engine, Notes
   - Add/remove rows
   - Bulk import from CSV (future)
   - Validate against eBay compatibility API (future)

7. **Extra Item Specifics**
   - `ExtraItemSpecificsEditor` component (key/value pairs)
   - Add custom eBay aspects (Greasable, Includes Hardware, etc.)

**Validation**:
- Title required (max 80 chars)
- Price required (> 0)
- MPN required OR "Does Not Apply"
- Brand required
- Part Type required
- Fitment: Either `universalFitment = true` OR at least 1 vehicle entry

---

### CompatibilityEditor Component

**Location**: `apps/frontend/src/components/batch-listings/CompatibilityEditor.tsx`

**Features**:
- Dynamic table with add/remove rows
- Year range support (yearFrom/yearTo or exact year)
- Make/Model dropdowns (future: eBay API integration for suggestions)
- Trim, Engine, Submodel text inputs
- Notes field for special fitment conditions
- Validation:
  - Year range: 1900-2026
  - Make/Model required per row
  - Duplicate detection (same year/make/model)

**Data Structure**:
```typescript
interface CompatibilityVehicle {
  yearFrom?: number;
  yearTo?: number;
  yearExact?: number;
  make: string;
  model: string;
  trim?: string;
  engine?: string;
  submodel?: string;
  driveType?: string;  // 4WD, RWD, AWD
  bodyType?: string;   // Pickup, SUV, Sedan
  notes?: string;
}
```

---

## Backend Services

### motor-parts.service.ts

**Location**: `apps/backend/src/modules/ai-processing/motor-parts.service.ts`

**Responsibilities**:
1. Receive array of base64-encoded images
2. Call OpenAI Vision API with motor parts prompt
3. Parse structured JSON response with fitment data
4. Validate MPN format (alphanumeric, hyphens allowed)
5. Validate fitment data (year ranges, make/model)
6. Return array of `MotorPartItem` objects

**Methods**:
- `analyzeMotorPartsBatch(images: string[]): Promise<MotorPartItem[]>`
- `extractMPN(imageData: string): Promise<string | null>`
- `extractOEMNumbers(imageData: string): Promise<string[]>`
- `detectFitment(imageData: string): Promise<FitmentData>`
- `validateMPN(mpn: string): boolean`

**MPN Validation Rules**:
- Alphanumeric + hyphens only
- Min 3 chars, max 40 chars
- No special characters except hyphen
- Case-insensitive

---

## eBay Motors Integration

### eBay Compatibility API

**Purpose**: Validate vehicle compatibility against eBay's vehicle database

**Workflow**:
1. User enters year/make/model in `CompatibilityEditor`
2. Frontend calls backend validation endpoint (future)
3. Backend calls eBay GetCompatibilityProperties API
4. eBay returns valid make/model/trim/engine options for year
5. Backend validates user input against eBay data
6. Return validation status (valid/invalid/warning)

**eBay API Methods**:
- `GetCompatibilityProperties`: Get valid properties for category
- `GetCompatibilityPropertyValues`: Get valid values for property (e.g., makes for year)

**Caching Strategy**:
- Cache year/make/model combinations for 30 days
- Reduces API calls to eBay

---

### Required Item Specifics (Motor Parts)

**Universal**:
- Brand
- Manufacturer Part Number (MPN)
- Part Type
- Condition

**Category-Specific**:
- **Suspension**: Placement on Vehicle, Greasable, Includes Ball Joint
- **Brakes**: Front/Rear, Rotor Diameter, Pad Material
- **Engine**: Cylinder Count, Valve Configuration, Fuel Type
- **Electrical**: Voltage, Amperage, Connector Type

**Fetched Dynamically**:
- Backend calls `ebay-metadata.service.ts` → `getMotorsRequirements(categoryId)`
- Returns required/recommended aspects for Motors category
- Frontend displays dynamic form fields

---

## User Workflows

### 1. Upload & Analyze Motor Parts Batch

**Steps**:
1. User navigates to `/ai-listings/batch`
2. Selects "Motor Parts" vertical type
3. Uploads 1-100 images (photos of parts + packaging)
4. Clicks "Analyze with AI"
5. Frontend sends images to `/api/ai/batch-listings/v2/analyze`
6. Backend routes to `motor-parts.service`
7. Service calls OpenAI Vision API (30-60s per batch)
8. Returns array of extracted motor parts
9. Frontend renders `MotorPartItemForm` for each part

**User Actions**:
- Review AI-extracted MPN (verify against physical part)
- Add missing OEM/interchange numbers
- Complete vehicle compatibility table
- Add item specifics (greasable, includes hardware, etc.)
- Save all listings to database (TODO: implement save endpoint)

### 2. Add Vehicle Compatibility

**Steps**:
1. User opens `MotorPartItemForm`
2. Scrolls to "Vehicle Compatibility" section
3. If universal: Checks "Universal Fitment" checkbox → Done
4. If explicit fitment:
   - Clicks "Add Vehicle"
   - Enters year (or year range)
   - Selects make from dropdown (future: eBay API suggestions)
   - Selects model
   - Optionally: trim, engine, notes
   - Clicks "Add" → Row added to table
   - Repeats for all compatible vehicles
5. Saves listing → Compatibility data stored in JSONB + `ListingFitment` table

### 3. Export Motor Parts Listings to CSV

**Steps**:
1. User selects multiple motor parts listings
2. Clicks "Export to CSV"
3. Backend generates CSV with Motors-specific columns:
   - Title, Description, Category, Brand, MPN, OEM Numbers
   - Part Type, Placement, Material, Finish
   - Warranty, Condition
   - Fitment (Year, Make, Model, Trim, Engine) - 1 row per vehicle
4. User downloads CSV
5. User uploads CSV to eBay File Exchange (Motors format)

---

## Fitment Data Standards

### eBay Motors Fitment Format

**CSV Format** (eBay File Exchange):
```csv
Title,MPN,Brand,Fitment:Year,Fitment:Make,Fitment:Model,Fitment:Trim,Fitment:Engine
"Front Lower Control Arm","K80037","Moog","2007","Chevrolet","Silverado 1500","LT","5.3L V8"
"Front Lower Control Arm","K80037","Moog","2008","Chevrolet","Silverado 1500","LT","5.3L V8"
...
```

**Note**: Each vehicle compatibility = separate CSV row (same part, different vehicle)

### Year Range Expansion

**Input**: yearFrom=2007, yearTo=2010, make="Chevrolet", model="Silverado 1500"

**Expanded Output** (4 rows):
- 2007, Chevrolet, Silverado 1500
- 2008, Chevrolet, Silverado 1500
- 2009, Chevrolet, Silverado 1500
- 2010, Chevrolet, Silverado 1500

**Implementation**: `csv-export.service.ts` → `expandYearRanges(fitment[])`

---

## Common Challenges & Solutions

### Challenge 1: MPN Not Visible in Photo
**Solution**:
- AI returns `null` for MPN
- User must inspect physical part for stampings/labels
- If no MPN exists: User enters "Does Not Apply" (eBay allows this)

### Challenge 2: Fitment Unknown
**Solution**:
- AI returns `fitmentType: "unknown"`
- Options:
  1. User marks as "Universal Fitment" (if truly universal)
  2. User researches fitment via Google, part number lookup
  3. User contacts manufacturer or uses online part catalogs
  4. User lists as "Contact Seller for Fitment" (not recommended)

### Challenge 3: Multiple OEM Numbers
**Solution**:
- Store all OEM numbers comma-separated in `oeOemPartNumbers` field
- Display as chips/tags in frontend
- Include all in CSV export for better search discoverability

### Challenge 4: Complex Fitment Conditions
**Solution**:
- Use `notes` field in compatibility table
- Examples: "With factory tow package", "Excluding hybrid models", "For vehicles built after 03/2015"
- eBay displays notes to buyers

### Challenge 5: Performance vs Standard Parts
**Solution**:
- AI attempts to detect performance parts (keywords: "performance", "racing", "upgraded")
- User must verify and check `performancePart` checkbox
- Affects eBay category (list in Performance Parts category for better visibility)

---

## Performance Metrics

### AI Accuracy (Target vs Actual)
| Field | Target Accuracy | Current Accuracy | Notes |
|-------|----------------|------------------|-------|
| MPN | 90% | ~75% | Small/blurry text causes issues |
| Brand | 95% | ~85% | Good for major brands (Moog, ACDelco) |
| Part Type | 85% | ~70% | Confuses similar parts (control arm vs ball joint) |
| OEM Numbers | 70% | ~60% | Often not visible in photos |
| Fitment | 40% | ~20% | Rarely on packaging, requires external lookup |
| Material | 80% | ~70% | Visual detection works well |
| Placement | 75% | ~65% | Context clues help (left vs right) |

**Improvement Roadmap**:
1. OCR enhancement for part number extraction
2. Multi-image analysis (part + packaging + label)
3. External API integration (RockAuto, AutoZone part lookup)
4. Community fitment database integration

---

## Future Enhancements

### Short-term [Q1 2026]
- eBay Compatibility API integration (validate year/make/model)
- MPN lookup integration (auto-populate fitment from part number)
- Bulk compatibility import from CSV
- Part number OCR enhancement

### Medium-term [Q2 2026]
- External fitment database integration (RockAuto, AutoZone APIs)
- OEM cross-reference lookup
- Interchange number suggestions
- Price comparables for motor parts (eBay Finding API)

### Long-term [2026+]
- Computer vision for part condition assessment
- Automated part identification (visual recognition without MPN)
- 3D part visualization from photos
- VIN decoder integration (buyer enters VIN → auto-check fitment)

---

## Quick Reference

### Key Files
| Component | File Path |
|-----------|-----------|
| AI Service | `apps/backend/src/modules/ai-processing/motor-parts.service.ts` |
| AI Prompt | `apps/backend/src/modules/ai-processing/prompts/motor-parts-prompt.ts` |
| Frontend Form | `apps/frontend/src/components/batch-listings/MotorPartItemForm.tsx` |
| Compatibility Editor | `apps/frontend/src/components/batch-listings/CompatibilityEditor.tsx` |
| Fitment Entity | `apps/backend/src/modules/listings/listing-fitment.entity.ts` |
| Types (Backend) | `apps/backend/src/modules/ai-processing/types/motor-part-batch.types.ts` |
| Types (Frontend) | `apps/frontend/src/lib/types/motor-part-batch.ts` |

### API Endpoints
- `POST /api/ai/batch-listings/v2/analyze` - Analyze motor parts batch (body: `{ batchType: 'MOTOR_PARTS', images: [...] }`)
- `POST /api/ai/motors/extract` - Legacy motor parts extraction endpoint

### Database Queries
```sql
-- Get all motor parts listings
SELECT * FROM listings WHERE verticalType = 'MOTOR_PARTS';

-- Get parts with fitment data
SELECT l.*, f.* 
FROM listings l
LEFT JOIN listing_fitment f ON l.id = f.listingId
WHERE l.verticalType = 'MOTOR_PARTS';

-- Get parts by MPN
SELECT * FROM listings 
WHERE verticalType = 'MOTOR_PARTS' 
AND manufacturerPartNumber = 'K80037';

-- Get universal fitment parts
SELECT * FROM listings 
WHERE verticalType = 'MOTOR_PARTS' 
AND universalFitment = true;
```

---

**Related Domains**: See [domains-thrift-clothing.md](./domains-thrift-clothing.md)  
**Backend Details**: See [backend.md](./backend.md)  
**Frontend Details**: See [frontend.md](./frontend.md)
