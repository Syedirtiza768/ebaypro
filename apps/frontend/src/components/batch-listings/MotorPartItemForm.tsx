/**
 * MotorPartItemForm Component
 * Rich form for editing all motor part fields
 */

import React from 'react';
import Image from 'next/image';
import { MotorPartItem } from '@/lib/types/motor-part-batch';
import { ConditionSelector } from './ConditionSelector';
import { DefectsInput } from './DefectsInput';
import { ExtraItemSpecificsEditor } from './ExtraItemSpecificsEditor';
import { CompatibilityEditor } from './CompatibilityEditor';

interface MotorPartItemFormProps {
  item: MotorPartItem;
  onChange: (updated: MotorPartItem) => void;
}

export function MotorPartItemForm({ item, onChange }: MotorPartItemFormProps) {
  const updateField = (field: keyof MotorPartItem, value: any) => {
    onChange({ ...item, [field]: value });
  };

  return (
    <div className="space-y-6 bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between border-b pb-4">
        <h3 className="text-lg font-semibold">
          {item.part_type || 'Motor Part'} - {item.brand}
        </h3>
        <span className="text-sm text-gray-500">ID: {item.id}</span>
      </div>

      {/* Identifiers & Numbers */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Identifiers & Numbers</h4>
        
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
            <label className="block text-sm font-medium text-gray-700 mb-1">MPN *</label>
            <input
              type="text"
              value={item.mpn}
              onChange={(e) => updateField('mpn', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">OEM Part Number</label>
            <input
              type="text"
              value={item.oem_part_number || ''}
              onChange={(e) => updateField('oem_part_number', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Interchange Part Number
            </label>
            <input
              type="text"
              value={item.interchange_part_number || ''}
              onChange={(e) => updateField('interchange_part_number', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>
      </div>

      {/* Part Details */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Part Details</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Part Type *</label>
            <input
              type="text"
              value={item.part_type}
              onChange={(e) => updateField('part_type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Placement on Vehicle *
            </label>
            <input
              type="text"
              value={item.placement_on_vehicle}
              onChange={(e) => updateField('placement_on_vehicle', e.target.value)}
              placeholder="Front, Rear, Left, Right, etc."
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>
      </div>

      {/* Technical Attributes */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Technical Attributes</h4>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Material</label>
            <input
              type="text"
              value={item.material || ''}
              onChange={(e) => updateField('material', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Finish</label>
            <input
              type="text"
              value={item.finish || ''}
              onChange={(e) => updateField('finish', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
            <input
              type="text"
              value={item.color || ''}
              onChange={(e) => updateField('color', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>
      </div>

      {/* Part Specifications */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Specifications</h4>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Universal Fitment
            </label>
            <select
              value={item.universal_fitment || 'No'}
              onChange={(e) => updateField('universal_fitment', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Performance Part</label>
            <select
              value={item.performance_part || 'No'}
              onChange={(e) => updateField('performance_part', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vintage Part</label>
            <select
              value={item.vintage_part || 'No'}
              onChange={(e) => updateField('vintage_part', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
        </div>
      </div>

      {/* Compatibility */}
      <CompatibilityEditor
        value={item.compatible_vehicles}
        onChange={(vehicles) => updateField('compatible_vehicles', vehicles)}
      />

      {/* Warranty & Returns */}
      <div>
        <h4 className="font-medium text-sm mb-3 text-gray-700">Warranty & Returns</h4>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Manufacturer Warranty
            </label>
            <input
              type="text"
              value={item.manufacturer_warranty || ''}
              onChange={(e) => updateField('manufacturer_warranty', e.target.value)}
              placeholder="1 Year, 90 Days, etc."
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Seller Warranty</label>
            <input
              type="text"
              value={item.seller_warranty || ''}
              onChange={(e) => updateField('seller_warranty', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Returns Accepted</label>
            <select
              value={item.returns_accepted || 'Yes'}
              onChange={(e) => updateField('returns_accepted', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            >
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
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
