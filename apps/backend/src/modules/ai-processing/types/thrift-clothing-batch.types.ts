/**
 * Thrift Clothing Item Schema for AI Batch Listings
 * Exhaustive eBay-compliant fashion/clothing fields
 */

import { Condition, ItemSpecific } from './batch-listing-shared.types';

export type SizeType = 'Regular' | 'Petite' | 'Plus' | 'Big & Tall' | 'Maternity' | 'Juniors';

export type Size = 'XXS' | 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'XXXL' | '4XL' | '5XL';

export type Color =
  | 'Black'
  | 'White'
  | 'Gray'
  | 'Blue'
  | 'Red'
  | 'Green'
  | 'Yellow'
  | 'Orange'
  | 'Purple'
  | 'Pink';

export type Department = 'Men' | 'Women' | 'Unisex' | 'Boys' | 'Girls';

export type YesNo = 'Yes' | 'No';

export interface ClothingMeasurements {
  chest_bust: string;
  length: string;
  shoulder_width: string;
  sleeve_length: string;
  waist: string;
  inseam: string;
  rise_measurement: string;
  hip: string;
}

export interface ThriftClothingItem {
  id: string;

  // Core identification / category metadata
  ebay_category_id?: string;
  ebay_category_path?: string;
  product_type?: string;

  // REQUIRED eBay fashion specifics
  brand: string;
  size_type: SizeType;
  size: Size;
  color: Color;
  department: Department;

  // Recommended / commonly used fashion specifics
  style: string;
  material: string;
  fabric_type?: string;
  fit_type?: string;
  sleeve_length?: string;
  neckline?: string;
  pattern?: string;
  closure?: string;
  rise?: string;
  garment_care?: string;
  features?: string[];
  accents?: string[];
  theme?: string;
  character?: string;
  performance_activity?: string;
  product_line?: string;
  season: string;
  occasion: string;
  vintage: YesNo;
  era?: string;
  handmade?: YesNo;
  personalization?: YesNo;
  personalized?: YesNo;
  signed?: YesNo;
  signed_by?: string;
  country_region_of_manufacture?: string;
  country_of_origin?: string;

  // Condition
  condition: Condition;

  // Measurements (inches)
  measurements: ClothingMeasurements;

  // Set / bundle
  set_includes?: string[];
  bundle_description?: string;
  custom_bundle?: YesNo;

  // Defects / notes
  defects: string[];
  notes?: string;

  // Raw extra specifics for future proofing
  extra_item_specifics: ItemSpecific[];
}
