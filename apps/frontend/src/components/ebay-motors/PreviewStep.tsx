import { CreateListingRequest } from '@/types/ebay-motors';
import { useState, useEffect } from 'react';

interface PreviewStepProps {
  data: Partial<CreateListingRequest>;
  onChange: (data: Partial<CreateListingRequest>) => void;
  errors: Record<string, string>;
}

export default function PreviewStep({ data, onChange, errors }: PreviewStepProps) {
  const [csvPreview, setCsvPreview] = useState<string>('');

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Preview & Review</h2>

      {/* eBay Listing Preview */}
      <div className="border rounded-lg p-6 bg-white">
        <h3 className="text-lg font-semibold mb-4">eBay Listing Preview</h3>

        <div className="space-y-4">
          <div>
            <h4 className="text-2xl font-bold text-gray-900">{data.title || 'Untitled Listing'}</h4>
            {data.subtitle && <p className="text-gray-600">{data.subtitle}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-semibold">Price:</span> ${data.price?.toFixed(2) || '0.00'}
            </div>
            <div>
              <span className="font-semibold">Condition:</span> {data.condition || 'N/A'}
            </div>
            <div>
              <span className="font-semibold">Brand:</span> {data.brand || 'N/A'}
            </div>
            <div>
              <span className="font-semibold">MPN:</span> {data.manufacturerPartNumber || 'N/A'}
            </div>
            <div>
              <span className="font-semibold">Placement:</span> {data.placementOnVehicle || 'N/A'}
            </div>
            <div>
              <span className="font-semibold">Warranty:</span> {data.warranty || 'N/A'}
            </div>
          </div>

          <div>
            <h5 className="font-semibold mb-2">Description:</h5>
            <div className="text-sm text-gray-700 whitespace-pre-wrap">{data.description || 'No description'}</div>
          </div>

          {data.fitment && data.fitment.length > 0 && (
            <div>
              <h5 className="font-semibold mb-2">Compatible Vehicles ({data.fitment.length}):</h5>
              <div className="max-h-48 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-2 py-1 text-left">Year</th>
                      <th className="px-2 py-1 text-left">Make</th>
                      <th className="px-2 py-1 text-left">Model</th>
                      <th className="px-2 py-1 text-left">Trim</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.fitment.map((f, i) => (
                      <tr key={i} className="border-t">
                        <td className="px-2 py-1">{f.year}</td>
                        <td className="px-2 py-1">{f.make}</td>
                        <td className="px-2 py-1">{f.model}</td>
                        <td className="px-2 py-1">{f.trim}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data.media && data.media.length > 0 && (
            <div>
              <h5 className="font-semibold mb-2">Media ({data.media.length}):</h5>
              <div className="grid grid-cols-4 gap-2">
                {data.media.slice(0, 8).map((m, i) => (
                  <div key={i} className="aspect-square bg-gray-100 rounded flex items-center justify-center text-xs text-gray-500">
                    {m.type === 'image' ? 'Image' : 'Video'} {i + 1}
                    {m.isPrimary && <span className="ml-1 text-yellow-600">★</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CSV Preview */}
      <div className="border rounded-lg p-6 bg-gray-50">
        <h3 className="text-lg font-semibold mb-4">CSV Export Preview</h3>
        <p className="text-sm text-gray-600 mb-4">
          This is how your listing will appear in the eBay CSV export format.
        </p>
        <div className="bg-white p-4 rounded border text-xs font-mono overflow-x-auto">
          <pre className="whitespace-pre-wrap">
            Title: {data.title}\n
            Brand: {data.brand}\n
            MPN: {data.manufacturerPartNumber}\n
            Price: ${data.price}\n
            Condition: {data.condition}\n
            Fitment Rows: {data.fitment?.length || 0}\n
            Media Count: {data.media?.length || 0}
          </pre>
        </div>
      </div>
    </div>
  );
}
