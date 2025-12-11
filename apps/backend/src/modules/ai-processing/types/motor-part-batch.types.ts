/**
 * Motor Parts Item Schema for AI Batch Listings
 * Exhaustive eBay Motors Parts & Accessories fields
 */

import { Condition, ItemSpecific } from './batch-listing-shared.types';

export type YesNo = 'Yes' | 'No';

export type OESpec = 'OE' | 'Aftermarket' | 'Unknown';

export interface CompatibilityVehicle {
  year_from?: number;
  year_to?: number;
  year?: number;
  make: string;
  model: string;
  submodel?: string;
  engine?: string;
  body_type?: string;
  notes?: string;
}

export interface MotorPartItem {
  id: string;

  // Core identification / category
  ebay_category_id?: string;
  ebay_category_path?: string;
  part_category?: string;
  part_subcategory?: string;
  part_type: string;

  // Product identifiers
  brand: string;
  manufacturer?: string;
  mpn: string; // Manufacturer Part Number
  oem_part_number?: string;
  other_part_numbers?: string[];
  interchange_part_number?: string;
  universal_fitment?: YesNo;
  classic_part?: YesNo;
  performance_part?: YesNo;
  vintage_part?: YesNo;
  oe_spec_or_aftermarket?: OESpec;

  // Fitment / compatibility
  placement_on_vehicle: string;
  compatible_vehicles: CompatibilityVehicle[];
  years_compatible_text?: string;

  // Technical attributes
  material?: string;
  finish?: string;
  color?: string;
  surface_finish?: string;
  items_included?: string[];
  number_of_pieces?: number;
  mounting_style?: string;
  mounting_hardware_included?: YesNo;
  voltage?: string;
  amperage?: string;
  wattage?: string;
  engine_code?: string;
  engine_size?: string;
  fuel_type?: string;
  transmission_type?: string;
  drive_type?: string;

  // Warranty & policies
  manufacturer_warranty?: string;
  seller_warranty?: string;
  returns_accepted?: YesNo;

  // Condition
  condition: Condition;

  // Defects / inspection
  defects: string[];
  notes?: string;

  // Location / origin
  country_region_of_manufacture?: string;

  // Extra specifics for future-proofing
  extra_item_specifics: ItemSpecific[];
}
