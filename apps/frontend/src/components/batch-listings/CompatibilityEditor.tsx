/**
 * CompatibilityEditor Component
 * Editor for vehicle compatibility (motor parts)
 */

import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { CompatibilityVehicle } from '@/lib/types/motor-part-batch';

interface CompatibilityEditorProps {
  value: CompatibilityVehicle[];
  onChange: (vehicles: CompatibilityVehicle[]) => void;
  className?: string;
}

const emptyVehicle: CompatibilityVehicle = {
  make: '',
  model: '',
  submodel: '',
  engine: '',
  body_type: '',
  notes: '',
};

export function CompatibilityEditor({
  value,
  onChange,
  className = '',
}: CompatibilityEditorProps) {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newVehicle, setNewVehicle] = useState<CompatibilityVehicle>(emptyVehicle);

  const addVehicle = () => {
    if (newVehicle.make && newVehicle.model) {
      onChange([...value, newVehicle]);
      setNewVehicle(emptyVehicle);
      setIsAddingNew(false);
    }
  };

  const removeVehicle = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const updateVehicle = (index: number, field: keyof CompatibilityVehicle, val: any) => {
    const updated = [...value];
    updated[index] = {
      ...updated[index],
      [field]: val,
    };
    onChange(updated);
  };

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-2">
        <label className="block text-sm font-medium text-gray-700">
          Compatible Vehicles
        </label>
        {!isAddingNew && (
          <button
            type="button"
            onClick={() => setIsAddingNew(true)}
            className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
          >
            <Plus className="h-4 w-4" />
            Add Vehicle
          </button>
        )}
      </div>

      {/* Existing vehicles */}
      {value.length > 0 && (
        <div className="space-y-3 mb-4">
          {value.map((vehicle, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-medium text-sm">
                  {vehicle.year_from && vehicle.year_to
                    ? `${vehicle.year_from}-${vehicle.year_to}`
                    : vehicle.year || 'All Years'}{' '}
                  {vehicle.make} {vehicle.model}
                </h4>
                <button
                  type="button"
                  onClick={() => removeVehicle(index)}
                  className="text-red-600 hover:text-red-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                {vehicle.submodel && <div>Submodel: {vehicle.submodel}</div>}
                {vehicle.engine && <div>Engine: {vehicle.engine}</div>}
                {vehicle.body_type && <div>Body: {vehicle.body_type}</div>}
                {vehicle.notes && <div className="col-span-2">Notes: {vehicle.notes}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add new vehicle form */}
      {isAddingNew && (
        <div className="border border-blue-200 rounded-lg p-4 bg-blue-50 mb-3">
          <h4 className="font-medium text-sm mb-3">Add Compatible Vehicle</h4>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-700 mb-1">Year From</label>
              <input
                type="number"
                value={newVehicle.year_from || ''}
                onChange={(e) =>
                  setNewVehicle({ ...newVehicle, year_from: Number(e.target.value) || undefined })
                }
                placeholder="2008"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-700 mb-1">Year To</label>
              <input
                type="number"
                value={newVehicle.year_to || ''}
                onChange={(e) =>
                  setNewVehicle({ ...newVehicle, year_to: Number(e.target.value) || undefined })
                }
                placeholder="2013"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-700 mb-1">Make *</label>
              <input
                type="text"
                value={newVehicle.make}
                onChange={(e) => setNewVehicle({ ...newVehicle, make: e.target.value })}
                placeholder="Honda"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-700 mb-1">Model *</label>
              <input
                type="text"
                value={newVehicle.model}
                onChange={(e) => setNewVehicle({ ...newVehicle, model: e.target.value })}
                placeholder="Accord"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-700 mb-1">Submodel</label>
              <input
                type="text"
                value={newVehicle.submodel || ''}
                onChange={(e) => setNewVehicle({ ...newVehicle, submodel: e.target.value })}
                placeholder="EX-L"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-700 mb-1">Engine</label>
              <input
                type="text"
                value={newVehicle.engine || ''}
                onChange={(e) => setNewVehicle({ ...newVehicle, engine: e.target.value })}
                placeholder="2.4L I4"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-gray-700 mb-1">Body Type</label>
              <input
                type="text"
                value={newVehicle.body_type || ''}
                onChange={(e) => setNewVehicle({ ...newVehicle, body_type: e.target.value })}
                placeholder="Sedan"
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-gray-700 mb-1">Notes</label>
              <textarea
                value={newVehicle.notes || ''}
                onChange={(e) => setNewVehicle({ ...newVehicle, notes: e.target.value })}
                placeholder="Additional fitment notes..."
                rows={2}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={addVehicle}
              className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
            >
              Add Vehicle
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAddingNew(false);
                setNewVehicle(emptyVehicle);
              }}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded text-sm hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {value.length === 0 && !isAddingNew && (
        <p className="text-xs text-gray-500">
          No compatible vehicles specified. Click &quot;Add Vehicle&quot; to add fitment data.
        </p>
      )}
    </div>
  );
}
