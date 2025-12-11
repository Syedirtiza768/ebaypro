// eBay Motors listing types matching backend DTOs

export enum ListingCondition {
  NEW = 'New',
  USED = 'Used',
  REMANUFACTURED = 'Remanufactured',
  FOR_PARTS_NOT_WORKING = 'For Parts or Not Working',
}

export enum ListingFormat {
  FIXED_PRICE = 'FixedPrice',
  AUCTION = 'Auction',
}

export enum PlacementOnVehicle {
  FRONT = 'Front',
  REAR = 'Rear',
  LEFT = 'Left',
  RIGHT = 'Right',
  FRONT_LEFT = 'Front Left',
  FRONT_RIGHT = 'Front Right',
  REAR_LEFT = 'Rear Left',
  REAR_RIGHT = 'Rear Right',
  UPPER = 'Upper',
  LOWER = 'Lower',
  CENTER = 'Center',
  NOT_APPLICABLE = 'Not Applicable',
}

export interface ListingFitment {
  id?: string;
  year?: string;
  make?: string;
  model?: string;
  trim?: string;
  engine?: string;
  submodel?: string;
  driveType?: string;
  bodyType?: string;
  notes?: string;
  isVerified?: boolean;
}

export interface ListingMedia {
  id?: string;
  url: string;
  type?: 'image' | 'video';
  position: number;
  isPrimary?: boolean;
  altText?: string;
}

export interface ListingSpecific {
  id?: string;
  name: string;
  value: string;
  isRequired?: boolean;
  isCustom?: boolean;
}

export interface EbayMotorsListing {
  id?: string;
  
  // Core listing fields
  title: string;
  subtitle?: string;
  description: string;
  ebayCategoryId: string;
  condition: ListingCondition;
  listingFormat: ListingFormat;
  price: number;
  quantity?: number;
  country?: string;
  itemLocation?: string;
  sku?: string;
  upc?: string;
  ean?: string;
  isbn?: string;
  storeCategory?: string;
  duration?: number;
  conditionDescription?: string;

  // eBay Motors-specific fields
  brand: string;
  manufacturerPartNumber: string; // MPN
  oeOemPartNumbers?: string;
  interchangePartNumbers?: string;
  partType?: string;
  placementOnVehicle?: PlacementOnVehicle;
  warranty?: string;
  performancePart?: boolean;
  universalFitment?: boolean;
  vintagePart?: boolean;
  classicPart?: boolean;
  material?: string;
  finish?: string;
  countryOfManufacture?: string;
  customBundle?: boolean;
  bundleDescription?: string;

  // Compliance & policy
  hazmat?: boolean;
  epaWarnings?: string;
  prop65Warnings?: string;
  coreCharge?: number;
  usedPartConditionNotes?: string;

  // Pricing & shipping
  shippingCost?: number;
  freeShipping?: boolean;
  shippingService?: string;
  handlingTime?: number;

  // Return policy
  returnsAccepted?: boolean;
  returnPeriod?: number;
  returnShippingPaidBy?: string;
  restockingFee?: number;

  // Best offer
  bestOfferEnabled?: boolean;
  bestOfferMinPrice?: number;
  bestOfferAutoAccept?: number;
  bestOfferAutoDecline?: number;

  // Relations
  fitment?: ListingFitment[];
  media?: ListingMedia[];
  specifics?: ListingSpecific[];

  // Metadata
  verticalType?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateListingRequest extends Omit<EbayMotorsListing, 'id' | 'createdAt' | 'updatedAt' | 'status'> {}

export interface UpdateListingRequest extends Partial<CreateListingRequest> {}

export interface ListingCsvResponse {
  header: string;
  row: string;
  fullCsv: string;
}
