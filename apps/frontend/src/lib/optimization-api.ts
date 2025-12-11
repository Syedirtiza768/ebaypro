import apiClient from './api-client';

// ==================== Types ====================

export interface OptimizationSummary {
  storeId: string;
  pendingApproval: number;
  approved: number;
  applied: number;
  rejected: number;
  activeExperiments: number;
  listingsWithOpportunities: number;
}

export interface OptimizationOpportunity {
  listingId: string;
  trigger: OptimizationTrigger;
  triggerDetails: string;
  dimensions: OptimizationDimension[];
  priority: 'high' | 'medium' | 'low';
  currentValue?: any;
  suggestedAction?: string;
  estimatedImpact?: string;
}

export interface OptimizationActionDetail {
  id: string;
  listingId: string;
  listingTitle: string;
  trigger: OptimizationTrigger;
  dimensions: OptimizationDimension[];
  status: OptimizationActionStatus;
  changes: Record<string, { before: any; after: any }>;
  aiReasoning: string;
  isAbTest: boolean;
  createdAt: string;
  expiresAt: string | null;
}

export interface ABTestResult {
  experimentId: string;
  listingId: string;
  startDate: string;
  endDate: string | null;
  durationDays: number;
  controlMetrics: ExperimentMetrics;
  variantMetrics: ExperimentMetrics;
  winner: 'control' | 'variant' | 'inconclusive';
  confidenceLevel: number;
  recommendations: string[];
}

export interface ExperimentMetrics {
  impressions: number;
  pageViews: number;
  ctr: number;
  watchers: number;
  sales: number;
  revenue: number;
  conversionRate: number;
}

export type OptimizationTrigger =
  | 'low_impressions'
  | 'low_ctr'
  | 'high_views_low_sales'
  | 'high_watchers_low_sales'
  | 'price_undercut'
  | 'ebay_recommendation'
  | 'scheduled'
  | 'manual';

export type OptimizationDimension =
  | 'title'
  | 'description'
  | 'price'
  | 'item_specifics'
  | 'images'
  | 'category'
  | 'shipping';

export type OptimizationActionStatus =
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'applied'
  | 'failed'
  | 'expired';

// ==================== API Functions ====================

/**
 * Get optimization summary for a store
 */
export async function getOptimizationSummary(storeId: string): Promise<OptimizationSummary> {
  const response = await apiClient.get<OptimizationSummary>(`/optimization/stores/${storeId}/summary`);
  return response.data;
}

/**
 * Get optimization opportunities for a store
 */
export async function getStoreOpportunities(storeId: string): Promise<OptimizationOpportunity[]> {
  const response = await apiClient.get<OptimizationOpportunity[]>(
    `/optimization/stores/${storeId}/opportunities`,
  );
  return response.data;
}

/**
 * Get pending optimization actions for a store
 */
export async function getPendingActions(storeId: string): Promise<OptimizationActionDetail[]> {
  const response = await apiClient.get<OptimizationActionDetail[]>(
    `/optimization/stores/${storeId}/actions/pending`,
  );
  return response.data;
}

/**
 * Get optimization actions for a listing
 */
export async function getListingActions(listingId: string): Promise<OptimizationActionDetail[]> {
  const response = await apiClient.get<OptimizationActionDetail[]>(
    `/optimization/listings/${listingId}/actions`,
  );
  return response.data;
}

/**
 * Trigger analysis for a listing
 */
export async function analyzeListing(
  listingId: string,
  trigger?: OptimizationTrigger,
  triggerDetails?: string,
): Promise<{ created: boolean; action: OptimizationActionDetail | null }> {
  const response = await apiClient.post(`/optimization/listings/${listingId}/analyze`, {
    trigger,
    triggerDetails,
  });
  return response.data;
}

/**
 * Approve an optimization action
 */
export async function approveAction(
  actionId: string,
  asAbTest: boolean = false,
): Promise<OptimizationActionDetail> {
  const response = await apiClient.post<OptimizationActionDetail>(
    `/optimization/actions/${actionId}/approve`,
    { asAbTest },
  );
  return response.data;
}

/**
 * Reject an optimization action
 */
export async function rejectAction(actionId: string, reason: string): Promise<OptimizationActionDetail> {
  const response = await apiClient.post<OptimizationActionDetail>(
    `/optimization/actions/${actionId}/reject`,
    { reason },
  );
  return response.data;
}

/**
 * Apply an approved optimization action
 */
export async function applyAction(actionId: string): Promise<OptimizationActionDetail> {
  const response = await apiClient.post<OptimizationActionDetail>(
    `/optimization/actions/${actionId}/apply`,
  );
  return response.data;
}

/**
 * Get active A/B tests
 */
export async function getActiveExperiments(storeId: string): Promise<OptimizationActionDetail[]> {
  const response = await apiClient.get<OptimizationActionDetail[]>(
    `/optimization/stores/${storeId}/experiments/active`,
  );
  return response.data;
}

/**
 * Get completed A/B tests
 */
export async function getCompletedExperiments(
  storeId: string,
  limit: number = 20,
): Promise<ABTestResult[]> {
  const response = await apiClient.get<ABTestResult[]>(
    `/optimization/stores/${storeId}/experiments/completed`,
    { params: { limit } },
  );
  return response.data;
}

/**
 * Get experiment results
 */
export async function getExperimentResults(experimentId: string): Promise<ABTestResult> {
  const response = await apiClient.get<ABTestResult>(`/optimization/experiments/${experimentId}`);
  return response.data;
}

/**
 * End an experiment
 */
export async function endExperiment(experimentId: string): Promise<ABTestResult> {
  const response = await apiClient.post<ABTestResult>(
    `/optimization/experiments/${experimentId}/end`,
  );
  return response.data;
}
