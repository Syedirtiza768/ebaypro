import { CreateListingRequest, ListingMedia } from '@/types/ebay-motors';
import { Plus, Trash2, MoveUp, MoveDown, Star } from 'lucide-react';

interface MediaStepProps {
  data: Partial<CreateListingRequest>;
  onChange: (data: Partial<CreateListingRequest>) => void;
  errors: Record<string, string>;
}

export default function MediaStep({ data, onChange, errors }: MediaStepProps) {
  const media = data.media || [];

  const handleAddMedia = () => {
    onChange({
      media: [
        ...media,
        { url: '', type: 'image', position: media.length, isPrimary: media.length === 0 },
      ],
    });
  };

  const handleUpdateMedia = (index: number, field: keyof ListingMedia, value: any) => {
    const updated = [...media];
    updated[index] = { ...updated[index], [field]: value };
    onChange({ media: updated });
  };

  const handleRemoveMedia = (index: number) => {
    onChange({ media: media.filter((_, i) => i !== index) });
  };

  const handleSetPrimary = (index: number) => {
    const updated = media.map((m, i) => ({ ...m, isPrimary: i === index }));
    onChange({ media: updated });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-900">Media (Images & Videos)</h2>
        <button
          onClick={handleAddMedia}
          disabled={media.length >= 24}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          Add Media ({media.length}/24)
        </button>
      </div>

      <p className="text-sm text-gray-600">Add up to 24 images and 1 video. Mark the primary image.</p>

      {media.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <p className="text-gray-500 mb-4">No media added yet</p>
          <button
            onClick={handleAddMedia}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Add First Image
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {media.map((item, index) => (
            <div key={index} className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
              <button
                onClick={() => handleSetPrimary(index)}
                className={`p-2 rounded ${item.isPrimary ? 'text-yellow-500' : 'text-gray-400 hover:text-yellow-500'}`}
                title="Set as primary"
              >
                <Star className="w-5 h-5" fill={item.isPrimary ? 'currentColor' : 'none'} />
              </button>

              <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <input
                    type="url"
                    value={item.url}
                    onChange={e => handleUpdateMedia(index, 'url', e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                  />
                </div>
                <select
                  value={item.type}
                  onChange={e => handleUpdateMedia(index, 'type', e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded text-sm"
                >
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                </select>
              </div>

              <button
                onClick={() => handleRemoveMedia(index)}
                className="p-2 text-red-600 hover:bg-red-50 rounded"
                title="Remove"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
