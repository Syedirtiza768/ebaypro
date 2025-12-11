/**
 * API client for batch listings v2
 */

import apiClient from './api-client';
import { BatchType } from './types/batch-listing-shared';
import { ThriftClothingItem } from './types/thrift-clothing-batch';
import { MotorPartItem } from './types/motor-part-batch';

export interface BatchAnalysisRequest {
  images: string[];
  batch_type: BatchType;
  notes?: string;
}

export interface BatchAnalysisResponse {
  batch_type: BatchType;
  items: ThriftClothingItem[] | MotorPartItem[];
  processing_time_ms: number;
  items_count: number;
}

export interface CreateBatchListingsRequest {
  batch_type: BatchType;
  items: ThriftClothingItem[] | MotorPartItem[];
  batch_name?: string;
}

export interface CreateBatchListingsResponse {
  created: number;
  failed: number;
  listings: any[];
  errors: Array<{ index: number; error: string }>;
}

export const batchListingsApi = {
  /**
   * Analyze images for batch listing creation
   */
  analyzeBatch: async (request: BatchAnalysisRequest): Promise<BatchAnalysisResponse> => {
    const { data } = await apiClient.post('/ai/batch-listings/v2/analyze', request);
    return data;
  },

  /**
   * Create listings from analyzed batch items
   */
  createBatchListings: async (
    request: CreateBatchListingsRequest
  ): Promise<CreateBatchListingsResponse> => {
    const { data } = await apiClient.post('/ai/batch-listings/v2/create', request);
    return data;
  },
};
