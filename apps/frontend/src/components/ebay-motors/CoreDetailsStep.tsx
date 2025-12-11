import { CreateListingRequest, ListingCondition, ListingFormat } from '@/types/ebay-motors';

interface CoreDetailsStepProps {
  data: Partial<CreateListingRequest>;
  onChange: (data: Partial<CreateListingRequest>) => void;
  errors: Record<string, string>;
}

export default function CoreDetailsStep({ data, onChange, errors }: CoreDetailsStepProps) {
  const handleChange = (field: keyof CreateListingRequest, value: any) => {
    onChange({ [field]: value });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Core Listing Details</h2>

      {/* Title */}
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
          Title <span className="text-red-500">*</span>
          <span className="text-xs text-gray-500 ml-2">
            ({(data.title?.length || 0)}/80 characters)
          </span>
        </label>
        <input
          type="text"
          id="title"
          maxLength={80}
          value={data.title || ''}
          onChange={e => handleChange('title', e.target.value)}
          placeholder="e.g., Front Lower Control Arm for Toyota Camry 2018-2020"
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            errors.title ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
      </div>

      {/* Subtitle */}
      <div>
        <label htmlFor="subtitle" className="block text-sm font-medium text-gray-700 mb-2">
          Subtitle (Optional)
          <span className="text-xs text-gray-500 ml-2">
            ({(data.subtitle?.length || 0)}/55 characters)
          </span>
        </label>
        <input
          type="text"
          id="subtitle"
          maxLength={55}
          value={data.subtitle || ''}
          onChange={e => handleChange('subtitle', e.target.value)}
          placeholder="e.g., OEM Quality Replacement Part"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
          Description <span className="text-red-500">*</span>
        </label>
        <textarea
          id="description"
          rows={6}
          value={data.description || ''}
          onChange={e => handleChange('description', e.target.value)}
          placeholder="Detailed product description..."
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            errors.description ? 'border-red-500' : 'border-gray-300'
          }`}
        />
        {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
      </div>

      {/* Row: Category, Condition, Format */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
            eBay Category ID <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="category"
            value={data.ebayCategoryId || ''}
            onChange={e => handleChange('ebayCategoryId', e.target.value)}
            placeholder="e.g., 33591"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.ebayCategoryId ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.ebayCategoryId && <p className="mt-1 text-sm text-red-600">{errors.ebayCategoryId}</p>}
        </div>

        <div>
          <label htmlFor="condition" className="block text-sm font-medium text-gray-700 mb-2">
            Condition <span className="text-red-500">*</span>
          </label>
          <select
            id="condition"
            value={data.condition || ListingCondition.NEW}
            onChange={e => handleChange('condition', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value={ListingCondition.NEW}>New</option>
            <option value={ListingCondition.USED}>Used</option>
            <option value={ListingCondition.REMANUFACTURED}>Remanufactured</option>
            <option value={ListingCondition.FOR_PARTS_NOT_WORKING}>For Parts/Not Working</option>
          </select>
        </div>

        <div>
          <label htmlFor="format" className="block text-sm font-medium text-gray-700 mb-2">
            Listing Format <span className="text-red-500">*</span>
          </label>
          <select
            id="format"
            value={data.listingFormat || ListingFormat.FIXED_PRICE}
            onChange={e => handleChange('listingFormat', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value={ListingFormat.FIXED_PRICE}>Fixed Price</option>
            <option value={ListingFormat.AUCTION}>Auction</option>
          </select>
        </div>
      </div>

      {/* Row: Price, Quantity, Duration */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-2">
            Price ($) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            id="price"
            min="0.01"
            step="0.01"
            value={data.price || ''}
            onChange={e => handleChange('price', parseFloat(e.target.value))}
            placeholder="89.99"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.price ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.price && <p className="mt-1 text-sm text-red-600">{errors.price}</p>}
        </div>

        <div>
          <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
            Quantity
          </label>
          <input
            type="number"
            id="quantity"
            min="1"
            value={data.quantity || 1}
            onChange={e => handleChange('quantity', parseInt(e.target.value))}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-2">
            Duration (days)
          </label>
          <input
            type="number"
            id="duration"
            min="1"
            value={data.duration || 30}
            onChange={e => handleChange('duration', parseInt(e.target.value))}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Row: SKU, UPC, EAN */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="sku" className="block text-sm font-medium text-gray-700 mb-2">
            SKU
          </label>
          <input
            type="text"
            id="sku"
            value={data.sku || ''}
            onChange={e => handleChange('sku', e.target.value)}
            placeholder="CTRL-ARM-001"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="upc" className="block text-sm font-medium text-gray-700 mb-2">
            UPC
          </label>
          <input
            type="text"
            id="upc"
            value={data.upc || ''}
            onChange={e => handleChange('upc', e.target.value)}
            placeholder="123456789012"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="ean" className="block text-sm font-medium text-gray-700 mb-2">
            EAN
          </label>
          <input
            type="text"
            id="ean"
            value={data.ean || ''}
            onChange={e => handleChange('ean', e.target.value)}
            placeholder="1234567890123"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Row: Country, Item Location, Store Category */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="country" className="block text-sm font-medium text-gray-700 mb-2">
            Country
          </label>
          <input
            type="text"
            id="country"
            value={data.country || 'USA'}
            onChange={e => handleChange('country', e.target.value)}
            placeholder="USA"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="itemLocation" className="block text-sm font-medium text-gray-700 mb-2">
            Item Location
          </label>
          <input
            type="text"
            id="itemLocation"
            value={data.itemLocation || ''}
            onChange={e => handleChange('itemLocation', e.target.value)}
            placeholder="Los Angeles, CA"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label htmlFor="storeCategory" className="block text-sm font-medium text-gray-700 mb-2">
            Store Category
          </label>
          <input
            type="text"
            id="storeCategory"
            value={data.storeCategory || ''}
            onChange={e => handleChange('storeCategory', e.target.value)}
            placeholder="Performance Parts"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Condition Description (conditional) */}
      {(data.condition === ListingCondition.USED || 
        data.condition === ListingCondition.REMANUFACTURED ||
        data.condition === ListingCondition.FOR_PARTS_NOT_WORKING) && (
        <div>
          <label htmlFor="conditionDescription" className="block text-sm font-medium text-gray-700 mb-2">
            Condition Description
          </label>
          <textarea
            id="conditionDescription"
            rows={3}
            value={data.conditionDescription || ''}
            onChange={e => handleChange('conditionDescription', e.target.value)}
            placeholder="Describe the condition of the used part..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      )}
    </div>
  );
}
