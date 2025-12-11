/**
 * DefectsInput Component
 * Component for managing list of defects/flaws
 */

import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';

interface DefectsInputProps {
  value: string[];
  onChange: (defects: string[]) => void;
  className?: string;
}

export function DefectsInput({ value, onChange, className = '' }: DefectsInputProps) {
  const [newDefect, setNewDefect] = useState('');

  const addDefect = () => {
    if (newDefect.trim()) {
      onChange([...value, newDefect.trim()]);
      setNewDefect('');
    }
  };

  const removeDefect = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Defects / Flaws
      </label>

      {/* Existing defects */}
      {value.length > 0 && (
        <ul className="space-y-2 mb-3">
          {value.map((defect, index) => (
            <li
              key={index}
              className="flex items-center justify-between bg-red-50 px-3 py-2 rounded-md"
            >
              <span className="text-sm text-red-900">{defect}</span>
              <button
                type="button"
                onClick={() => removeDefect(index)}
                className="text-red-600 hover:text-red-800"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Add new defect */}
      <div className="flex gap-2">
        <input
          type="text"
          value={newDefect}
          onChange={(e) => setNewDefect(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addDefect())}
          placeholder="Enter a defect or flaw..."
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        />
        <button
          type="button"
          onClick={addDefect}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </div>

      {value.length === 0 && (
        <p className="text-xs text-gray-500 mt-2">
          No defects listed. Item appears to be in good condition.
        </p>
      )}
    </div>
  );
}
