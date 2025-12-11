/**
 * Hook for analyzing images for batch listing creation
 */

import { useState } from 'react';
import { batchListingsApi, BatchAnalysisResponse } from '@/lib/batch-listings-api';
import { BatchType } from '@/lib/types/batch-listing-shared';

export function useAnalyzeImages() {
  const [result, setResult] = useState<BatchAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeImages = async (files: File[], batchType: BatchType, notes?: string) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Convert File objects to base64 data URLs
      const images = await Promise.all(
        files.map((file) => {
          return new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
        })
      );

      const response = await batchListingsApi.analyzeBatch({
        images,
        batch_type: batchType,
        notes,
      });

      setResult(response);
      return response;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to analyze images';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
  };

  return {
    result,
    loading,
    error,
    analyzeImages,
    reset,
  };
}
