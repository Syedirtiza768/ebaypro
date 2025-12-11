/**
 * ThriftClothingDetailsPanel Component
 * Displays and allows editing of all thrift clothing-specific fields
 */

'use client';

import React, { useState } from 'react';
import { Save, X, Plus, Trash2 } from 'lucide-react';

interface ClothingMeasurements {
  chest?: string;
  waist?: string;
  hips?: string;
  length?: string;
  inseam?: string;
  sleeve?: string;
  shoulders?: string;
  bust?: string;
  rise?: string;
  hem?: string;
  unit?: string;
}

interface ExtraItemSpecific {
  name: string;
  value: string;
}

interface BatchMetadata {
  productType?: string;
  conditionCode?: string;
  conditionLabel?: string;
  defects?: string[];
  vintage?: boolean;
  vintageEra?: string;
}

interface ThriftClothingDetailsPanelProps {
  listing: any;
  onUpdate: (updates: any) => Promise<void>;
}

export function ThriftClothingDetailsPanel({ listing, onUpdate }: ThriftClothingDetailsPanelProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Extract data from listing
  const clothingMeasurements: ClothingMeasurements = listing.clothingMeasurements || {};
  const extraItemSpecifics: ExtraItemSpecific[] = listing.extraItemSpecifics || [];
  const batchMetadata: BatchMetadata = listing.batchMetadata || {};
  const listingSpecifics = listing.specifics || [];

  // Local state for editing
  const [formData, setFormData] = useState({
    clothingMeasurements: { ...clothingMeasurements },
    extraItemSpecifics: [...extraItemSpecifics],
    batchMetadata: { ...batchMetadata },
  });

  const getSpecificValue = (name: string) => {
    const specific = listingSpecifics.find((s: any) => s.name === name);
    return specific?.value || '';
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdate(formData);
      setEditing(false);
    } catch (error) {
      console.error('Failed to save:', error);
      alert('Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const updateMeasurement = (field: keyof ClothingMeasurements, value: string) => {
    setFormData({
      ...formData,
      clothingMeasurements: {
        ...formData.clothingMeasurements,
        [field]: value,
      },
    });
  };

  const addDefect = () => {
    const defects = formData.batchMetadata.defects || [];
    setFormData({
      ...formData,
      batchMetadata: {
        ...formData.batchMetadata,
        defects: [...defects, ''],
      },
    });
  };

  const updateDefect = (index: number, value: string) => {
    const defects = [...(formData.batchMetadata.defects || [])];
    defects[index] = value;
    setFormData({
      ...formData,
      batchMetadata: {
        ...formData.batchMetadata,
        defects,
      },
    });
  };

  const removeDefect = (index: number) => {
    const defects = [...(formData.batchMetadata.defects || [])];
    defects.splice(index, 1);
    setFormData({
      ...formData,
      batchMetadata: {
        ...formData.batchMetadata,
        defects,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with Edit/Save buttons */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Thrift Clothing Details</h2>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={() => setEditing(false)}
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                disabled={saving}
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                disabled={saving}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Edit Details
            </button>
          )}
        </div>
      </div>

      {/* 1. Identity & Category */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Identity & Category</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Brand</label>
            <p className="text-gray-900">{listing.brand || getSpecificValue('Brand') || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Type</label>
            <p className="text-gray-900">{batchMetadata.productType || getSpecificValue('Type') || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <p className="text-gray-900">{getSpecificValue('Department') || '-'}</p>
          </div>
        </div>
      </div>

      {/* 2. Sizing */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Sizing</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Size</label>
            <p className="text-gray-900">{getSpecificValue('Size') || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Size Type</label>
            <p className="text-gray-900">{getSpecificValue('Size Type') || 'Regular'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fit Type</label>
            <p className="text-gray-900">{getSpecificValue('Fit') || getSpecificValue('Fit Type') || '-'}</p>
          </div>
        </div>
      </div>

      {/* 3. Materials & Style */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Materials & Style</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
            <p className="text-gray-900">{getSpecificValue('Color') || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Material</label>
            <p className="text-gray-900">{getSpecificValue('Material') || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pattern</label>
            <p className="text-gray-900">{getSpecificValue('Pattern') || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Style</label>
            <p className="text-gray-900">{getSpecificValue('Style') || '-'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Occasion</label>
            <p className="text-gray-900">
              {extraItemSpecifics.find(s => s.name === 'Occasion')?.value || '-'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Season</label>
            <p className="text-gray-900">
              {extraItemSpecifics.find(s => s.name === 'Season')?.value || '-'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Theme</label>
            <p className="text-gray-900">
              {extraItemSpecifics.find(s => s.name === 'Theme')?.value || '-'}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Details */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Details</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sleeve Length</label>
            <p className="text-gray-900">
              {extraItemSpecifics.find(s => s.name === 'Sleeve Length')?.value || '-'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Neckline</label>
            <p className="text-gray-900">
              {extraItemSpecifics.find(s => s.name === 'Neckline')?.value || '-'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rise</label>
            <p className="text-gray-900">{clothingMeasurements.rise || '-'}</p>
          </div>
        </div>
      </div>

      {/* 5. Measurements */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">
          Measurements ({clothingMeasurements.unit || 'INCHES'})
        </h3>
        {editing ? (
          <div className="grid md:grid-cols-4 gap-4">
            {['chest', 'waist', 'hips', 'length', 'inseam', 'sleeve', 'shoulders', 'bust'].map((field) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">
                  {field === 'hips' ? 'Hip' : field}
                </label>
                <input
                  type="text"
                  value={formData.clothingMeasurements[field as keyof ClothingMeasurements] || ''}
                  onChange={(e) => updateMeasurement(field as keyof ClothingMeasurements, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder={`${field} in ${clothingMeasurements.unit || 'in'}`}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-4 gap-4">
            {['chest', 'waist', 'hips', 'length', 'inseam', 'sleeve', 'shoulders', 'bust'].map((field) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">
                  {field === 'hips' ? 'Hip' : field}
                </label>
                <p className="text-gray-900">
                  {clothingMeasurements[field as keyof ClothingMeasurements] 
                    ? `${clothingMeasurements[field as keyof ClothingMeasurements]}"` 
                    : '-'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. Vintage */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Vintage Information</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vintage</label>
            <p className="text-gray-900">
              {batchMetadata.vintage || extraItemSpecifics.find(s => s.name === 'Vintage')?.value === 'Yes' 
                ? 'Yes' 
                : 'No'}
            </p>
          </div>
          {(batchMetadata.vintage || batchMetadata.vintageEra || 
            extraItemSpecifics.find(s => s.name === 'Vintage Era')) && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vintage Era</label>
              <p className="text-gray-900">
                {batchMetadata.vintageEra || extraItemSpecifics.find(s => s.name === 'Vintage Era')?.value || '-'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 7. Condition & Defects */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Condition & Defects</h3>
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Condition</label>
              <p className="text-gray-900">
                {listing.condition} 
                {batchMetadata.conditionLabel && ` (${batchMetadata.conditionLabel})`}
              </p>
              {batchMetadata.conditionCode && (
                <p className="text-sm text-gray-500">Code: {batchMetadata.conditionCode}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Condition Notes</label>
              <p className="text-gray-900">{listing.conditionDescription || '-'}</p>
            </div>
          </div>

          {/* Defects */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Defects / Flaws</label>
              {editing && (
                <button
                  onClick={addDefect}
                  className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
                >
                  <Plus className="w-4 h-4" />
                  Add Defect
                </button>
              )}
            </div>
            <div className="space-y-2">
              {editing ? (
                formData.batchMetadata.defects && formData.batchMetadata.defects.length > 0 ? (
                  formData.batchMetadata.defects.map((defect, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={defect}
                        onChange={(e) => updateDefect(index, e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
                        placeholder="Describe defect..."
                      />
                      <button
                        onClick={() => removeDefect(index)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No defects listed</p>
                )
              ) : batchMetadata.defects && batchMetadata.defects.length > 0 ? (
                <ul className="list-disc list-inside space-y-1">
                  {batchMetadata.defects.map((defect, index) => (
                    <li key={index} className="text-gray-900">{defect}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500">No defects listed</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 8. Origin */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Origin</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Country/Region of Manufacture
          </label>
          <p className="text-gray-900">
            {listing.countryOfManufacture || 
             extraItemSpecifics.find(s => s.name === 'Country/Region of Manufacture')?.value || 
             '-'}
          </p>
        </div>
      </div>
    </div>
  );
}
