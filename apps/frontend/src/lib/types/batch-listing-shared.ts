/**
 * Shared types for AI Batch Listing System (Frontend)
 */

export type ConditionCode = '1000' | '1500' | '1750' | '2750' | '3000' | '4000' | '5000';

export interface Condition {
  condition_code: ConditionCode;
  condition_label: string;
}

export interface ItemSpecific {
  name: string;
  value: string | string[];
}

export const CONDITION_MAP: Record<ConditionCode, string> = {
  '1000': 'New with tags',
  '1500': 'New without tags',
  '1750': 'New with defects',
  '2750': 'Like New',
  '3000': 'Pre-owned',
  '4000': 'Good',
  '5000': 'Acceptable',
};

export type BatchType = 'motor_parts' | 'thrift_clothes';

export enum BatchStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface BatchJob {
  id: string;
  status: BatchStatus;
  verticalType: string;
  totalImages: number;
  processedCount: number;
  createdAt: string;
  updatedAt: string;
  name?: string;
}
