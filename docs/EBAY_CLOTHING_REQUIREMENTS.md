# eBay Clothing Listing Requirements

## Overview
This document outlines the **required** and **recommended** fields for listing thrift/used clothing on eBay, based on eBay's Taxonomy API and marketplace requirements.

## Categories
Common eBay clothing categories:
- **15687**: Men's Clothing > Casual Shirts
- **11554**: Men's Clothing > Jeans
- **15724**: Women's Clothing > Tops & Blouses
- **63861**: Women's Clothing > Dresses
- **11555**: Women's Clothing > Jeans

## Required Fields

### 1. Brand
- **Type**: String (Free Text)
- **Description**: The brand/manufacturer of the clothing item
- **eBay Field**: `Brand`
- **Examples**: Nike, Levi's, Gap, Zara, Unbranded, etc.

### 2. Size Type
- **Type**: Selection Only
- **Description**: The general sizing category
- **eBay Field**: `Size Type`
- **Allowed Values**:
  - Regular
  - Petite
  - Plus
  - Big & Tall
  - Maternity
  - Juniors

### 3. Size
- **Type**: Selection Only
- **Description**: The size of the garment
- **eBay Field**: `Size`
- **Allowed Values**:
  - Letter sizes: XXS, XS, S, M, L, XL, XXL, XXXL, 4XL, 5XL
  - Numeric sizes: 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42
  - Pant sizes: 28x30, 32x34, etc.

### 4. Color
- **Type**: String (Free Text)
- **Description**: Primary color(s) of the item
- **eBay Field**: `Color`
- **Common Values**: Black, White, Gray, Blue, Red, Green, Yellow, Orange, Purple, Pink, Brown, Beige, Navy, Multicolor

## Recommended Fields

### Material
- **Type**: String (Free Text)
- **Description**: Fabric composition
- **eBay Field**: `Material`
- **Common Values**: Cotton, Polyester, Wool, Silk, Linen, Denim, Leather, Nylon, Spandex, Rayon, Acrylic, Blend

### Style
- **Type**: String (Free Text)
- **Description**: Style or design of the clothing
- **eBay Field**: `Style`
- **Examples**: Casual, Formal, Business, Vintage, Retro, Bohemian, Athletic

### Sleeve Length
- **Type**: Selection Only
- **Description**: Length of the sleeves
- **eBay Field**: `Sleeve Length`
- **Allowed Values**: Short Sleeve, Long Sleeve, 3/4 Sleeve, Sleeveless, Cap Sleeve, Tank

### Fit Type
- **Type**: Selection Only
- **Description**: How the garment fits
- **eBay Field**: `Fit`
- **Allowed Values**: Regular, Slim, Relaxed, Athletic, Classic, Loose, Fitted, Oversized

### Neckline
- **Type**: Selection Only
- **Description**: Type of neckline
- **eBay Field**: `Neckline`
- **Allowed Values**: Crew Neck, V-Neck, Scoop Neck, Boat Neck, Turtleneck, Collar, Off Shoulder, Square Neck

### Vintage
- **Type**: Selection Only
- **Description**: Whether the item is vintage (20+ years old)
- **eBay Field**: `Vintage`
- **Allowed Values**: Yes, No

### Department
- **Type**: Selection Only
- **Description**: Target demographic
- **eBay Field**: `Department`
- **Allowed Values**: Men, Women, Unisex, Boys, Girls

### Season
- **Type**: Selection Only
- **Description**: Appropriate season for wearing
- **eBay Field**: `Season`
- **Allowed Values**: Spring, Summer, Fall, Winter, All Seasons

### Pattern
- **Type**: String (Free Text)
- **Description**: Pattern or print on the garment
- **eBay Field**: `Pattern`
- **Common Values**: Solid, Striped, Plaid, Floral, Animal Print, Graphic, Polka Dot, Paisley, Checkered

### Occasion
- **Type**: String (Free Text)
- **Description**: Suitable occasions for wearing
- **eBay Field**: `Occasion`
- **Common Values**: Casual, Formal, Business, Party, Athletic, Beach

### Features
- **Type**: String (Free Text)
- **Description**: Special features
- **eBay Field**: `Features`
- **Examples**: Pockets, Buttons, Zipper, Hood, Drawstring

### Country/Region of Manufacture
- **Type**: String (Free Text)
- **Description**: Where the item was made
- **eBay Field**: `Country/Region of Manufacture`
- **Examples**: China, USA, India, Vietnam, Bangladesh

### Care Instructions
- **Type**: String (Free Text)
- **Description**: How to care for the garment
- **eBay Field**: `Care Instructions`
- **Common Values**: Machine Wash, Hand Wash, Dry Clean Only, Tumble Dry

## Condition Values

### New with tags (1000)
Brand-new, unused, unworn item with original tags attached

### New without tags (1500)
Brand-new, unused, unworn item without original tags

### New with defects (1750)
Brand-new, unused item with cosmetic defects

### Like New (2750)
Gently used with no visible signs of wear

### Pre-owned (3000)
Previously worn but in good condition

### Good (4000)
Shows signs of wear but no major damage

### Acceptable (5000)
Significant wear or defects, but still functional

## Measurements

For accurate sizing, include these measurements (in inches):

### Chest/Bust
Measured across chest from armpit to armpit (then doubled)

### Length
From shoulder to hem (or waist to hem for pants/skirts)

### Shoulder Width
From shoulder seam to shoulder seam

### Sleeve Length
From shoulder seam to cuff

### Waist
Measured flat across waistband

### Inseam
For pants - from crotch to hem

### Rise
For pants - from crotch to top of waistband

### Hip
Measured flat across hips

## Best Practices

### Images
- At least 4-6 high-quality images
- Include: front, back, tags, labels, any defects
- Show measurements with a measuring tape when possible

### Title Optimization
Format: `Brand + Size + Color + Product Type + Condition`
Example: "Nike XL Blue Athletic T-Shirt Pre-owned"

### Description
Include:
- Detailed condition description
- All measurements
- Any defects or flaws (be honest!)
- Material/fabric content from tag
- Care instructions
- Provenance if vintage/special

### Common Defects to Document
- Stains, spots, discoloration
- Tears, holes, rips
- Fading, color loss
- Pilling, fuzzing
- Missing buttons, broken zippers
- Seam issues, loose threads
- Odors

## Implementation

The application uses these requirements in:
1. **AI Prompt**: Guides GPT-4.1 to extract the correct fields
2. **Validation**: Ensures all required fields are present
3. **Mapping**: Maps AI output to eBay item specifics
4. **Category Selection**: Helps choose the right eBay category

## Reference Files

- `ebay-clothing-requirements.ts` - TypeScript definitions and constants
- `thrift-clothing.service.ts` - Service that uses these requirements
- `fetch-clothing-categories.ts` - Script to fetch live data from eBay API

## Notes

- These requirements are specific to **eBay US marketplace**
- Requirements may vary by category and over time
- Always verify with current eBay API documentation
- Some fields may be required/recommended only for specific subcategories
