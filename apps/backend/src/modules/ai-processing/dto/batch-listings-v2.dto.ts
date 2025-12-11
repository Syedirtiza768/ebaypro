/**
 * DTOs for AI Batch Listings API v2
 */

import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { BatchType } from '../types/batch-listing-shared.types';
import { ThriftClothingItem } from '../types/thrift-clothing-batch.types';
import { MotorPartItem } from '../types/motor-part-batch.types';

export class BatchAnalysisRequestDto {
  @ApiProperty({
    description: 'Array of image URLs or base64 data URLs to analyze',
    example: ['https://example.com/image1.jpg', 'data:image/jpeg;base64,/9j/4AAQ...'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  images: string[];

  @ApiProperty({
    description: 'Type of batch to analyze',
    enum: ['motor_parts', 'thrift_clothes'],
    example: 'thrift_clothes',
  })
  @IsEnum(['motor_parts', 'thrift_clothes'])
  @IsNotEmpty()
  batch_type: BatchType;

  @ApiProperty({
    description: 'Optional notes from seller',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class BatchAnalysisResponseDto {
  @ApiProperty({
    description: 'Type of batch analyzed',
    enum: ['motor_parts', 'thrift_clothes'],
  })
  batch_type: BatchType;

  @ApiProperty({
    description: 'Array of analyzed items (ThriftClothingItem[] or MotorPartItem[])',
    type: 'array',
  })
  items: ThriftClothingItem[] | MotorPartItem[];

  @ApiProperty({
    description: 'Processing time in milliseconds',
  })
  processing_time_ms: number;

  @ApiProperty({
    description: 'Number of items detected/analyzed',
  })
  items_count: number;
}

export class CreateBatchListingsDto {
  @ApiProperty({
    description: 'Type of batch',
    enum: ['motor_parts', 'thrift_clothes'],
  })
  @IsEnum(['motor_parts', 'thrift_clothes'])
  @IsNotEmpty()
  batch_type: BatchType;

  @ApiProperty({
    description: 'Array of items to create listings for',
    type: 'array',
  })
  @IsArray()
  @IsNotEmpty()
  items: any[]; // Will be ThriftClothingItem[] or MotorPartItem[]

  @ApiProperty({
    description: 'Optional batch name',
    required: false,
  })
  @IsOptional()
  @IsString()
  batch_name?: string;
}
