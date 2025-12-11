import { IsArray, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ExportListingsDto {
  @ApiProperty({ type: [String], example: ['listing-id-1', 'listing-id-2'] })
  @IsArray()
  @IsString({ each: true })
  listingIds: string[];
}
