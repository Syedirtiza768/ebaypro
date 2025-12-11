import { Injectable, NotFoundException, ForbiddenException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Store, StoreSettings, EbayOAuthTokens, EbaySellerInfo } from './store.entity';
import { StoreUser } from './store-user.entity';
import { CreateStoreDto, UpdateStoreDto } from './dto';
import { StoreStatus, StoreUserRole } from '../../common/enums/store.enum';

@Injectable()
export class StoresService {
  private readonly logger = new Logger(StoresService.name);

  constructor(
    @InjectRepository(Store)
    private readonly storesRepository: Repository<Store>,
    @InjectRepository(StoreUser)
    private readonly storeUsersRepository: Repository<StoreUser>,
  ) {}

  /**
   * Create a new store for a user
   */
  async create(userId: string, createStoreDto: CreateStoreDto): Promise<Store> {
    const store = this.storesRepository.create({
      ...createStoreDto,
      userId,
      status: StoreStatus.PENDING_SETUP,
      settings: {
        ...this.getDefaultSettings(),
        ...createStoreDto.settings,
      },
    });

    const savedStore = await this.storesRepository.save(store);

    // Create owner store_user record
    const storeUser = this.storeUsersRepository.create({
      storeId: savedStore.id,
      userId,
      role: StoreUserRole.OWNER,
      isActive: true,
      acceptedAt: new Date(),
    });
    await this.storeUsersRepository.save(storeUser);

    this.logger.log(`Store created: ${savedStore.id} for user: ${userId}`);
    return savedStore;
  }

  /**
   * Get all stores for a user
   */
  async findAllForUser(userId: string): Promise<Store[]> {
    // Get stores where user is owner OR has store_user access
    const storeUsers = await this.storeUsersRepository.find({
      where: { userId, isActive: true },
      relations: ['store'],
    });

    return storeUsers.map(su => su.store);
  }

  /**
   * Find a store by ID with permission check
   */
  async findOne(storeId: string, userId: string): Promise<Store> {
    const store = await this.storesRepository.findOne({
      where: { id: storeId },
    });

    if (!store) {
      throw new NotFoundException(`Store not found: ${storeId}`);
    }

    // Check if user has access
    const hasAccess = await this.userHasAccessToStore(storeId, userId);
    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this store');
    }

    return store;
  }

  /**
   * Update a store
   */
  async update(storeId: string, userId: string, updateStoreDto: UpdateStoreDto): Promise<Store> {
    const store = await this.findOne(storeId, userId);

    // Check if user has manager+ access
    const role = await this.getUserRoleForStore(storeId, userId);
    if (role !== StoreUserRole.OWNER && role !== StoreUserRole.MANAGER) {
      throw new ForbiddenException('You do not have permission to update this store');
    }

    // Merge settings if provided
    if (updateStoreDto.settings) {
      store.settings = {
        ...store.settings,
        ...updateStoreDto.settings,
      };
      delete updateStoreDto.settings;
    }

    Object.assign(store, updateStoreDto);
    return this.storesRepository.save(store);
  }

  /**
   * Delete a store (soft delete - deactivate)
   */
  async remove(storeId: string, userId: string): Promise<void> {
    const store = await this.findOne(storeId, userId);

    // Only owner can delete
    const role = await this.getUserRoleForStore(storeId, userId);
    if (role !== StoreUserRole.OWNER) {
      throw new ForbiddenException('Only the store owner can delete the store');
    }

    store.status = StoreStatus.DEACTIVATED;
    await this.storesRepository.save(store);
    this.logger.log(`Store deactivated: ${storeId}`);
  }

  /**
   * Connect store to eBay (OAuth callback handler)
   */
  async connectEbay(storeId: string, userId: string, tokens: EbayOAuthTokens): Promise<Store> {
    const store = await this.findOne(storeId, userId);

    store.ebayTokens = tokens;
    store.ebayConnected = true;
    store.ebayConnectedAt = new Date();
    store.ebayTokenLastRefreshed = new Date();

    // Update status if was pending
    if (store.status === StoreStatus.PENDING_SETUP) {
      store.status = StoreStatus.ACTIVE;
    }

    const savedStore = await this.storesRepository.save(store);
    this.logger.log(`Store connected to eBay: ${storeId}`);
    return savedStore;
  }

  /**
   * Disconnect store from eBay
   */
  async disconnectEbay(storeId: string, userId: string): Promise<Store> {
    const store = await this.findOne(storeId, userId);

    store.ebayTokens = null;
    store.ebaySellerInfo = null;
    store.ebayConnected = false;
    store.ebayConnectedAt = null;

    return this.storesRepository.save(store);
  }

  /**
   * Refresh eBay OAuth tokens
   */
  async refreshEbayTokens(storeId: string, newTokens: EbayOAuthTokens): Promise<Store> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });
    if (!store) {
      throw new NotFoundException(`Store not found: ${storeId}`);
    }

    store.ebayTokens = newTokens;
    store.ebayTokenLastRefreshed = new Date();

    return this.storesRepository.save(store);
  }

  /**
   * Update eBay seller info
   */
  async updateSellerInfo(storeId: string, sellerInfo: EbaySellerInfo): Promise<Store> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });
    if (!store) {
      throw new NotFoundException(`Store not found: ${storeId}`);
    }

    store.ebaySellerInfo = sellerInfo;
    return this.storesRepository.save(store);
  }

  /**
   * Get stores needing token refresh
   */
  async getStoresNeedingTokenRefresh(beforeDate: Date): Promise<Store[]> {
    return this.storesRepository
      .createQueryBuilder('store')
      .where('store.ebayConnected = :connected', { connected: true })
      .andWhere('store.status = :status', { status: StoreStatus.ACTIVE })
      .andWhere('store.ebayTokenLastRefreshed < :beforeDate', { beforeDate })
      .getMany();
  }

  /**
   * Update store statistics
   */
  async updateStats(storeId: string, stats: {
    totalListings?: number;
    activeListings?: number;
    totalSales?: number;
    totalRevenue?: number;
  }): Promise<Store> {
    const store = await this.storesRepository.findOne({ where: { id: storeId } });
    if (!store) {
      throw new NotFoundException(`Store not found: ${storeId}`);
    }

    if (stats.totalListings !== undefined) store.totalListings = stats.totalListings;
    if (stats.activeListings !== undefined) store.activeListings = stats.activeListings;
    if (stats.totalSales !== undefined) store.totalSales = stats.totalSales;
    if (stats.totalRevenue !== undefined) store.totalRevenue = stats.totalRevenue;
    store.lastSyncedAt = new Date();

    return this.storesRepository.save(store);
  }

  // ==================== Store User Management ====================

  /**
   * Invite a user to a store
   */
  async inviteUser(
    storeId: string,
    inviterUserId: string,
    inviteeUserId: string,
    role: StoreUserRole,
  ): Promise<StoreUser> {
    // Verify inviter has permission
    const inviterRole = await this.getUserRoleForStore(storeId, inviterUserId);
    if (inviterRole !== StoreUserRole.OWNER && inviterRole !== StoreUserRole.MANAGER) {
      throw new ForbiddenException('You do not have permission to invite users');
    }

    // Can't invite as owner
    if (role === StoreUserRole.OWNER) {
      throw new BadRequestException('Cannot invite users as owner');
    }

    // Check if user already exists
    const existing = await this.storeUsersRepository.findOne({
      where: { storeId, userId: inviteeUserId },
    });
    if (existing) {
      throw new BadRequestException('User already has access to this store');
    }

    const storeUser = this.storeUsersRepository.create({
      storeId,
      userId: inviteeUserId,
      role,
      isActive: true,
      invitedAt: new Date(),
      invitedByUserId: inviterUserId,
    });

    return this.storeUsersRepository.save(storeUser);
  }

  /**
   * Remove a user from a store
   */
  async removeUser(storeId: string, requestorUserId: string, targetUserId: string): Promise<void> {
    // Verify requestor has permission
    const requestorRole = await this.getUserRoleForStore(storeId, requestorUserId);
    if (requestorRole !== StoreUserRole.OWNER && requestorRole !== StoreUserRole.MANAGER) {
      throw new ForbiddenException('You do not have permission to remove users');
    }

    // Can't remove owner
    const targetRole = await this.getUserRoleForStore(storeId, targetUserId);
    if (targetRole === StoreUserRole.OWNER) {
      throw new BadRequestException('Cannot remove the store owner');
    }

    const storeUser = await this.storeUsersRepository.findOne({
      where: { storeId, userId: targetUserId },
    });
    if (!storeUser) {
      throw new NotFoundException('User not found in store');
    }

    await this.storeUsersRepository.remove(storeUser);
  }

  /**
   * Get all users for a store
   */
  async getStoreUsers(storeId: string, requestorUserId: string): Promise<StoreUser[]> {
    // Verify requestor has access
    const hasAccess = await this.userHasAccessToStore(storeId, requestorUserId);
    if (!hasAccess) {
      throw new ForbiddenException('You do not have access to this store');
    }

    return this.storeUsersRepository.find({
      where: { storeId, isActive: true },
      relations: ['user'],
    });
  }

  /**
   * Update a user's role in a store
   */
  async updateUserRole(
    storeId: string,
    requestorUserId: string,
    targetUserId: string,
    newRole: StoreUserRole,
  ): Promise<StoreUser> {
    // Only owner can change roles
    const requestorRole = await this.getUserRoleForStore(storeId, requestorUserId);
    if (requestorRole !== StoreUserRole.OWNER) {
      throw new ForbiddenException('Only the store owner can change user roles');
    }

    // Can't change owner role
    if (requestorUserId === targetUserId) {
      throw new BadRequestException('Cannot change your own role');
    }

    if (newRole === StoreUserRole.OWNER) {
      throw new BadRequestException('Cannot promote users to owner');
    }

    const storeUser = await this.storeUsersRepository.findOne({
      where: { storeId, userId: targetUserId },
    });
    if (!storeUser) {
      throw new NotFoundException('User not found in store');
    }

    storeUser.role = newRole;
    return this.storeUsersRepository.save(storeUser);
  }

  // ==================== Helper Methods ====================

  private async userHasAccessToStore(storeId: string, userId: string): Promise<boolean> {
    const storeUser = await this.storeUsersRepository.findOne({
      where: { storeId, userId, isActive: true },
    });
    return !!storeUser;
  }

  private async getUserRoleForStore(storeId: string, userId: string): Promise<StoreUserRole | null> {
    const storeUser = await this.storeUsersRepository.findOne({
      where: { storeId, userId, isActive: true },
    });
    return storeUser?.role ?? null;
  }

  private getDefaultSettings(): StoreSettings {
    return {
      defaultVerticalType: 'THRIFT_CLOTHES' as any,
      pricingStrategy: 'balanced' as any,
      automationLevel: 'semi_auto' as any,
      abTestingEnabled: false,
      abTestingAggressiveness: 50,
      autoApplyRecommendations: false,
      priceCooldownHours: 24,
      titleCooldownHours: 48,
      descriptionCooldownHours: 72,
      lowImpressionsThreshold: 100,
      lowCtrThreshold: 1.0,
      healthScoreOptimizeThreshold: 50,
      healthScoreCriticalThreshold: 30,
    };
  }
}
