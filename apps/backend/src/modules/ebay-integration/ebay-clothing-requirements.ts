/**
 * eBay Clothing Category Requirements
 * 
 * Based on eBay's Taxonomy API and standard clothing listing requirements
 * Categories: Clothing, Shoes & Accessories > Men's/Women's Clothing
 * 
 * This file documents the required and recommended fields for clothing listings
 * on eBay US marketplace.
 */

export interface EbayClothingRequirements {
  categoryId: string;
  categoryName: string;
  requiredFields: ClothingField[];
  recommendedFields: ClothingField[];
  conditionValues: ConditionValue[];
}

export interface ClothingField {
  name: string;
  dataType: 'STRING' | 'NUMBER' | 'SELECTION';
  mode: 'FREE_TEXT' | 'SELECTION_ONLY';
  possibleValues?: string[];
  description: string;
  ebayFieldName?: string; // Actual eBay API field name
}

export interface ConditionValue {
  id: string;
  name: string;
  description: string;
}

/**
 * Common clothing categories on eBay
 */
export const EBAY_CLOTHING_CATEGORIES = {
  MENS_SHIRTS: {
    id: '15687',
    name: "Men's Clothing > Casual Shirts",
  },
  MENS_TSHIRTS: {
    id: '15687',
    name: "Men's Clothing > T-Shirts",
  },
  MENS_JEANS: {
    id: '11554',
    name: "Men's Clothing > Jeans",
  },
  WOMENS_TOPS: {
    id: '15724',
    name: "Women's Clothing > Tops & Blouses",
  },
  WOMENS_DRESSES: {
    id: '63861',
    name: "Women's Clothing > Dresses",
  },
  WOMENS_JEANS: {
    id: '11555',
    name: "Women's Clothing > Jeans",
  },
};

/**
 * Required fields for all clothing listings
 */
export const REQUIRED_CLOTHING_FIELDS: ClothingField[] = [
  {
    name: 'Brand',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'The brand/manufacturer of the clothing item',
    ebayFieldName: 'Brand',
  },
  {
    name: 'Size Type',
    dataType: 'SELECTION',
    mode: 'SELECTION_ONLY',
    possibleValues: ['Regular', 'Petite', 'Plus', 'Big & Tall', 'Maternity', 'Juniors'],
    description: 'The general sizing category',
    ebayFieldName: 'Size Type',
  },
  {
    name: 'Size',
    dataType: 'SELECTION',
    mode: 'SELECTION_ONLY',
    possibleValues: [
      'XXS',
      'XS',
      'S',
      'M',
      'L',
      'XL',
      'XXL',
      'XXXL',
      '4XL',
      '5XL',
      '0',
      '2',
      '4',
      '6',
      '8',
      '10',
      '12',
      '14',
      '16',
      '18',
      '20',
      '22',
      '24',
      '26',
      '28',
      '30',
      '32',
      '34',
      '36',
      '38',
      '40',
      '42',
    ],
    description: 'The size of the garment',
    ebayFieldName: 'Size',
  },
  {
    name: 'Color',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'Primary color(s) of the item',
    ebayFieldName: 'Color',
    possibleValues: [
      'Black',
      'White',
      'Gray',
      'Blue',
      'Red',
      'Green',
      'Yellow',
      'Orange',
      'Purple',
      'Pink',
      'Brown',
      'Beige',
      'Navy',
      'Multicolor',
    ],
  },
];

/**
 * Recommended fields for clothing listings
 */
export const RECOMMENDED_CLOTHING_FIELDS: ClothingField[] = [
  {
    name: 'Material',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'Fabric composition (e.g., 100% Cotton, Polyester blend)',
    ebayFieldName: 'Material',
    possibleValues: [
      'Cotton',
      'Polyester',
      'Wool',
      'Silk',
      'Linen',
      'Denim',
      'Leather',
      'Nylon',
      'Spandex',
      'Rayon',
      'Acrylic',
      'Blend',
    ],
  },
  {
    name: 'Style',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'Style or design of the clothing',
    ebayFieldName: 'Style',
  },
  {
    name: 'Sleeve Length',
    dataType: 'SELECTION',
    mode: 'SELECTION_ONLY',
    possibleValues: [
      'Short Sleeve',
      'Long Sleeve',
      '3/4 Sleeve',
      'Sleeveless',
      'Cap Sleeve',
      'Tank',
    ],
    description: 'Length of the sleeves',
    ebayFieldName: 'Sleeve Length',
  },
  {
    name: 'Fit Type',
    dataType: 'SELECTION',
    mode: 'SELECTION_ONLY',
    possibleValues: [
      'Regular',
      'Slim',
      'Relaxed',
      'Athletic',
      'Classic',
      'Loose',
      'Fitted',
      'Oversized',
    ],
    description: 'How the garment fits',
    ebayFieldName: 'Fit',
  },
  {
    name: 'Neckline',
    dataType: 'SELECTION',
    mode: 'SELECTION_ONLY',
    possibleValues: [
      'Crew Neck',
      'V-Neck',
      'Scoop Neck',
      'Boat Neck',
      'Turtleneck',
      'Collar',
      'Off Shoulder',
      'Square Neck',
    ],
    description: 'Type of neckline',
    ebayFieldName: 'Neckline',
  },
  {
    name: 'Vintage',
    dataType: 'SELECTION',
    mode: 'SELECTION_ONLY',
    possibleValues: ['Yes', 'No'],
    description: 'Whether the item is vintage (20+ years old)',
    ebayFieldName: 'Vintage',
  },
  {
    name: 'Department',
    dataType: 'SELECTION',
    mode: 'SELECTION_ONLY',
    possibleValues: ['Men', 'Women', 'Unisex', 'Boys', 'Girls'],
    description: 'Target demographic',
    ebayFieldName: 'Department',
  },
  {
    name: 'Season',
    dataType: 'SELECTION',
    mode: 'SELECTION_ONLY',
    possibleValues: ['Spring', 'Summer', 'Fall', 'Winter', 'All Seasons'],
    description: 'Appropriate season for wearing',
    ebayFieldName: 'Season',
  },
  {
    name: 'Pattern',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'Pattern or print on the garment',
    ebayFieldName: 'Pattern',
    possibleValues: [
      'Solid',
      'Striped',
      'Plaid',
      'Floral',
      'Animal Print',
      'Graphic',
      'Polka Dot',
      'Paisley',
      'Checkered',
    ],
  },
  {
    name: 'Occasion',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'Suitable occasions for wearing',
    ebayFieldName: 'Occasion',
    possibleValues: ['Casual', 'Formal', 'Business', 'Party', 'Athletic', 'Beach'],
  },
  {
    name: 'Features',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'Special features (e.g., Pockets, Buttons, Zipper)',
    ebayFieldName: 'Features',
  },
  {
    name: 'Country/Region of Manufacture',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'Where the item was made',
    ebayFieldName: 'Country/Region of Manufacture',
  },
  {
    name: 'Care Instructions',
    dataType: 'STRING',
    mode: 'FREE_TEXT',
    description: 'How to care for the garment',
    ebayFieldName: 'Care Instructions',
    possibleValues: ['Machine Wash', 'Hand Wash', 'Dry Clean Only', 'Tumble Dry'],
  },
];

/**
 * Condition values for used/thrift clothing
 */
export const CLOTHING_CONDITION_VALUES: ConditionValue[] = [
  {
    id: '1000',
    name: 'New with tags',
    description: 'Brand-new, unused, unworn item with original tags attached',
  },
  {
    id: '1500',
    name: 'New without tags',
    description: 'Brand-new, unused, unworn item without original tags',
  },
  {
    id: '1750',
    name: 'New with defects',
    description: 'Brand-new, unused item with cosmetic defects',
  },
  {
    id: '2750',
    name: 'Like New',
    description: 'Gently used with no visible signs of wear',
  },
  {
    id: '3000',
    name: 'Pre-owned',
    description: 'Previously worn but in good condition',
  },
  {
    id: '4000',
    name: 'Good',
    description: 'Shows signs of wear but no major damage',
  },
  {
    id: '5000',
    name: 'Acceptable',
    description: 'Significant wear or defects, but still functional',
  },
];

/**
 * Measurements commonly needed for clothing listings
 */
export const CLOTHING_MEASUREMENTS = [
  {
    name: 'Chest/Bust',
    unit: 'inches',
    description: 'Measured across chest from armpit to armpit',
  },
  {
    name: 'Length',
    unit: 'inches',
    description: 'From shoulder to hem',
  },
  {
    name: 'Shoulder Width',
    unit: 'inches',
    description: 'From shoulder seam to shoulder seam',
  },
  {
    name: 'Sleeve Length',
    unit: 'inches',
    description: 'From shoulder seam to cuff',
  },
  {
    name: 'Waist',
    unit: 'inches',
    description: 'Measured flat across waistband',
  },
  {
    name: 'Inseam',
    unit: 'inches',
    description: 'For pants - from crotch to hem',
  },
  {
    name: 'Rise',
    unit: 'inches',
    description: 'For pants - from crotch to top of waistband',
  },
  {
    name: 'Hip',
    unit: 'inches',
    description: 'Measured flat across hips',
  },
];

/**
 * Complete requirements for thrift/used clothing
 */
export const THRIFT_CLOTHING_REQUIREMENTS: EbayClothingRequirements = {
  categoryId: '15687', // Example - Men's Shirts
  categoryName: 'Clothing, Shoes & Accessories > Clothing',
  requiredFields: REQUIRED_CLOTHING_FIELDS,
  recommendedFields: RECOMMENDED_CLOTHING_FIELDS,
  conditionValues: CLOTHING_CONDITION_VALUES,
};
