import { IsString, IsNumber, IsEnum, IsOptional, IsBoolean, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ListingCondition } from '../listing.entity';

export class UpdateListingDto {
  @ApiProperty({ maxLength: 80, required: false })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({ maxLength: 55, required: false })
  @IsString()
  @IsOptional()
  subtitle?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  price?: number;

  @ApiProperty({ enum: ListingCondition, required: false })
  @IsEnum(ListingCondition)
  @IsOptional()
  condition?: ListingCondition;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  conditionDescription?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  quantity?: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  sku?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  shippingCost?: number;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  freeShipping?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  returnsAccepted?: boolean;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  returnPeriod?: number;

  @ApiProperty({ required: false, type: [String] })
  @IsArray()
  @IsOptional()
  seoKeywords?: string[];
}

export class ApproveListingDto {
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  selectedVariationId?: string;
}

export class AddListingSpecificDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsString()
  value: string;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;
}
