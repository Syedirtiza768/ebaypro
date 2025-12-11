import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PublishingService, PublishResult } from './publishing.service';
import { ListingPublishStatus } from '../../common/enums/listing.enum';

@Controller('publishing')
@UseGuards(JwtAuthGuard)
export class PublishingController {
  private readonly logger = new Logger(PublishingController.name);

  constructor(private readonly publishingService: PublishingService) {}

  /**
   * Publish a single listing to eBay (immediate)
   */
  @Post('listings/:listingId/publish')
  async publishListing(
    @Param('listingId') listingId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<PublishResult> {
    return this.publishingService.publishListing(listingId);
  }

  /**
   * Queue a listing for publishing (background)
   */
  @Post('listings/:listingId/queue-publish')
  async queuePublish(
    @Param('listingId') listingId: string,
    @CurrentUser() user: { userId: string },
  ) {
    const job = await this.publishingService.queuePublish(listingId);
    return { jobId: job.id, status: 'queued' };
  }

  /**
   * Revise a published listing (immediate)
   */
  @Post('listings/:listingId/revise')
  async reviseListing(
    @Param('listingId') listingId: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.publishingService.reviseListing(listingId);
  }

  /**
   * Queue a revision (background)
   */
  @Post('listings/:listingId/queue-revise')
  async queueRevision(
    @Param('listingId') listingId: string,
    @CurrentUser() user: { userId: string },
  ) {
    const job = await this.publishingService.queueRevision(listingId);
    return { jobId: job.id, status: 'queued' };
  }

  /**
   * End a listing on eBay
   */
  @Post('listings/:listingId/end')
  async endListing(
    @Param('listingId') listingId: string,
    @Body() body: { reason?: string },
    @CurrentUser() user: { userId: string },
  ) {
    return this.publishingService.endListing(listingId, body.reason);
  }

  /**
   * Bulk publish multiple listings
   */
  @Post('bulk/publish')
  async bulkPublish(
    @Body() body: { listingIds: string[] },
    @CurrentUser() user: { userId: string },
  ) {
    return this.publishingService.bulkPublish(body.listingIds);
  }

  /**
   * Get publish status for multiple listings
   */
  @Post('bulk/status')
  async getBulkStatus(
    @Body() body: { listingIds: string[] },
    @CurrentUser() user: { userId: string },
  ): Promise<Record<string, ListingPublishStatus>> {
    return this.publishingService.getBulkStatus(body.listingIds);
  }
}
