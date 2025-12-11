import { IsString, IsNotEmpty, IsOptional, MaxLength, IsEnum, IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PricingStrategy, AutomationLevel } from '../../../common/enums/store.enum';
import { VerticalType } from '../../../common/enums/vertical-type.enum';

export class StoreSettingsDto {
  @IsOptional()
  @IsEnum(VerticalType)
  defaultVerticalType?: VerticalType;

  @IsOptional()
  @IsEnum(PricingStrategy)
  pricingStrategy?: PricingStrategy;

  @IsOptional()
  @IsEnum(AutomationLevel)
  automationLevel?: AutomationLevel;

  @IsOptional()
  abTestingEnabled?: boolean;

  @IsOptional()
  abTestingAggressiveness?: number;

  @IsOptional()
  autoApplyRecommendations?: boolean;

  @IsOptional()
  priceCooldownHours?: number;

  @IsOptional()
  titleCooldownHours?: number;

  @IsOptional()
  descriptionCooldownHours?: number;
}

export class CreateStoreDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => StoreSettingsDto)
  settings?: StoreSettingsDto;
}
