/**
 * ConditionSelector Component
 * Reusable component for selecting eBay condition codes
 */

import React from 'react';
import { Condition, ConditionCode, CONDITION_MAP } from '@/lib/types/batch-listing-shared';

interface ConditionSelectorProps {
  value: Condition;
  onChange: (condition: Condition) => void;
  className?: string;
}

const CONDITION_OPTIONS: ConditionCode[] = ['1000', '1500', '1750', '2750', '3000', '4000', '5000'];

export function ConditionSelector({ value, onChange, className = '' }: ConditionSelectorProps) {
  const handleChange = (code: ConditionCode) => {
    onChange({
      condition_code: code,
      condition_label: CONDITION_MAP[code],
    });
  };

  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Condition *
      </label>
      <select
        value={value.condition_code}
        onChange={(e) => handleChange(e.target.value as ConditionCode)}
        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
      >
        {CONDITION_OPTIONS.map((code) => (
          <option key={code} value={code}>
            {code} - {CONDITION_MAP[code]}
          </option>
        ))}
      </select>
    </div>
  );
}
