/**
 * ExtraItemSpecificsEditor Component
 * Editor for key/value pairs of additional eBay item specifics
 */

import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { ItemSpecific } from '@/lib/types/batch-listing-shared';

interface ExtraItemSpecificsEditorProps {
  value: ItemSpecific[];
  onChange: (specifics: ItemSpecific[]) => void;
  className?: string;
}

export function ExtraItemSpecificsEditor({
  value,
  onChange,
  className = '',
}: ExtraItemSpecificsEditorProps) {
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');

  const addSpecific = () => {
    if (newKey.trim() && newValue.trim()) {
      onChange([
        ...value,
        {
          name: newKey.trim(),
          value: newValue.trim(),
        },
      ]);
      setNewKey('');
      setNewValue('');
    }
  };

  const removeSpecific = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const updateSpecific = (index: number, field: 'name' | 'value', newVal: string) => {
    const updated = [...value];
    updated[index] = {
      ...updated[index],
      [field]: newVal,
    };
    onChange(updated);
  };

  return (
    <div className={className}>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Extra Item Specifics
      </label>
      <p className="text-xs text-gray-500 mb-3">
        Additional eBay-specific fields not covered above
      </p>

      {/* Existing specifics */}
      {value.length > 0 && (
        <div className="space-y-2 mb-3">
          {value.map((specific, index) => (
            <div key={index} className="flex gap-2 items-start">
              <input
                type="text"
                value={specific.name}
                onChange={(e) => updateSpecific(index, 'name', e.target.value)}
                placeholder="Field name"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              <input
                type="text"
                value={Array.isArray(specific.value) ? specific.value.join(', ') : specific.value}
                onChange={(e) => updateSpecific(index, 'value', e.target.value)}
                placeholder="Value"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
              <button
                type="button"
                onClick={() => removeSpecific(index)}
                className="p-2 text-red-600 hover:text-red-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add new specific */}
      <div className="flex gap-2">
        <input
          type="text"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          placeholder="Field name"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
        />
        <input
          type="text"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSpecific())}
          placeholder="Value"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
        />
        <button
          type="button"
          onClick={addSpecific}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center gap-2 text-sm"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </div>
    </div>
  );
}
