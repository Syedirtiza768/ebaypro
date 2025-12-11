import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { ListingsService } from './listings.service';
import { ListingStatus } from './listing.entity';
import {
  UpdateListingDto,
  ApproveListingDto,
  AddListingSpecificDto,
} from './dto/listing.dto';
import { CreateListingDto } from './dto/create-listing.dto';
import { EbayMotorsCsvService } from '../csv-export/ebay-motors-csv.service';

@ApiTags('listings')
@Controller('listings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ListingsController {
  constructor(
    private listingsService: ListingsService,
    private ebayMotorsCsvService: EbayMotorsCsvService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all user listings' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: ListingStatus })
  async getListings(
    @CurrentUser() user: User,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
    @Query('status') status?: ListingStatus,
  ) {
    return this.listingsService.findUserListings(user.id, page, limit, status);
  }

  @Get('batch/:batchId')
  @ApiOperation({ summary: 'Get listings for a batch' })
  async getBatchListings(@Param('batchId') batchId: string, @CurrentUser() user: User) {
    return this.listingsService.findByBatch(batchId, user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get listing by ID' })
  async getListing(@Param('id') id: string, @CurrentUser() user: User) {
    return this.listingsService.findById(id, user.id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update listing' })
  async updateListing(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() updateDto: UpdateListingDto,
  ) {
    return this.listingsService.updateListing(id, user.id, updateDto);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve listing' })
  async approveListing(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() approveDto: ApproveListingDto,
  ) {
    return this.listingsService.approveListing(id, user.id, approveDto.selectedVariationId);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Reject listing' })
  async rejectListing(@Param('id') id: string, @CurrentUser() user: User) {
    return this.listingsService.rejectListing(id, user.id);
  }

  @Post(':id/specifics')
  @ApiOperation({ summary: 'Add item specific to listing' })
  async addSpecific(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() specificDto: AddListingSpecificDto,
  ) {
    return this.listingsService.addSpecific(id, user.id, specificDto);
  }

  @Put(':id/specifics/:specificId')
  @ApiOperation({ summary: 'Update item specific' })
  async updateSpecific(
    @Param('id') id: string,
    @Param('specificId') specificId: string,
    @CurrentUser() user: User,
    @Body('value') value: string,
  ) {
    return this.listingsService.updateSpecific(id, specificId, user.id, value);
  }

  @Delete(':id/specifics/:specificId')
  @ApiOperation({ summary: 'Delete item specific' })
  async deleteSpecific(
    @Param('id') id: string,
    @Param('specificId') specificId: string,
    @CurrentUser() user: User,
  ) {
    return this.listingsService.deleteSpecific(id, specificId, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete listing' })
  async deleteListing(@Param('id') id: string, @CurrentUser() user: User) {
    return this.listingsService.deleteListing(id, user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new eBay Motors listing' })
  async createListing(@CurrentUser() user: User, @Body() createDto: CreateListingDto) {
    return this.listingsService.createListing(user.id, createDto);
  }

  @Get(':id/csv')
  @ApiOperation({ summary: 'Generate CSV row for listing' })
  async getListingCsv(@Param('id') id: string, @CurrentUser() user: User) {
    const listing = await this.listingsService.findById(id, user.id);
    const csvRow = this.ebayMotorsCsvService.generateCsvRow(listing);
    const csvHeader = this.ebayMotorsCsvService.generateCsvHeader();
    
    return {
      header: csvHeader,
      row: csvRow,
      fullCsv: `${csvHeader}\n${csvRow}`,
    };
  }

  @Post('batch')
  @ApiOperation({ summary: 'Create multiple eBay Motors listings' })
  async createListingBatch(
    @CurrentUser() user: User,
    @Body() createDtos: CreateListingDto[],
  ) {
    return this.listingsService.createListingBatch(user.id, createDtos);
  }

  @Put(':id/vertical-type/:verticalType')
  @ApiOperation({ summary: 'Update listing vertical type' })
  async updateVerticalType(
    @Param('id') id: string,
    @Param('verticalType') verticalType: string,
    @CurrentUser() user: User,
  ) {
    return this.listingsService.updateVerticalType(id, user.id, verticalType);
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'Get listing version history' })
  async getListingVersions(@Param('id') id: string, @CurrentUser() user: User) {
    return this.listingsService.getVersions(id, user.id);
  }
}
