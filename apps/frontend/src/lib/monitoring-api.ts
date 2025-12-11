import apiClient from './api-client';

// ==================== Types ====================

export interface StoreMetricsSummary {
  totalListings: number;
  activeListings: number;
  healthyListings: number;
  watchListings: number;
  optimizeListings: number;
  criticalListings: number;
  totalImpressions7Day: number;
  totalPageViews7Day: number;
  totalSales7Day: number;
  totalRevenue7Day: number;
  averageHealthScore: number;
  averageCTR: number;
  averageConversionRate: number;
}

export interface ListingPerformanceDetail {
  listingId: string;
  title: string;
  price: number;
  healthScore: number;
  healthState: 'healthy' | 'watch' | 'optimize' | 'critical';
  impressions7Day: number;
  pageViews7Day: number;
  ctr: number;
  watchers: number;
  quantitySold30Day: number;
  revenue30Day: number;
  conversionRate: number;
  recommendations: string[];
  lastUpdated: string;
}

export interface MetricsTrend {
  date: string;
  impressions: number;
  pageViews: number;
  watchers: number;
  sales: number;
  revenue: number;
}

// ==================== API Functions ====================

/**
 * Get store metrics summary
 */
export async function getStoreMetricsSummary(storeId: string): Promise<StoreMetricsSummary> {
  const response = await apiClient.get<StoreMetricsSummary>(`/monitoring/stores/${storeId}/summary`);
  return response.data;
}

/**
 * Get store performance trends
 */
export async function getStoreTrends(storeId: string, days: number = 30): Promise<MetricsTrend[]> {
  const response = await apiClient.get<MetricsTrend[]>(`/monitoring/stores/${storeId}/trends`, {
    params: { days },
  });
  return response.data;
}

/**
 * Get listings needing attention
 */
export async function getListingsNeedingAttention(storeId: string): Promise<ListingPerformanceDetail[]> {
  const response = await apiClient.get<ListingPerformanceDetail[]>(
    `/monitoring/stores/${storeId}/attention-needed`,
  );
  return response.data;
}

/**
 * Get listing performance details
 */
export async function getListingPerformance(listingId: string): Promise<ListingPerformanceDetail> {
  const response = await apiClient.get<ListingPerformanceDetail>(`/monitoring/listings/${listingId}`);
  return response.data;
}

/**
 * Trigger health score refresh
 */
export async function refreshHealthScores(storeId: string): Promise<void> {
  await apiClient.post(`/monitoring/stores/${storeId}/refresh-health`);
}
