import { IsString, IsOptional, IsObject, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { VerticalType } from '../../../common/enums/vertical-type.enum';

export class CreateBatchDto {
  @ApiProperty({ example: 'Product Images Batch 1', required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({
    enum: VerticalType,
    example: VerticalType.THRIFT_CLOTHES,
    description: 'Vertical type for this batch (THRIFT_CLOTHES or MOTOR_PARTS)',
    required: true,
  })
  @IsEnum(VerticalType)
  verticalType: VerticalType;

  @ApiProperty({ required: false })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
