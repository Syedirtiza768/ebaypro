import { CreateListingRequest } from '@/types/ebay-motors';

interface ShippingReturnsStepProps {
  data: Partial<CreateListingRequest>;
  onChange: (data: Partial<CreateListingRequest>) => void;
  errors: Record<string, string>;
}

export default function ShippingReturnsStep({ data, onChange, errors }: ShippingReturnsStepProps) {
  const handleChange = (field: keyof CreateListingRequest, value: any) => {
    onChange({ [field]: value });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Shipping & Returns</h2>

      {/* Shipping */}
      <div className="border-b pb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Shipping Options</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Shipping Service</label>
            <input
              type="text"
              value={data.shippingService || ''}
              onChange={e => handleChange('shippingService', e.target.value)}
              placeholder="e.g., USPS Priority Mail"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Shipping Cost ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={data.shippingCost || ''}
              onChange={e => handleChange('shippingCost', parseFloat(e.target.value) || 0)}
              placeholder="12.99"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Handling Time (days)</label>
            <input
              type="number"
              min="1"
              value={data.handlingTime || 3}
              onChange={e => handleChange('handlingTime', parseInt(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>
        </div>

        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={data.freeShipping || false}
            onChange={e => handleChange('freeShipping', e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded"
          />
          <span className="text-sm font-medium text-gray-700">Free Shipping</span>
        </label>
      </div>

      {/* Returns */}
      <div className="border-b pb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Return Policy</h3>

        <div className="space-y-4">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={data.returnsAccepted !== false}
              onChange={e => handleChange('returnsAccepted', e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Returns Accepted</span>
          </label>

          {data.returnsAccepted !== false && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Return Period (days)</label>
                <input
                  type="number"
                  min="1"
                  value={data.returnPeriod || 30}
                  onChange={e => handleChange('returnPeriod', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Return Shipping Paid By</label>
                <select
                  value={data.returnShippingPaidBy || 'Buyer'}
                  onChange={e => handleChange('returnShippingPaidBy', e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="Buyer">Buyer</option>
                  <option value="Seller">Seller</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Restocking Fee ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={data.restockingFee || ''}
                  onChange={e => handleChange('restockingFee', parseFloat(e.target.value) || 0)}
                  placeholder="10.00"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Best Offer */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Best Offer Settings</h3>

        <label className="flex items-center space-x-2 cursor-pointer mb-4">
          <input
            type="checkbox"
            checked={data.bestOfferEnabled || false}
            onChange={e => handleChange('bestOfferEnabled', e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded"
          />
          <span className="text-sm font-medium text-gray-700">Enable Best Offer</span>
        </label>

        {data.bestOfferEnabled && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Price ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={data.bestOfferMinPrice || ''}
                onChange={e => handleChange('bestOfferMinPrice', parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Auto-Accept ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={data.bestOfferAutoAccept || ''}
                onChange={e => handleChange('bestOfferAutoAccept', parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Auto-Decline ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={data.bestOfferAutoDecline || ''}
                onChange={e => handleChange('bestOfferAutoDecline', parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
