import apiClient from './api-client';

// ==================== Types ====================

export interface Store {
  id: string;
  name: string;
  description?: string;
  status: 'pending_setup' | 'active' | 'suspended' | 'deactivated';
  ebayConnected: boolean;
  ebayConnectedAt?: string;
  ebayMarketplace?: string;
  settings: StoreSettings;
  totalListings: number;
  activeListings: number;
  totalSales: number;
  totalRevenue: number;
  createdAt: string;
  lastSyncedAt?: string;
}

export interface StoreSettings {
  defaultVerticalType: string;
  pricingStrategy: 'aggressive' | 'balanced' | 'high_margin';
  automationLevel: 'manual' | 'semi_auto' | 'full_auto';
  abTestingEnabled: boolean;
  abTestingAggressiveness: number;
  autoApplyRecommendations: boolean;
  priceCooldownHours: number;
  titleCooldownHours: number;
  descriptionCooldownHours: number;
  lowImpressionsThreshold: number;
  lowCtrThreshold: number;
  healthScoreOptimizeThreshold: number;
  healthScoreCriticalThreshold: number;
}

export interface StoreUser {
  id: string;
  storeId: string;
  userId: string;
  role: 'owner' | 'manager' | 'lister' | 'viewer';
  isActive: boolean;
  createdAt: string;
  user?: {
    id: string;
    email: string;
    name?: string;
  };
}

export interface CreateStoreDto {
  name: string;
  description?: string;
  settings?: Partial<StoreSettings>;
}

export interface UpdateStoreDto {
  name?: string;
  description?: string;
  settings?: Partial<StoreSettings>;
}

// ==================== API Functions ====================

/**
 * Get all stores for the current user
 */
export async function getStores(): Promise<Store[]> {
  const response = await apiClient.get<Store[]>('/stores');
  return response.data;
}

/**
 * Get a single store by ID
 */
export async function getStore(storeId: string): Promise<Store> {
  const response = await apiClient.get<Store>(`/stores/${storeId}`);
  return response.data;
}

/**
 * Create a new store
 */
export async function createStore(data: CreateStoreDto): Promise<Store> {
  const response = await apiClient.post<Store>('/stores', data);
  return response.data;
}

/**
 * Update a store
 */
export async function updateStore(storeId: string, data: UpdateStoreDto): Promise<Store> {
  const response = await apiClient.put<Store>(`/stores/${storeId}`, data);
  return response.data;
}

/**
 * Delete (deactivate) a store
 */
export async function deleteStore(storeId: string): Promise<void> {
  await apiClient.delete(`/stores/${storeId}`);
}

/**
 * Get eBay OAuth URL for connecting
 */
export async function getEbayConnectUrl(storeId: string): Promise<{ authUrl: string }> {
  const response = await apiClient.get<{ authUrl: string }>(`/stores/${storeId}/ebay/connect`);
  return response.data;
}

/**
 * Connect store to eBay (callback handler)
 */
export async function connectEbay(storeId: string, code: string): Promise<Store> {
  const response = await apiClient.post<Store>(`/stores/${storeId}/ebay/callback`, { code });
  return response.data;
}

/**
 * Disconnect store from eBay
 */
export async function disconnectEbay(storeId: string): Promise<Store> {
  const response = await apiClient.post<Store>(`/stores/${storeId}/ebay/disconnect`);
  return response.data;
}

/**
 * Get store users
 */
export async function getStoreUsers(storeId: string): Promise<StoreUser[]> {
  const response = await apiClient.get<StoreUser[]>(`/stores/${storeId}/users`);
  return response.data;
}

/**
 * Invite a user to a store
 */
export async function inviteStoreUser(
  storeId: string,
  userId: string,
  role: StoreUser['role'],
): Promise<StoreUser> {
  const response = await apiClient.post<StoreUser>(`/stores/${storeId}/users`, { userId, role });
  return response.data;
}

/**
 * Update a user's role
 */
export async function updateStoreUserRole(
  storeId: string,
  userId: string,
  role: StoreUser['role'],
): Promise<StoreUser> {
  const response = await apiClient.put<StoreUser>(`/stores/${storeId}/users/${userId}`, { role });
  return response.data;
}

/**
 * Remove a user from a store
 */
export async function removeStoreUser(storeId: string, userId: string): Promise<void> {
  await apiClient.delete(`/stores/${storeId}/users/${userId}`);
}
