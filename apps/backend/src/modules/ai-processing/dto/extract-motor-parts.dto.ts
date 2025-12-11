import { IsArray, IsOptional, IsString, ArrayMinSize } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ExtractMotorPartsDto {
  @ApiProperty({
    description: 'Array of image URLs (S3 URLs, public URLs, or data URIs)',
    example: [
      'https://example.com/motor-part-1.jpg',
      'https://example.com/motor-part-2.jpg',
    ],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one image URL is required' })
  @IsString({ each: true })
  images: string[];

  @ApiProperty({
    description: 'Optional seller notes or additional text about the part',
    example: 'Removed from 2018 Honda Accord, 50k miles, works perfectly',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    description: 'Optional SKU to attach to the listing',
    example: 'CTRL-ARM-001',
    required: false,
  })
  @IsOptional()
  @IsString()
  sku?: string;
}
