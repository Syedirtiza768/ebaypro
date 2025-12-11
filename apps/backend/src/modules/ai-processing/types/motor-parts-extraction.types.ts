/**
 * TypeScript interfaces for Motor Parts Extraction API response
 * Matches the JSON schema defined in the OpenAI prompt
 */

export interface MotorListingExtractionResult {
  core_listing: CoreListing;
  motors_specific: MotorsSpecific;
  fitment: Fitment;
  item_specifics: ItemSpecifics;
  media: Media;
  pricing_and_shipping: PricingAndShipping;
  compliance: Compliance;
  condition_details: ConditionDetails;
  csv_preview: CsvPreview;
  uncertainty_notes: string[];
}

export interface CoreListing {
  title: string;
  description: string;
  category_id: string | null;
  condition: {
    label: string;
    condition_id: number | null;
    condition_description: string;
  };
  format: 'FixedPrice' | 'Auction' | null;
  price_recommendation: {
    currency: string;
    suggested_price: number | null;
    price_confidence: 'low' | 'medium' | 'high';
  };
  quantity: number | null;
  location_country: string | null;
  location_city: string | null;
  sku: string | null;
}

export interface MotorsSpecific {
  brand: string | null;
  manufacturer_part_number: string | null;
  oe_oem_part_numbers: string[];
  interchange_part_numbers: string[];
  part_type: string;
  subtype: string | null;
  placement_on_vehicle: string[];
  universal_fitment: 'yes' | 'no' | 'unknown';
  performance_part: 'yes' | 'no' | 'unknown';
  vintage_part: 'yes' | 'no' | 'unknown';
  classic_part: 'yes' | 'no' | 'unknown';
  warranty: string | null;
  material: string | null;
  finish: string | null;
  color: string | null;
  included_components: string[];
  mounting_hardware_included: 'yes' | 'no' | 'unknown';
  country_of_manufacture: string | null;
}

export interface FitmentRow {
  year_from: number | null;
  year_to: number | null;
  year_exact: number | null;
  make: string | null;
  model: string | null;
  trim: string | null;
  engine: string | null;
  submodel: string | null;
  drive_type: string | null;
  body_type: string | null;
  fitment_notes: string | null;
}

export interface Fitment {
  is_universal: boolean;
  fitment_type: 'explicit_fitment' | 'universal' | 'unknown';
  fitment_rows: FitmentRow[];
}

export interface ItemSpecifics {
  brand: string | null;
  mpn: string | null;
  oe_oem_part_numbers: string[];
  interchange_part_numbers: string[];
  placement_on_vehicle: string[];
  warranty: string | null;
  material: string | null;
  performance_part: 'yes' | 'no' | 'unknown';
  universal_fitment: 'yes' | 'no' | 'unknown';
  country_region_of_manufacture: string | null;
  custom_bundle: 'yes' | 'no' | 'unknown';
  bundle_description: string | null;
  additional_specifics: Record<string, string>;
}

export interface MediaImage {
  url: string | null;
  role: 'main' | 'angle' | 'label' | 'defect_closeup';
  index: number;
}

export interface Media {
  images: MediaImage[];
  video: {
    url: string | null;
    notes: string | null;
  };
}

export interface PricingAndShipping {
  suggested_price: number | null;
  currency: string;
  best_offer_enabled: boolean;
  shipping_profile: {
    domestic_shipping_type: string | null;
    domestic_shipping_cost_estimate: number | null;
    international_shipping_available: boolean | null;
    handling_time_days: number | null;
  };
  returns: {
    returns_accepted: 'yes' | 'no' | 'unknown';
    return_window_days: number | null;
    return_shipping_paid_by: 'buyer' | 'seller' | 'unknown';
  };
}

export interface Compliance {
  hazmat: 'yes' | 'no' | 'unknown';
  epa_compliance_required: 'yes' | 'no' | 'unknown';
  epa_compliance_notes: string | null;
  core_charge_applicable: 'yes' | 'no' | 'unknown';
  core_charge_amount: number | null;
  legal_disclaimers: string | null;
}

export interface ConditionDetails {
  is_used: boolean;
  visible_defects: string[];
  functional_status: string;
  mileage_or_usage_notes: string | null;
}

export interface CsvPreview {
  action: string;
  category: string | null;
  title: string;
  description: string;
  condition_id: number | null;
  picurl: string;
  quantity: number | null;
  price: number | null;
  format: string;
  duration: string;
  sku: string | null;
  brand: string | null;
  mpn: string | null;
  interchange_part_number: string;
  oe_oem_number: string;
  placement_on_vehicle: string;
  warranty: string | null;
}

/**
 * DTO for the extraction request
 */
export interface MotorPartsExtractionRequestDto {
  images: string[]; // URLs or S3 keys
  notes?: string; // Optional seller notes
  sku?: string; // Optional SKU to attach
}

/**
 * Response wrapper for the API endpoint
 */
export interface MotorPartsExtractionResponse {
  success: boolean;
  data?: MotorListingExtractionResult;
  error?: string;
  processingTimeMs?: number;
}
