import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { StoresService } from './stores.service';
import { CreateStoreDto, UpdateStoreDto } from './dto';
import { Store } from './store.entity';
import { StoreUser } from './store-user.entity';
import { StoreUserRole } from '../../common/enums/store.enum';

@Controller('stores')
@UseGuards(JwtAuthGuard)
export class StoresController {
  private readonly logger = new Logger(StoresController.name);

  constructor(private readonly storesService: StoresService) {}

  /**
   * Create a new store
   */
  @Post()
  async create(
    @CurrentUser() user: { userId: string },
    @Body() createStoreDto: CreateStoreDto,
  ): Promise<Store> {
    this.logger.log(`Creating store for user: ${user.userId}`);
    return this.storesService.create(user.userId, createStoreDto);
  }

  /**
   * Get all stores for the current user
   */
  @Get()
  async findAll(@CurrentUser() user: { userId: string }): Promise<Store[]> {
    return this.storesService.findAllForUser(user.userId);
  }

  /**
   * Get a specific store by ID
   */
  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ): Promise<Store> {
    return this.storesService.findOne(id, user.userId);
  }

  /**
   * Update a store
   */
  @Put(':id')
  async update(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
    @Body() updateStoreDto: UpdateStoreDto,
  ): Promise<Store> {
    return this.storesService.update(id, user.userId, updateStoreDto);
  }

  /**
   * Delete (deactivate) a store
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ): Promise<void> {
    return this.storesService.remove(id, user.userId);
  }

  // ==================== eBay OAuth Endpoints ====================

  /**
   * Get eBay OAuth URL for connecting a store
   * This will redirect to eBay's consent page
   */
  @Get(':id/ebay/connect')
  async getEbayConnectUrl(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ): Promise<{ authUrl: string }> {
    // Verify user has access to store
    await this.storesService.findOne(id, user.userId);

    // Generate OAuth URL with state containing storeId
    // In production, this would use eBay SDK
    const ebayAuthUrl = `https://auth.ebay.com/oauth2/authorize`;
    const clientId = process.env.EBAY_CLIENT_ID;
    const redirectUri = encodeURIComponent(process.env.EBAY_REDIRECT_URI || '');
    const state = Buffer.from(JSON.stringify({ storeId: id, userId: user.userId })).toString('base64');
    const scope = encodeURIComponent('https://api.ebay.com/oauth/api_scope/sell.inventory https://api.ebay.com/oauth/api_scope/sell.marketing');

    const authUrl = `${ebayAuthUrl}?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&state=${state}&scope=${scope}`;

    return { authUrl };
  }

  /**
   * eBay OAuth callback (called after user authorizes)
   * In practice, this would be a separate endpoint without auth for the callback
   */
  @Post(':id/ebay/callback')
  async ebayCallback(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
    @Body() body: { code: string },
  ): Promise<Store> {
    // In production, exchange code for tokens using eBay API
    // For now, simulate token storage
    const tokens = {
      accessToken: `simulated_access_token_${Date.now()}`,
      refreshToken: `simulated_refresh_token_${Date.now()}`,
      accessTokenExpiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours
      refreshTokenExpiresAt: new Date(Date.now() + 18 * 30 * 24 * 60 * 60 * 1000), // 18 months
      tokenType: 'Bearer',
    };

    return this.storesService.connectEbay(id, user.userId, tokens);
  }

  /**
   * Disconnect store from eBay
   */
  @Post(':id/ebay/disconnect')
  async disconnectEbay(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ): Promise<Store> {
    return this.storesService.disconnectEbay(id, user.userId);
  }

  // ==================== Store User Management ====================

  /**
   * Get all users with access to a store
   */
  @Get(':id/users')
  async getStoreUsers(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ): Promise<StoreUser[]> {
    return this.storesService.getStoreUsers(id, user.userId);
  }

  /**
   * Invite a user to a store
   */
  @Post(':id/users')
  async inviteUser(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
    @Body() body: { userId: string; role: StoreUserRole },
  ): Promise<StoreUser> {
    return this.storesService.inviteUser(id, user.userId, body.userId, body.role);
  }

  /**
   * Update a user's role in a store
   */
  @Put(':id/users/:userId')
  async updateUserRole(
    @Param('id') id: string,
    @Param('userId') targetUserId: string,
    @CurrentUser() user: { userId: string },
    @Body() body: { role: StoreUserRole },
  ): Promise<StoreUser> {
    return this.storesService.updateUserRole(id, user.userId, targetUserId, body.role);
  }

  /**
   * Remove a user from a store
   */
  @Delete(':id/users/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeUser(
    @Param('id') id: string,
    @Param('userId') targetUserId: string,
    @CurrentUser() user: { userId: string },
  ): Promise<void> {
    return this.storesService.removeUser(id, user.userId, targetUserId);
  }
}
