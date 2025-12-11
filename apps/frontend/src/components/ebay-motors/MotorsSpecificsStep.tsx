import { CreateListingRequest, PlacementOnVehicle } from '@/types/ebay-motors';

interface MotorsSpecificsStepProps {
  data: Partial<CreateListingRequest>;
  onChange: (data: Partial<CreateListingRequest>) => void;
  errors: Record<string, string>;
}

export default function MotorsSpecificsStep({ data, onChange, errors }: MotorsSpecificsStepProps) {
  const handleChange = (field: keyof CreateListingRequest, value: any) => {
    onChange({ [field]: value });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4">eBay Motors Specifics</h2>

      {/* Brand and MPN (Required) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="brand" className="block text-sm font-medium text-gray-700 mb-2">
            Brand <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="brand"
            value={data.brand || ''}
            onChange={e => handleChange('brand', e.target.value)}
            placeholder="e.g., Moog, AC Delco, OEM"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.brand ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.brand && <p className="mt-1 text-sm text-red-600">{errors.brand}</p>}
        </div>

        <div>
          <label htmlFor="mpn" className="block text-sm font-medium text-gray-700 mb-2">
            Manufacturer Part Number (MPN) <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="mpn"
            value={data.manufacturerPartNumber || ''}
            onChange={e => handleChange('manufacturerPartNumber', e.target.value)}
            placeholder="e.g., RK620285"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.manufacturerPartNumber ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.manufacturerPartNumber && (
            <p className="mt-1 text-sm text-red-600">{errors.manufacturerPartNumber}</p>
          )}
        </div>
      </div>

      {/* OE/OEM and Interchange Part Numbers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="oeOem" className="block text-sm font-medium text-gray-700 mb-2">
            OE/OEM Part Numbers
            <span className="text-xs text-gray-500 ml-2">(comma-separated)</span>
          </label>
          <input
            type="text"
            id="oeOem"
            value={data.oeOemPartNumbers || ''}
            onChange={e => handleChange('oeOemPartNumbers', e.target.value)}
            placeholder="e.g., 48068-06210, 48069-06210"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="interchange" className="block text-sm font-medium text-gray-700 mb-2">
            Interchange Part Numbers
            <span className="text-xs text-gray-500 ml-2">(comma-separated)</span>
          </label>
          <input
            type="text"
            id="interchange"
            value={data.interchangePartNumbers || ''}
            onChange={e => handleChange('interchangePartNumbers', e.target.value)}
            placeholder="e.g., K620285, EV800285"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Part Type and Placement */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="partType" className="block text-sm font-medium text-gray-700 mb-2">
            Part Type
          </label>
          <input
            type="text"
            id="partType"
            value={data.partType || ''}
            onChange={e => handleChange('partType', e.target.value)}
            placeholder="e.g., Control Arm, Brake Pad, Air Filter"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="placement" className="block text-sm font-medium text-gray-700 mb-2">
            Placement on Vehicle
          </label>
          <select
            id="placement"
            value={data.placementOnVehicle || ''}
            onChange={e => handleChange('placementOnVehicle', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select placement...</option>
            <option value={PlacementOnVehicle.FRONT}>Front</option>
            <option value={PlacementOnVehicle.REAR}>Rear</option>
            <option value={PlacementOnVehicle.LEFT}>Left</option>
            <option value={PlacementOnVehicle.RIGHT}>Right</option>
            <option value={PlacementOnVehicle.FRONT_LEFT}>Front Left</option>
            <option value={PlacementOnVehicle.FRONT_RIGHT}>Front Right</option>
            <option value={PlacementOnVehicle.REAR_LEFT}>Rear Left</option>
            <option value={PlacementOnVehicle.REAR_RIGHT}>Rear Right</option>
            <option value={PlacementOnVehicle.UPPER}>Upper</option>
            <option value={PlacementOnVehicle.LOWER}>Lower</option>
            <option value={PlacementOnVehicle.CENTER}>Center</option>
            <option value={PlacementOnVehicle.NOT_APPLICABLE}>Not Applicable</option>
          </select>
        </div>
      </div>

      {/* Material and Finish */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="material" className="block text-sm font-medium text-gray-700 mb-2">
            Material
          </label>
          <input
            type="text"
            id="material"
            value={data.material || ''}
            onChange={e => handleChange('material', e.target.value)}
            placeholder="e.g., Steel, Aluminum, Rubber"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="finish" className="block text-sm font-medium text-gray-700 mb-2">
            Finish
          </label>
          <input
            type="text"
            id="finish"
            value={data.finish || ''}
            onChange={e => handleChange('finish', e.target.value)}
            placeholder="e.g., Powder Coated, Chrome, Painted"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Warranty and Country of Manufacture */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="warranty" className="block text-sm font-medium text-gray-700 mb-2">
            Warranty
          </label>
          <input
            type="text"
            id="warranty"
            value={data.warranty || ''}
            onChange={e => handleChange('warranty', e.target.value)}
            placeholder="e.g., Lifetime Warranty, 1 Year"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="country" className="block text-sm font-medium text-gray-700 mb-2">
            Country/Region of Manufacture
          </label>
          <input
            type="text"
            id="country"
            value={data.countryOfManufacture || ''}
            onChange={e => handleChange('countryOfManufacture', e.target.value)}
            placeholder="e.g., USA, China, Mexico"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Boolean flags */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={data.performancePart || false}
            onChange={e => handleChange('performancePart', e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">Performance Part</span>
        </label>

        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={data.universalFitment || false}
            onChange={e => handleChange('universalFitment', e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">Universal Fitment</span>
        </label>

        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={data.vintagePart || false}
            onChange={e => handleChange('vintagePart', e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">Vintage Part</span>
        </label>

        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={data.classicPart || false}
            onChange={e => handleChange('classicPart', e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">Classic Part</span>
        </label>
      </div>

      {/* Custom Bundle */}
      <div>
        <label className="flex items-center space-x-2 cursor-pointer mb-2">
          <input
            type="checkbox"
            checked={data.customBundle || false}
            onChange={e => handleChange('customBundle', e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <span className="text-sm font-medium text-gray-700">Custom Bundle</span>
        </label>

        {data.customBundle && (
          <textarea
            rows={2}
            value={data.bundleDescription || ''}
            onChange={e => handleChange('bundleDescription', e.target.value)}
            placeholder="Describe what's included in the bundle..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        )}
      </div>

      {/* Compliance Fields */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Compliance & Safety</h3>

        <div className="space-y-4">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={data.hazmat || false}
              onChange={e => handleChange('hazmat', e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">Hazardous Material (Hazmat)</span>
          </label>

          <div>
            <label htmlFor="epaWarnings" className="block text-sm font-medium text-gray-700 mb-2">
              EPA / Emissions Warnings
            </label>
            <textarea
              id="epaWarnings"
              rows={2}
              value={data.epaWarnings || ''}
              onChange={e => handleChange('epaWarnings', e.target.value)}
              placeholder="e.g., Meets EPA emission standards..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="prop65" className="block text-sm font-medium text-gray-700 mb-2">
              California Prop 65 Warnings
            </label>
            <textarea
              id="prop65"
              rows={2}
              value={data.prop65Warnings || ''}
              onChange={e => handleChange('prop65Warnings', e.target.value)}
              placeholder="e.g., WARNING: Cancer and Reproductive Harm"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="coreCharge" className="block text-sm font-medium text-gray-700 mb-2">
              Core Charge ($)
              <span className="text-xs text-gray-500 ml-2">(for remanufactured parts)</span>
            </label>
            <input
              type="number"
              id="coreCharge"
              min="0"
              step="0.01"
              value={data.coreCharge || ''}
              onChange={e => handleChange('coreCharge', parseFloat(e.target.value) || 0)}
              placeholder="25.00"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="usedNotes" className="block text-sm font-medium text-gray-700 mb-2">
              Used Part Condition Notes
              <span className="text-xs text-gray-500 ml-2">(defects, mileage, wear, etc.)</span>
            </label>
            <textarea
              id="usedNotes"
              rows={3}
              value={data.usedPartConditionNotes || ''}
              onChange={e => handleChange('usedPartConditionNotes', e.target.value)}
              placeholder="Describe any defects, mileage, or wear..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
