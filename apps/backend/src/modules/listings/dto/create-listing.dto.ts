import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsEnum,
  IsArray,
  ValidateNested,
  MaxLength,
  Min,
  Max,
  IsUrl,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ListingFormat, PlacementOnVehicle } from '../../../common/enums/ebay-motors.enum';

export enum ListingCondition {
  NEW = 'New',
  USED = 'Used',
  REMANUFACTURED = 'Remanufactured',
  FOR_PARTS_NOT_WORKING = 'For Parts or Not Working',
}

export class CreateListingFitmentDto {
  @ApiPropertyOptional({ example: '2018' })
  @IsString()
  @IsOptional()
  year?: string;

  @ApiPropertyOptional({ example: 'Toyota' })
  @IsString()
  @IsOptional()
  make?: string;

  @ApiPropertyOptional({ example: 'Camry' })
  @IsString()
  @IsOptional()
  model?: string;

  @ApiPropertyOptional({ example: 'LE' })
  @IsString()
  @IsOptional()
  trim?: string;

  @ApiPropertyOptional({ example: '2.5L L4' })
  @IsString()
  @IsOptional()
  engine?: string;

  @ApiPropertyOptional({ example: 'Standard' })
  @IsString()
  @IsOptional()
  submodel?: string;

  @ApiPropertyOptional({ example: 'FWD' })
  @IsString()
  @IsOptional()
  driveType?: string;

  @ApiPropertyOptional({ example: 'Sedan' })
  @IsString()
  @IsOptional()
  bodyType?: string;

  @ApiPropertyOptional({ example: 'Except hybrid models' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  isVerified?: boolean;
}

export class CreateListingMediaDto {
  @ApiProperty({ example: 'https://example.com/image.jpg' })
  @IsUrl()
  @MaxLength(1000)
  url: string;

  @ApiPropertyOptional({ example: 'image', enum: ['image', 'video'] })
  @IsString()
  @IsOptional()
  type?: string;

  @ApiProperty({ example: 0 })
  @IsNumber()
  @Min(0)
  @Max(23)
  position: number;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;

  @ApiPropertyOptional({ example: 'Control arm front view' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  altText?: string;
}

export class CreateListingSpecificDto {
  @ApiProperty({ example: 'Color' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Black' })
  @IsString()
  value: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isCustom?: boolean;
}

export class CreateListingDto {
  // Core listing fields (REQUIRED)
  @ApiProperty({ example: 'Front Lower Control Arm for Toyota Camry 2018-2020', maxLength: 80 })
  @IsString()
  @MaxLength(80)
  title: string;

  @ApiProperty({ example: '<p>High-quality control arm replacement...</p>' })
  @IsString()
  description: string;

  @ApiProperty({ example: '33591', description: 'eBay category ID for control arms' })
  @IsString()
  ebayCategoryId: string;

  @ApiProperty({ enum: ListingCondition, example: ListingCondition.NEW })
  @IsEnum(ListingCondition)
  condition: ListingCondition;

  @ApiProperty({ enum: ListingFormat, example: ListingFormat.FIXED_PRICE })
  @IsEnum(ListingFormat)
  listingFormat: ListingFormat;

  @ApiProperty({ example: 89.99 })
  @IsNumber()
  @Min(0.01)
  price: number;

  // Optional core fields
  @ApiPropertyOptional({ example: 'OEM Quality Replacement Part', maxLength: 55 })
  @IsString()
  @IsOptional()
  @MaxLength(55)
  subtitle?: string;

  @ApiPropertyOptional({ example: 10 })
  @IsNumber()
  @IsOptional()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({ example: 'USA' })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiPropertyOptional({ example: 'Los Angeles, CA' })
  @IsString()
  @IsOptional()
  itemLocation?: string;

  @ApiPropertyOptional({ example: 'CTRL-ARM-001' })
  @IsString()
  @IsOptional()
  sku?: string;

  @ApiPropertyOptional({ example: '123456789012' })
  @IsString()
  @IsOptional()
  upc?: string;

  @ApiPropertyOptional({ example: '1234567890123' })
  @IsString()
  @IsOptional()
  ean?: string;

  @ApiPropertyOptional({ example: 'Performance Parts', description: 'eBay store category' })
  @IsString()
  @IsOptional()
  storeCategory?: string;

  @ApiPropertyOptional({ example: '30', description: 'Listing duration in days' })
  @IsNumber()
  @IsOptional()
  duration?: number;

  @ApiPropertyOptional({ example: 'Excellent condition used part with minor cosmetic wear' })
  @IsString()
  @IsOptional()
  conditionDescription?: string;

  // eBay Motors-specific fields (REQUIRED for most parts)
  @ApiProperty({ example: 'Moog' })
  @IsString()
  brand: string;

  @ApiProperty({ example: 'RK620285' })
  @IsString()
  manufacturerPartNumber: string; // MPN

  @ApiPropertyOptional({ example: '48068-06210,48069-06210', description: 'Comma-separated OE/OEM part numbers' })
  @IsString()
  @IsOptional()
  oeOemPartNumbers?: string;

  @ApiPropertyOptional({ example: 'K620285,EV800285', description: 'Comma-separated interchange part numbers' })
  @IsString()
  @IsOptional()
  interchangePartNumbers?: string;

  @ApiPropertyOptional({ example: 'Control Arm' })
  @IsString()
  @IsOptional()
  partType?: string;

  @ApiPropertyOptional({ enum: PlacementOnVehicle, example: PlacementOnVehicle.FRONT_LEFT })
  @IsEnum(PlacementOnVehicle)
  @IsOptional()
  placementOnVehicle?: PlacementOnVehicle;

  @ApiPropertyOptional({ example: 'Lifetime Warranty' })
  @IsString()
  @IsOptional()
  warranty?: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  performancePart?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  universalFitment?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  vintagePart?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  classicPart?: boolean;

  @ApiPropertyOptional({ example: 'Steel' })
  @IsString()
  @IsOptional()
  material?: string;

  @ApiPropertyOptional({ example: 'Powder Coated' })
  @IsString()
  @IsOptional()
  finish?: string;

  @ApiPropertyOptional({ example: 'USA' })
  @IsString()
  @IsOptional()
  countryOfManufacture?: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  customBundle?: boolean;

  @ApiPropertyOptional({ example: 'Includes bushings and hardware' })
  @IsString()
  @IsOptional()
  bundleDescription?: string;

  // Compliance & policy fields
  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  hazmat?: boolean;

  @ApiPropertyOptional({ example: 'Meets EPA emission standards' })
  @IsString()
  @IsOptional()
  epaWarnings?: string;

  @ApiPropertyOptional({ example: 'WARNING: Cancer and Reproductive Harm' })
  @IsString()
  @IsOptional()
  prop65Warnings?: string;

  @ApiPropertyOptional({ example: 25.00 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  coreCharge?: number;

  @ApiPropertyOptional({ example: 'No major defects, normal wear' })
  @IsString()
  @IsOptional()
  usedPartConditionNotes?: string;

  // Pricing & shipping
  @ApiPropertyOptional({ example: 12.99 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  shippingCost?: number;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  freeShipping?: boolean;

  @ApiPropertyOptional({ example: 'USPS Priority Mail' })
  @IsString()
  @IsOptional()
  shippingService?: string;

  @ApiPropertyOptional({ example: 3 })
  @IsNumber()
  @IsOptional()
  handlingTime?: number;

  // Return policy
  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  returnsAccepted?: boolean;

  @ApiPropertyOptional({ example: 30 })
  @IsNumber()
  @IsOptional()
  returnPeriod?: number;

  @ApiPropertyOptional({ example: 'Buyer' })
  @IsString()
  @IsOptional()
  returnShippingPaidBy?: string;

  @ApiPropertyOptional({ example: 10.00, description: 'Restocking fee percentage' })
  @IsNumber()
  @IsOptional()
  restockingFee?: number;

  // Best offer settings
  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  bestOfferEnabled?: boolean;

  @ApiPropertyOptional({ example: 75.00 })
  @IsNumber()
  @IsOptional()
  bestOfferMinPrice?: number;

  @ApiPropertyOptional({ example: 85.00 })
  @IsNumber()
  @IsOptional()
  bestOfferAutoAccept?: number;

  @ApiPropertyOptional({ example: 60.00 })
  @IsNumber()
  @IsOptional()
  bestOfferAutoDecline?: number;

  // Fitment (Vehicle compatibility)
  @ApiPropertyOptional({ type: [CreateListingFitmentDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateListingFitmentDto)
  @IsOptional()
  fitment?: CreateListingFitmentDto[];

  // Media (images/videos)
  @ApiPropertyOptional({ type: [CreateListingMediaDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateListingMediaDto)
  @IsOptional()
  media?: CreateListingMediaDto[];

  // Item specifics (additional key-value pairs)
  @ApiPropertyOptional({ type: [CreateListingSpecificDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateListingSpecificDto)
  @IsOptional()
  specifics?: CreateListingSpecificDto[];

  @ApiPropertyOptional({ example: 'MOTOR_PARTS' })
  @IsString()
  @IsOptional()
  verticalType?: string;
}

export class UpdateListingDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  @MaxLength(80)
  title?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Min(0.01)
  price?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  brand?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  manufacturerPartNumber?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  oeOemPartNumbers?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  interchangePartNumbers?: string;

  @ApiPropertyOptional()
  @IsEnum(PlacementOnVehicle)
  @IsOptional()
  placementOnVehicle?: PlacementOnVehicle;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  warranty?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  performancePart?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  universalFitment?: boolean;

  @ApiPropertyOptional({ type: [CreateListingFitmentDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateListingFitmentDto)
  @IsOptional()
  fitment?: CreateListingFitmentDto[];

  @ApiPropertyOptional({ type: [CreateListingMediaDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateListingMediaDto)
  @IsOptional()
  media?: CreateListingMediaDto[];

  @ApiPropertyOptional({ type: [CreateListingSpecificDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateListingSpecificDto)
  @IsOptional()
  specifics?: CreateListingSpecificDto[];

  @ApiPropertyOptional({ description: 'Extra item specifics for flexible eBay fields (JSONB)' })
  @IsOptional()
  extraItemSpecifics?: any;

  @ApiPropertyOptional({ description: 'Compatible vehicles for motor parts (JSONB)' })
  @IsOptional()
  compatibleVehicles?: any;

  @ApiPropertyOptional({ description: 'Clothing measurements for thrift items (JSONB)' })
  @IsOptional()
  clothingMeasurements?: any;

  @ApiPropertyOptional({ description: 'General batch metadata (JSONB)' })
  @IsOptional()
  batchMetadata?: any;
}
