import { CreateListingRequest, ListingFitment } from '@/types/ebay-motors';
import { Plus, Trash2, Copy } from 'lucide-react';

interface FitmentStepProps {
  data: Partial<CreateListingRequest>;
  onChange: (data: Partial<CreateListingRequest>) => void;
  errors: Record<string, string>;
}

export default function FitmentStep({ data, onChange, errors }: FitmentStepProps) {
  const fitment = data.fitment || [];

  const handleAddRow = () => {
    onChange({
      fitment: [
        ...fitment,
        {
          year: '',
          make: '',
          model: '',
          trim: '',
          engine: '',
          submodel: '',
          driveType: '',
          bodyType: '',
          notes: '',
        },
      ],
    });
  };

  const handleRemoveRow = (index: number) => {
    onChange({
      fitment: fitment.filter((_, i) => i !== index),
    });
  };

  const handleDuplicateRow = (index: number) => {
    onChange({
      fitment: [...fitment, { ...fitment[index] }],
    });
  };

  const handleUpdateRow = (index: number, field: keyof ListingFitment, value: string) => {
    const updated = [...fitment];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ fitment: updated });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-900">Vehicle Compatibility (Fitment)</h2>
        <button
          onClick={handleAddRow}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Add Fitment Row
        </button>
      </div>

      <p className="text-sm text-gray-600">
        Add vehicle compatibility information. Each row represents a compatible vehicle configuration.
      </p>

      {fitment.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <p className="text-gray-500 mb-4">No fitment rows added yet</p>
          <button
            onClick={handleAddRow}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Add First Fitment Row
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Year</th>
                <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Make</th>
                <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Model</th>
                <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Trim</th>
                <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Engine</th>
                <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Drive</th>
                <th className="px-2 py-2 text-left text-xs font-medium text-gray-700">Notes</th>
                <th className="px-2 py-2 text-center text-xs font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {fitment.map((row, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={row.year || ''}
                      onChange={e => handleUpdateRow(index, 'year', e.target.value)}
                      placeholder="2018"
                      className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={row.make || ''}
                      onChange={e => handleUpdateRow(index, 'make', e.target.value)}
                      placeholder="Toyota"
                      className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={row.model || ''}
                      onChange={e => handleUpdateRow(index, 'model', e.target.value)}
                      placeholder="Camry"
                      className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={row.trim || ''}
                      onChange={e => handleUpdateRow(index, 'trim', e.target.value)}
                      placeholder="LE"
                      className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={row.engine || ''}
                      onChange={e => handleUpdateRow(index, 'engine', e.target.value)}
                      placeholder="2.5L L4"
                      className="w-24 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={row.driveType || ''}
                      onChange={e => handleUpdateRow(index, 'driveType', e.target.value)}
                      placeholder="FWD"
                      className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={row.notes || ''}
                      onChange={e => handleUpdateRow(index, 'notes', e.target.value)}
                      placeholder="Except hybrid"
                      className="w-32 px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex gap-1 justify-center">
                      <button
                        onClick={() => handleDuplicateRow(index)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                        title="Duplicate row"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleRemoveRow(index)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                        title="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
