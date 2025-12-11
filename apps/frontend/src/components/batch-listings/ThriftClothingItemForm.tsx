/**
 * ThriftClothingItemForm Component
 * Rich form for editing all thrift clothing fields
 */

import React from 'react';
import Image from 'next/image';
import { ThriftClothingItem } from '@/lib/types/thrift-clothing-batch';
import { ConditionSelector } from './ConditionSelector';
import { DefectsInput } from './DefectsInput';
import { ExtraItemSpecificsEditor } from './ExtraItemSpecificsEditor';

interface ThriftClothingItemFormProps {
  item: ThriftClothingItem;
  onChange: (updated: ThriftClothingItem) => void;
}

export function ThriftClothingItemForm({ item, onChange }: ThriftClothingItemFormProps) {
  const updateField = (field: keyof ThriftClothingItem, value: any) => {
    onChange({ ...item, [field]: value });
  };

  const updateMeasurement = (field: string, value: string) => {
    onChange({
      ...item,
      measurements: { ...item.measurements, [field]: value },
    });
  };

  return (
    <div className="space-y-6 bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between border-b pb-4">
        <h3 className="text-lg font-semibold">
          {item.product_type || 'Clothing Item'} - {item.brand}
        </h3>
        <span className="text-sm text-gray-500">ID: {item.id}</span>
      </div>

      {/* Identity & Category */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Identity & Category</h4>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Brand *</label>
            <input
              type="text"
              value={item.brand}
              onChange={(e) => updateField('brand', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Type</label>
            <input
              type="text"
              value={item.product_type || ''}
              onChange={(e) => updateField('product_type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>
      </div>

      {/* Size & Fit */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Size & Fit</h4>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
            <select
              value={item.department}
              onChange={(e) => updateField('department', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="Men">Men</option>
              <option value="Women">Women</option>
              <option value="Unisex">Unisex</option>
              <option value="Boys">Boys</option>
              <option value="Girls">Girls</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Size Type *</label>
            <select
              value={item.size_type}
              onChange={(e) => updateField('size_type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="Regular">Regular</option>
              <option value="Petite">Petite</option>
              <option value="Plus">Plus</option>
              <option value="Big & Tall">Big & Tall</option>
              <option value="Maternity">Maternity</option>
              <option value="Juniors">Juniors</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Size *</label>
            <select
              value={item.size}
              onChange={(e) => updateField('size', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              {['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL'].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Material & Style */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Material & Style</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Color *</label>
            <select
              value={item.color}
              onChange={(e) => updateField('color', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              {['Black', 'White', 'Gray', 'Blue', 'Red', 'Green', 'Yellow', 'Orange', 'Purple', 'Pink'].map(
                (color) => (
                  <option key={color} value={color}>
                    {color}
                  </option>
                ),
              )}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Material</label>
            <input
              type="text"
              value={item.material}
              onChange={(e) => updateField('material', e.target.value)}
              placeholder="Cotton, Polyester, etc."
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Style</label>
            <input
              type="text"
              value={item.style}
              onChange={(e) => updateField('style', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pattern</label>
            <input
              type="text"
              value={item.pattern || ''}
              onChange={(e) => updateField('pattern', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>
      </div>

      {/* Occasion & Season */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Use & Occasion</h4>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Season *</label>
            <input
              type="text"
              value={item.season}
              onChange={(e) => updateField('season', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Occasion *</label>
            <input
              type="text"
              value={item.occasion}
              onChange={(e) => updateField('occasion', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vintage *</label>
            <select
              value={item.vintage}
              onChange={(e) => updateField('vintage', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
        </div>
      </div>

      {/* Measurements */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Measurements (inches)</h4>
        <div className="grid grid-cols-4 gap-4">
          {Object.keys(item.measurements).map((key) => (
            <div key={key}>
              <label className="block text-xs text-gray-700 mb-1 capitalize">
                {key.replace(/_/g, ' ')}
              </label>
              <input
                type="text"
                value={item.measurements[key as keyof typeof item.measurements]}
                onChange={(e) => updateMeasurement(key, e.target.value)}
                placeholder="--"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded-md"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Condition */}
      <ConditionSelector
        value={item.condition}
        onChange={(condition) => updateField('condition', condition)}
      />

      {/* Defects */}
      <DefectsInput value={item.defects} onChange={(defects) => updateField('defects', defects)} />

      {/* Extra Item Specifics */}
      <ExtraItemSpecificsEditor
        value={item.extra_item_specifics}
        onChange={(specifics) => updateField('extra_item_specifics', specifics)}
      />
    </div>
  );
}
