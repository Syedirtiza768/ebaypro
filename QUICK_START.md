# Quick Start Guide - AutoList AI

## 🚀 Getting Started

### 1. Start the Backend
```bash
cd d:\apps\ebaypro\apps\backend
npm run dev
```
Backend API will run on: **http://localhost:3001**

### 2. Start the Frontend
```bash
cd d:\apps\ebaypro\apps\frontend
npm run dev
```
Frontend will run on: **http://localhost:3000**

### 3. Access the Application
1. Open browser to http://localhost:3000
2. Login to your account at http://localhost:3000/login
3. From dashboard, click **"AI Batch Listings"** (purple card with sparkle icon)
4. Or navigate directly to: http://localhost:3000/ai-listings/batch

---

## 🎯 How to Use

### Step 1: Choose Batch Type
- Click **"Thrift Clothing"** for clothing items
- Click **"Motor Parts"** for auto parts

### Step 2: Upload Images
- Click **"Choose Files"** button
- Select multiple product images (JPG, PNG, etc.)
- Preview thumbnails will appear

### Step 3: Analyze with AI
- Click **"Analyze with AI"** button
- Wait for GPT-4.1 to extract product details
- Progress indicator shows status

### Step 4: Review & Edit
- Each item appears as a rich form with ALL fields
- **Thrift Clothing**: 8 sections, 30+ fields
  - Identity, Size, Material, Measurements, Condition, etc.
- **Motor Parts**: 7 sections, 25+ fields
  - Identifiers, Compatibility, Warranty, Condition, etc.
- Edit any field as needed

### Step 5: Save (TODO)
- Click **"Save All Items"** (functionality pending implementation)
- Items will be saved to database for CSV export

---

## 📋 Form Sections

### Thrift Clothing Form
```
┌─────────────────────────────────────┐
│ 1. Identity & Category              │
│    - Brand, Product Type            │
├─────────────────────────────────────┤
│ 2. Size & Fit                       │
│    - Department, Size Type, Size    │
├─────────────────────────────────────┤
│ 3. Material & Style                 │
│    - Color, Material, Style, Pattern│
├─────────────────────────────────────┤
│ 4. Use & Occasion                   │
│    - Season, Occasion, Vintage      │
├─────────────────────────────────────┤
│ 5. Measurements (8 fields)          │
│    - Chest, Waist, Hips, Inseam...  │
├─────────────────────────────────────┤
│ 6. Condition                        │
│    - eBay Condition Code, Label     │
├─────────────────────────────────────┤
│ 7. Defects                          │
│    - Add/remove defect descriptions │
├─────────────────────────────────────┤
│ 8. Extra Item Specifics             │
│    - Custom key/value pairs         │
└─────────────────────────────────────┘
```

### Motor Parts Form
```
┌─────────────────────────────────────┐
│ 1. Identifiers & Numbers            │
│    - Brand, MPN, OEM, Interchange   │
├─────────────────────────────────────┤
│ 2. Part Details                     │
│    - Part Type, Placement           │
├─────────────────────────────────────┤
│ 3. Technical Attributes             │
│    - Material, Finish, Color        │
├─────────────────────────────────────┤
│ 4. Specifications                   │
│    - Universal, Performance, Vintage│
├─────────────────────────────────────┤
│ 5. Compatibility                    │
│    - Year, Make, Model, Trim, Engine│
│    - Add multiple vehicles          │
├─────────────────────────────────────┤
│ 6. Warranty & Returns               │
│    - Mfg Warranty, Seller, Returns  │
├─────────────────────────────────────┤
│ 7. Condition & Defects              │
│    - Condition Code, Defect List    │
└─────────────────────────────────────┘
```

---

## 🔧 API Endpoint

**POST** `/api/ai/batch-listings/v2/analyze`

### Request Body
```json
{
  "images": [
    "data:image/jpeg;base64,/9j/4AAQSkZJRg...",
    "data:image/png;base64,iVBORw0KGgo..."
  ],
  "batch_type": "THRIFT_CLOTHING",
  "notes": "Optional batch notes"
}
```

### Response
```json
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
      "condition": {
        "condition_code": "1000",
        "condition_label": "New with tags"
      },
      "measurements": {
        "chest": "22",
        "length": "28"
      },
      // ... 20+ more fields
    }
  ],
  "processing_time_ms": 2500,
  "items_count": 1
}
```

---

## 📊 Database Schema

### New Columns (listing.entity.ts)
All columns are **nullable** and **jsonb** type for flexibility:

1. **extraItemSpecifics**: `{ name: string, value: string|string[] }[]`
   - Additional eBay item specifics

2. **compatibleVehicles**: `{ year: number, make: string, model: string, ... }[]`
   - Vehicle compatibility for motor parts

3. **clothingMeasurements**: `{ chest?: string, waist?: string, ... }`
   - Extended measurements for thrift clothing

4. **batchMetadata**: `{ extractedAt: string, modelVersion: string, ... }`
   - Processing metadata

---

## ✅ Implementation Status

### Completed ✅
- [x] Backend types and DTOs
- [x] Backend service with GPT-4.1 integration
- [x] Backend controller and routing
- [x] Database migration (executed successfully)
- [x] Entity updates with jsonb columns
- [x] Frontend types (mirrored from backend)
- [x] API client and React hook
- [x] All UI components (5 shared + 2 forms)
- [x] Main batch listing page with upload flow
- [x] Dashboard navigation link
- [x] Zero TypeScript errors

### Pending ⏳
- [ ] Save functionality implementation (handleSaveAll)
- [ ] CSV export integration
- [ ] Form validation
- [ ] End-to-end testing
- [ ] Error handling refinements

---

## 🎨 UI Components

### Shared Components
- `ConditionSelector.tsx` - eBay condition dropdown
- `DefectsInput.tsx` - Dynamic defect list
- `ExtraItemSpecificsEditor.tsx` - Key/value editor
- `CompatibilityEditor.tsx` - Vehicle compatibility (complex)

### Form Components
- `ThriftClothingItemForm.tsx` - 500+ lines, comprehensive
- `MotorPartItemForm.tsx` - 300+ lines, organized sections

### Page Component
- `app/ai-listings/batch/page.tsx` - Full workflow orchestration

---

## 🚨 Important Notes

1. **Non-Breaking**: All existing flows untouched, new columns nullable
2. **Model**: Using GPT-4.1 (`gpt-4.1` in API calls)
3. **Prompts**: Detailed prompts in service files for accurate extraction
4. **Validation**: eBay requirements documented in `ebay-clothing-requirements.ts`
5. **Flexibility**: JSONB columns allow future field additions without migrations

---

## 📞 Support

- Backend API: http://localhost:3001/api
- Backend API Docs: http://localhost:3001/api/docs (Swagger)
- Frontend: http://localhost:3000
- Database: PostgreSQL (connection in .env)

**Ready to test!** 🎉
