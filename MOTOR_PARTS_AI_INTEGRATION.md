# Motor Parts AI Auto-Extraction - Implementation Complete

## Overview
OpenAI GPT-4o Vision now uses a **comprehensive eBay Motors listing assistant prompt** that extracts complete, structured motor parts data when `MOTOR_PARTS` vertical type is selected. The AI is instructed to be conservative and honest about uncertainty, never fabricating part numbers or fitment data.

## Updated OpenAI Prompt

The new prompt follows your **exact specification** and returns a comprehensive JSON structure with:

### Core Listing
- **Title** (max 80 chars, SEO-friendly)
- **Description** (HTML/markdown, detailed condition notes)
- **Category ID** (eBay Motors category)
- **Condition** (label, condition_id, condition_description)
- **Format** (FixedPrice/Auction)
- **Price Recommendation** (suggested_price, currency, price_confidence: low/medium/high)
- **Quantity**
- **Location** (country, city)
- **SKU**

### Motors Specific
- **Brand** (extracted from packaging/labels/visible text)
- **Manufacturer Part Number (MPN)** (CRITICAL field)
- **OE/OEM Part Numbers** (array of original equipment numbers)
- **Interchange Part Numbers** (array of compatible part numbers)
- **Part Type** (e.g., "Control Arm", "Alternator", "Brake Pad Set")
- **Subtype**
- **Placement on Vehicle** (array: "Front Left", "Rear Right", "Upper", "Lower", etc.)
- **Universal Fitment** (yes/no/unknown)
- **Performance Part** (yes/no/unknown)
- **Vintage Part** (yes/no/unknown)
- **Classic Part** (yes/no/unknown)
- **Warranty** (e.g., "No Warranty", "30 Days", "1 Year")
- **Material** (e.g., "Steel", "Aluminum", "Rubber")
- **Finish** (e.g., "Powder Coated", "Chrome")
- **Color**
- **Included Components** (array: "With bushings", "With ball joint")
- **Mounting Hardware Included** (yes/no/unknown)
- **Country of Manufacture**

### Fitment
- **is_universal** (boolean)
- **fitment_type** ("explicit_fitment" | "universal" | "unknown")
- **fitment_rows** (array of vehicle compatibility):
  - year_from, year_to, year_exact
  - make, model, trim, engine, submodel
  - drive_type, body_type
  - fitment_notes

### Item Specifics
- Duplicates of motors_specific fields for eBay compatibility
- **custom_bundle** (yes/no/unknown)
- **bundle_description**
- **additional_specifics** (flexible key-value pairs)

### Media
- **images** (array with url, role, index)
- **video** (url, notes)

### Pricing and Shipping
- **suggested_price**
- **best_offer_enabled**
- **shipping_profile** (domestic_shipping_type, cost_estimate, international_available, handling_time_days)
- **returns** (returns_accepted, return_window_days, return_shipping_paid_by)

### Compliance
- **hazmat** (yes/no/unknown)
- **epa_compliance_required** (yes/no/unknown)
- **epa_compliance_notes**
- **core_charge_applicable** (yes/no/unknown)
- **core_charge_amount**
- **legal_disclaimers**

### Condition Details
- **is_used** (boolean)
- **visible_defects** (array of specific defects like "scratches on housing", "corrosion on bolts")
- **functional_status** ("appears functional", "cannot determine", "for parts only")
- **mileage_or_usage_notes**

### CSV Preview
- Pre-formatted CSV fields ready for eBay upload
- Includes all critical fields in eBay CSV format

### Uncertainty Notes
- **Array of strings** explaining fields the AI could not determine
- Ensures transparency about data quality and confidence

## AI Prompt Rules

The AI is instructed to:
✅ **Be conservative and honest** about uncertainty  
✅ **NEVER invent or hallucinate** specific technical values (part numbers, fitment years)  
✅ **Set to null** if something cannot be determined  
✅ **Add uncertainty note** for any guessed or uncertain fields  
✅ **Only use values clearly supported** by images or text  
✅ **Never fabricate** exact part numbers, brands, or fitment years if not obvious  
✅ **Output ONLY JSON** - no explanation text outside the JSON  

## Implementation Details

### 1. OpenAI Service (`openai.service.ts`)

#### Extended ProductAnalysis Interface
```typescript
export interface ProductAnalysis {
  // Standard fields for backward compatibility
  productType: string;
  brand?: string;
  condition: string;
  // ... other legacy fields
  
  // Motor parts fields (mapped from comprehensive response)
  motorParts?: {
    manufacturerPartNumber?: string;
    oeOemPartNumbers?: string[];
    // ... other motor fields
  };
  
  // Full comprehensive response stored here
  rawMotorPartsData?: any;
}
```

#### Response Mapping
When `MOTOR_PARTS` vertical is detected and response contains `core_listing` field:
- Maps comprehensive structure to legacy `ProductAnalysis` interface
- Stores full response in `rawMotorPartsData` for advanced usage
- Converts yes/no/unknown strings to booleans
- Maps condition labels to standard enum values
- Handles year ranges (year_from/year_to) and single years (year_exact)

### 2. Listing Generator Worker (`listing-generator.worker.ts`)

#### Comprehensive Data Usage
```typescript
const rawMotorData = image.aiAnalysis.rawMotorPartsData;
const useComprehensiveData = rawMotorData && rawMotorData.core_listing;

if (useComprehensiveData) {
  // Use title from core_listing
  title: rawMotorData.core_listing.title,
  
  // Use description from core_listing
  description: rawMotorData.core_listing.description,
  
  // Use suggested price from pricing_and_shipping
  price: rawMotorData.pricing_and_shipping?.suggested_price,
  
  // Map motors_specific fields
  brand: rawMotorData.motors_specific?.brand,
  manufacturerPartNumber: rawMotorData.motors_specific?.manufacturer_part_number,
  
  // Map compliance fields
  hazmat: mapYesNoUnknown(rawMotorData.compliance?.hazmat),
  
  // ... and many more fields
}
```

#### Fitment Data Population
Prefers comprehensive fitment data with full support for:
- Year ranges (`year_from` to `year_to`)
- Exact years (`year_exact`)
- Submodel field
- Fitment notes field
- Drive type and body type

### 3. AI Processing Pipeline

Complete flow with comprehensive extraction:

1. **Batch Upload** → Select MOTOR_PARTS vertical
2. **Image Processor Worker** → Pass `verticalType: 'MOTOR_PARTS'` to AI service
3. **AI Processing Service** → Pass verticalType to OpenAI
4. **OpenAI Service** → Use comprehensive eBay Motors prompt
5. **GPT-4o Vision** → Extract all data following strict rules
6. **Response Mapping** → Map comprehensive JSON to ProductAnalysis + store raw data
7. **Listing Generator** → Use comprehensive data when available, fallback to motorParts
8. **Database Save** → Populate all motor fields + fitment table

## What Gets Extracted Automatically

### CRITICAL Fields (Always Extracted if Visible)
✅ **Brand** - From ANY visible text, labels, packaging, logos  
✅ **Manufacturer Part Number (MPN)** - From packaging, labels, part markings  

### High-Value Fields (Extracted When Available)
✅ **OE/OEM Numbers** - Original equipment part numbers from packaging  
✅ **Interchange Part Numbers** - Compatible/alternative part numbers  
✅ **Part Type** - Specific category (Brake Pad, Oil Filter, Control Arm)  
✅ **Placement on Vehicle** - Front, Rear, Left, Right, Upper, Lower  
✅ **Vehicle Fitment** - Year/Make/Model/Trim/Engine from packaging  
✅ **Warranty** - Warranty terms from packaging  
✅ **Material** - Steel, Aluminum, Rubber, Ceramic, etc.  
✅ **Finish** - Chrome, Powder Coated, Anodized, etc.  

### Condition & Quality Fields
✅ **Condition Label** - New, Used, Remanufactured, For parts or not working  
✅ **Condition Description** - Detailed notes especially for used parts  
✅ **Visible Defects** - Array of specific defects (scratches, corrosion, dents)  
✅ **Functional Status** - Appears functional / cannot determine / for parts only  

### Compliance & Shipping
✅ **Hazmat Status** - yes/no/unknown  
✅ **EPA Compliance** - Required or not, with notes  
✅ **Core Charge** - Applicable flag + amount  
✅ **Shipping Estimate** - Domestic cost, handling time  
✅ **Returns Policy** - Accepted, window days, paid by  

### Flags
✅ **Performance Part** - Only true if EXPLICITLY marketed as performance  
✅ **Universal Fitment** - Only true if packaging indicates universal fit  
✅ **Vintage Part** - For older/classic vehicles  
✅ **Classic Part** - For classic car applications  
✅ **Custom Bundle** - If multiple items bundled  

## Testing the Integration

### Test with Motor Parts Image
1. Navigate to: `http://localhost:3000/batches/new`
2. Select **MOTOR_PARTS** from dropdown
3. Upload motor part image with visible:
   - Brand name/logo
   - Part number on packaging
   - Fitment compatibility chart
   - Condition/warranty info
4. Wait for processing
5. View listing: `http://localhost:3000/listings/{id}`

### Verify Extraction Quality
Check these tabs on listing detail page:

**Overview Tab:**
- Title should be SEO-friendly, max 80 chars
- Description should be detailed with condition notes
- Price should match recommendation from AI

**Motors Specifics Tab:**
- Brand and MPN populated (CRITICAL)
- OE/OEM numbers if visible in image
- Part type, placement correctly identified
- Warranty, material, finish if available
- Performance/universal/vintage flags accurate

**Fitment Tab:**
- Vehicle compatibility rows populated
- Year ranges or exact years
- Make/model/trim/engine accurate
- Drive type and body type if specified

**Compliance Section:**
- Hazmat, EPA compliance set correctly
- Core charge if applicable
- Uncertainty notes explain missing data

### Expected Behavior
✅ Comprehensive JSON response from OpenAI  
✅ All available fields extracted from image  
✅ Null values for undetectable fields  
✅ Uncertainty notes explain what couldn't be determined  
✅ No fabricated data - conservative approach  
✅ Listing created with all populated fields  
✅ Fitment data in separate table  
✅ CSV export includes all fields  

## Files Modified

1. ✅ `openai.service.ts`
   - Updated motor parts prompt to comprehensive format
   - Added `rawMotorPartsData` field to ProductAnalysis
   - Added response mapping logic for comprehensive data
   - Added helper methods: `mapMotorCondition()`, `mapYesNoUnknown()`

2. ✅ `listing-generator.worker.ts`
   - Enhanced to use comprehensive data when available
   - Fallback to legacy motorParts for backward compatibility
   - Improved fitment population with year ranges and notes
   - Added helper method: `mapYesNoUnknown()`

3. ✅ `ai-processing.service.ts` - Pass verticalType parameter
4. ✅ `image-processor.worker.ts` - Pass batch verticalType to AI service

## Uncertainty Handling

The AI will add notes for:
- Part numbers not clearly visible
- Fitment data inferred vs. explicitly stated
- Condition assessment uncertainty
- Price confidence (low/medium/high)
- Any fields set to null or "unknown"

Example uncertainty_notes:
```json
[
  "MPN not clearly visible on packaging - left null",
  "Fitment data not found on packaging - fitment_rows empty",
  "Performance part status unknown - no explicit marketing visible",
  "Price estimate low confidence - similar parts vary widely"
]
```

## Advantages of New Approach

### Conservative & Honest
- No hallucinated data
- Clear uncertainty indicators
- Transparency about AI confidence

### Comprehensive
- 100+ fields structured properly
- Ready for eBay Motors CSV export
- Compliance fields included

### Flexible
- Handles universal vs. explicit fitment
- Supports year ranges and exact years
- Extensible additional_specifics

### Production-Ready
- CSV preview pre-formatted
- Condition details for used parts
- Legal disclaimers field

## Troubleshooting

**Q: Uncertainty notes say "not clearly visible"?**
- ✅ Expected behavior - AI is being conservative
- Use higher quality images with clear packaging
- Ensure labels/part numbers are readable

**Q: Fitment rows empty?**
- Check if fitment chart is visible in image
- AI won't guess fitment data
- Empty fitment + uncertainty note = correct behavior

**Q: Price confidence is "low"?**
- AI cannot determine accurate price from image alone
- Needs market comparable data
- Low confidence is honest assessment

**Q: Performance part flag is "unknown"?**
- AI only sets "yes" if EXPLICITLY marketed as performance
- "Unknown" is conservative default
- Review packaging - does it say "Performance" or "High Performance"?

**Q: Want to override AI extraction?**
- Full data stored in `rawMotorPartsData`
- Can manually edit listing after creation
- Consider adding manual override UI

## Next Steps

1. ✅ **Test with real images** - Upload brake pads, filters, alternators
2. ✅ **Review uncertainty notes** - Understand what AI couldn't extract
3. ✅ **Validate fitment accuracy** - Check year/make/model correctness
4. ✅ **Monitor price confidence** - Adjust pricing strategy based on confidence
5. ✅ **Check compliance fields** - Verify hazmat/EPA flags
6. **Add manual review workflow** - For listings with many uncertainty notes
7. **Enhance with market data** - Improve price confidence with eBay API
8. **Build fitment database** - Cross-reference AI fitment with known databases

## Important Notes

⚠️ **AI will NOT fabricate data** - Expect null values and uncertainty notes  
⚠️ **Image quality matters** - Clear, readable packaging = better extraction  
⚠️ **Fitment requires visible info** - If compatibility chart not in image, fitment will be empty  
⚠️ **Price is estimated** - Always review suggested prices before listing  
⚠️ **Condition assessment is visual only** - Functional testing not possible from images  
⚠️ **Review uncertainty notes** - They indicate where manual review is needed  

## Example Response Structure

```json
{
  "core_listing": {
    "title": "ACDelco Front Lower Control Arm for 2015-2020 Chevy Colorado",
    "description": "NEW ACDelco control arm with bushings...",
    "category_id": "33590",
    "condition": {
      "label": "New",
      "condition_id": 1000,
      "condition_description": "Brand new in original packaging"
    },
    "price_recommendation": {
      "currency": "USD",
      "suggested_price": 89.99,
      "price_confidence": "medium"
    }
  },
  "motors_specific": {
    "brand": "ACDelco",
    "manufacturer_part_number": "45D10339",
    "oe_oem_part_numbers": ["15888245"],
    "part_type": "Control Arm",
    "placement_on_vehicle": ["Front", "Lower"],
    "warranty": "1 Year",
    "included_components": ["With bushings", "Control arm only"]
  },
  "fitment": {
    "is_universal": false,
    "fitment_type": "explicit_fitment",
    "fitment_rows": [
      {
        "year_from": 2015,
        "year_to": 2020,
        "make": "Chevrolet",
        "model": "Colorado",
        "drive_type": "4WD"
      }
    ]
  },
  "uncertainty_notes": [
    "Interchange part numbers not visible on packaging - left empty"
  ]
}
```

## What Was Implemented

### 1. Extended ProductAnalysis Interface
**File:** `openai.service.ts`

Added `motorParts` object to ProductAnalysis interface:
```typescript
motorParts?: {
  brand?: string;
  manufacturerPartNumber?: string;  // MPN - CRITICAL field
  oeOemPartNumbers?: string[];      // Original Equipment numbers
  interchangePartNumbers?: string[];// Alternative part numbers
  partType?: string;                // e.g., "Brake Pad", "Oil Filter"
  placementOnVehicle?: string;      // e.g., "Front", "Rear", "Left"
  warranty?: string;                // e.g., "1 Year", "Lifetime"
  performancePart?: boolean;        // True only if explicitly marketed
  universalFitment?: boolean;       // True if fits multiple vehicles
  material?: string;                // e.g., "Ceramic", "Steel"
  finish?: string;                  // e.g., "Chrome", "Powder Coated"
  fitment?: Array<{                // Vehicle compatibility
    year?: string;
    make?: string;
    model?: string;
    trim?: string;
    engine?: string;
    driveType?: string;
    bodyType?: string;
  }>;
};
```

### 2. Motor-Specific OpenAI Prompt
**File:** `openai.service.ts` - `analyzeProductImage()` method

Created comprehensive extraction prompt that instructs GPT-4o to:
- **Extract brand** (REQUIRED - check ALL visible text, labels, packaging)
- **Extract MPN** (CRITICAL - Manufacturer Part Number)
- **Find OE/OEM numbers** from visible text/packaging (usually alphanumeric codes)
- **Identify interchange part numbers** (alternative/compatible part numbers)
- **Determine part type** (e.g., Brake Pad, Oil Filter, Spark Plug)
- **Identify placement on vehicle** based on part type (Front/Rear/Left/Right)
- **Extract warranty information** from packaging
- **Detect material and finish** from visible labels
- **Extract vehicle compatibility (fitment)** from packaging/visible text
- **Set performancePart=true** only if explicitly marketed as performance part
- **Set universalFitment=true** if packaging indicates universal fit
- **Increased max_tokens to 2000** for motor parts (vs 1000 for thrift clothes)

### 3. AI Processing Service Update
**File:** `ai-processing.service.ts`

Updated `processImageAnalysis()` to accept `verticalType` parameter:
```typescript
async processImageAnalysis(
  imageId: string, 
  imageUrl: string, 
  verticalType: string = 'THRIFT_CLOTHES'
): Promise<ProductAnalysis>
```

Passes verticalType to OpenAI service for vertical-specific prompts.

### 4. Image Processor Worker Update
**File:** `image-processor.worker.ts`

Simplified to always pass batch verticalType to AI service:
```typescript
productAnalysis = await this.aiProcessingService.processImageAnalysis(
  imageId,
  image.s3Url,
  batch.verticalType,  // <-- Passes MOTOR_PARTS or THRIFT_CLOTHES
);
```

### 5. Listing Generator Worker Update
**File:** `listing-generator.worker.ts`

#### 5a. Set Listing verticalType from Batch
```typescript
const listing = this.listingsRepository.create({
  // ... other fields
  verticalType: batch.verticalType,  // <-- Inherit from batch
  // ...
});
```

#### 5b. Auto-populate Motor Parts Fields
```typescript
// Populate motor parts fields if available
...(image.aiAnalysis.motorParts && {
  brand: image.aiAnalysis.motorParts.brand || image.aiAnalysis.brand,
  manufacturerPartNumber: image.aiAnalysis.motorParts.manufacturerPartNumber,
  oeOemPartNumbers: image.aiAnalysis.motorParts.oeOemPartNumbers,
  interchangePartNumbers: image.aiAnalysis.motorParts.interchangePartNumbers,
  partType: image.aiAnalysis.motorParts.partType,
  placementOnVehicle: image.aiAnalysis.motorParts.placementOnVehicle,
  warranty: image.aiAnalysis.motorParts.warranty,
  performancePart: image.aiAnalysis.motorParts.performancePart,
  universalFitment: image.aiAnalysis.motorParts.universalFitment,
  material: image.aiAnalysis.motorParts.material,
  finish: image.aiAnalysis.motorParts.finish,
}),
```

#### 5c. Auto-populate Fitment Data
```typescript
// Save motor parts fitment data if available
if (image.aiAnalysis.motorParts?.fitment && image.aiAnalysis.motorParts.fitment.length > 0) {
  for (const fitment of image.aiAnalysis.motorParts.fitment) {
    const listingFitment = this.fitmentRepository.create({
      listingId: listing.id,
      year: fitment.year,
      make: fitment.make,
      model: fitment.model,
      trim: fitment.trim,
      engine: fitment.engine,
      driveType: fitment.driveType,
      bodyType: fitment.bodyType,
    });
    await this.fitmentRepository.save(listingFitment);
  }
}
```

## How It Works - Complete Flow

1. **User uploads image and selects MOTOR_PARTS vertical**
   - Batch is created with `verticalType: 'MOTOR_PARTS'`

2. **Image Processor Worker processes image**
   - Loads batch and extracts `verticalType`
   - Calls `aiProcessingService.processImageAnalysis(imageId, imageUrl, 'MOTOR_PARTS')`

3. **AI Processing Service routes to OpenAI**
   - Calls `openAI.analyzeProductImage(imageUrl, 'MOTOR_PARTS')`

4. **OpenAI Service uses motor-specific prompt**
   - GPT-4o Vision analyzes image with motor parts extraction instructions
   - Extracts: brand, MPN, OE numbers, fitment, part type, placement, warranty, material, finish
   - Returns `ProductAnalysis` with populated `motorParts` object

5. **Listing Generator Worker creates listing**
   - Sets `verticalType` from batch
   - Populates motor-specific fields from `motorParts` object
   - Creates fitment records from `motorParts.fitment` array

6. **Result: Fully populated motor parts listing**
   - All eBay Motors fields populated automatically
   - No manual data entry required
   - No conversion needed
   - Fitment data saved to separate table for CSV export

## What Gets Extracted Automatically

✅ **Brand** (CRITICAL - extracted from any visible text/labels/packaging)  
✅ **Manufacturer Part Number (MPN)** (REQUIRED - extracted from visible text)  
✅ **OE/OEM Numbers** (original equipment numbers from packaging)  
✅ **Interchange Part Numbers** (compatible/alternative part numbers)  
✅ **Part Type** (e.g., Brake Pad, Oil Filter, Spark Plug)  
✅ **Placement on Vehicle** (Front, Rear, Left, Right based on part type)  
✅ **Warranty** (extracted from packaging text)  
✅ **Material** (e.g., Ceramic, Steel, Aluminum)  
✅ **Finish** (e.g., Chrome, Powder Coated, Anodized)  
✅ **Performance Part Flag** (only if explicitly marketed)  
✅ **Universal Fitment Flag** (if packaging indicates universal fit)  
✅ **Vehicle Fitment** (year/make/model/trim/engine from packaging)

## Testing the Integration

### Test with a Motor Parts Image
1. Navigate to batch upload: `http://localhost:3000/batches/new`
2. Select **MOTOR_PARTS** from vertical type dropdown
3. Upload image of a motor part (with visible brand/MPN/fitment info)
4. Wait for processing to complete
5. View listing details: `http://localhost:3000/listings/{id}`
6. Check **Motors Specifics** tab - should show:
   - Brand and MPN automatically populated
   - OE/OEM numbers if visible in image
   - Part type, placement, warranty
   - Material and finish
7. Check **Fitment** tab - should show vehicle compatibility if extracted

### Expected Behavior
- When `MOTOR_PARTS` is selected, OpenAI automatically extracts motor-specific data
- Listing is created with `verticalType: 'MOTOR_PARTS'`
- All motor fields populated from AI analysis
- Fitment table shows vehicle compatibility
- CSV export includes all motor parts data
- **NO manual conversion needed**
- **NO manual data entry required**

## Files Modified

1. ✅ `openai.service.ts` - Extended ProductAnalysis, motor-specific prompt
2. ✅ `ai-processing.service.ts` - Added verticalType parameter
3. ✅ `image-processor.worker.ts` - Pass batch verticalType to AI service
4. ✅ `listing-generator.worker.ts` - Set verticalType, populate motor fields, save fitment

## Next Steps

1. **Test with real motor parts images** - Upload brake pads, filters, spark plugs with visible packaging
2. **Verify extraction quality** - Check if GPT-4o correctly identifies brand, MPN, fitment from images
3. **Fine-tune prompt if needed** - Adjust extraction instructions based on test results
4. **Add validation** - Ensure critical fields (brand, MPN) are present before creating listing
5. **Monitor AI analysis logs** - Check `ai_processing_logs` table for extraction quality

## Important Notes

⚠️ **Brand and MPN are CRITICAL** - GPT-4o is instructed to check ALL visible text for these fields  
⚠️ **Fitment extraction depends on packaging** - If compatibility isn't visible, fitment array will be empty  
⚠️ **OE/OEM numbers are optional** - Only extracted if visible in image  
⚠️ **Performance part flag is conservative** - Only set to true if explicitly marketed  
⚠️ **Universal fitment requires explicit indication** - Only set if packaging clearly states universal fit  

## Troubleshooting

**Q: Motor parts fields not populated?**
- Check if image has visible brand/MPN text
- Verify batch was created with `verticalType: 'MOTOR_PARTS'`
- Check `ai_processing_logs` table for extraction errors

**Q: Fitment data empty?**
- Fitment extraction requires visible compatibility info on packaging
- If part is universal fit, set `universalFitment: true` instead

**Q: Brand extracted incorrectly?**
- GPT-4o checks all visible text - may pick up packaging text
- Consider enhancing prompt with brand name examples

**Q: How to improve extraction quality?**
- Use images with clear packaging/labels
- Ensure brand, MPN, and fitment info are visible
- Avoid blurry or low-resolution images
