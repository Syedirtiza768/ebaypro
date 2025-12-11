/**
 * Batch Listings Page
 * Upload multiple images and analyze them for Motor Parts or Thrift Clothing
 */

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { UploadCloud, Loader2, Package, Shirt } from 'lucide-react';
import { BatchType } from '@/lib/types/batch-listing-shared';
import { ThriftClothingItemForm } from '@/components/batch-listings/ThriftClothingItemForm';
import { MotorPartItemForm } from '@/components/batch-listings/MotorPartItemForm';
import { useAnalyzeImages } from '@/lib/hooks/useAnalyzeImages';
import { batchListingsApi } from '@/lib/batch-listings-api';
import { ThriftClothingItem } from '@/lib/types/thrift-clothing-batch';
import { MotorPartItem } from '@/lib/types/motor-part-batch';

function BatchListingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialType = (searchParams.get('type') as BatchType) || 'thrift_clothes';
  
  const [batchType, setBatchType] = useState<BatchType>(initialType);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const { analyzeImages, loading, error, result } = useAnalyzeImages();

  const [thriftItems, setThriftItems] = useState<ThriftClothingItem[]>([]);
  const [motorItems, setMotorItems] = useState<MotorPartItem[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles(files);

    // Create preview URLs
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);
  };

  const handleAnalyze = async () => {
    if (selectedFiles.length === 0) return;

    const result = await analyzeImages(selectedFiles, batchType);

    if (result) {
      if (batchType === 'thrift_clothes') {
        setThriftItems(result.items as ThriftClothingItem[]);
        setMotorItems([]);
      } else {
        setMotorItems(result.items as MotorPartItem[]);
        setThriftItems([]);
      }
    }
  };

  const handleClearAll = () => {
    setSelectedFiles([]);
    setPreviewUrls([]);
    setThriftItems([]);
    setMotorItems([]);
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
  };

  const updateThriftItem = (index: number, updated: ThriftClothingItem) => {
    const newItems = [...thriftItems];
    newItems[index] = updated;
    setThriftItems(newItems);
  };

  const updateMotorItem = (index: number, updated: MotorPartItem) => {
    const newItems = [...motorItems];
    newItems[index] = updated;
    setMotorItems(newItems);
  };

  const deleteThriftItem = (index: number) => {
    const newItems = thriftItems.filter((_, i) => i !== index);
    setThriftItems(newItems);
  };

  const deleteMotorItem = (index: number) => {
    const newItems = motorItems.filter((_, i) => i !== index);
    setMotorItems(newItems);
  };

  const toggleSelection = (index: number) => {
    const newSelection = new Set(selectedIndices);
    if (newSelection.has(index)) {
      newSelection.delete(index);
    } else {
      newSelection.add(index);
    }
    setSelectedIndices(newSelection);
  };

  const selectAll = () => {
    const items = batchType === 'thrift_clothes' ? thriftItems : motorItems;
    setSelectedIndices(new Set(items.map((_, i) => i)));
  };

  const deselectAll = () => {
    setSelectedIndices(new Set());
  };

  const deleteSelected = () => {
    if (batchType === 'thrift_clothes') {
      const newItems = thriftItems.filter((_, i) => !selectedIndices.has(i));
      setThriftItems(newItems);
    } else {
      const newItems = motorItems.filter((_, i) => !selectedIndices.has(i));
      setMotorItems(newItems);
    }
    setSelectedIndices(new Set());
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setSaveError(null);

    try {
      const items = batchType === 'thrift_clothes' ? thriftItems : motorItems;
      
      if (items.length === 0) {
        setSaveError('No items to save');
        return;
      }

      const response = await batchListingsApi.createBatchListings({
        batch_type: batchType,
        items,
      });

      if (response.failed > 0) {
        setSaveError(
          `Saved ${response.created} items, but ${response.failed} failed. Check console for details.`
        );
        console.error('Failed items:', response.errors);
      }

      // Show success and redirect
      alert(`Successfully saved ${response.created} listing(s)!`);
      router.push('/listings');
    } catch (error) {
      console.error('Save error:', error);
      setSaveError(error instanceof Error ? error.message : 'Failed to save listings');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSelected = async () => {
    if (selectedIndices.size === 0) {
      setSaveError('No items selected');
      return;
    }

    setSaving(true);
    setSaveError(null);

    try {
      const allItems = batchType === 'thrift_clothes' ? thriftItems : motorItems;
      const selectedItems = allItems.filter((_, i) => selectedIndices.has(i));

      const response = await batchListingsApi.createBatchListings({
        batch_type: batchType,
        items: selectedItems as any,
      });

      if (response.failed > 0) {
        setSaveError(
          `Saved ${response.created} items, but ${response.failed} failed. Check console for details.`
        );
        console.error('Failed items:', response.errors);
      }

      // Remove saved items from the list
      if (batchType === 'thrift_clothes') {
        const remainingItems = thriftItems.filter((_, i) => !selectedIndices.has(i));
        setThriftItems(remainingItems);
      } else {
        const remainingItems = motorItems.filter((_, i) => !selectedIndices.has(i));
        setMotorItems(remainingItems);
      }
      setSelectedIndices(new Set());

      // Show success
      alert(`Successfully saved ${response.created} listing(s)!`);
      
      // If no items left, redirect to listings
      const remainingCount = batchType === 'thrift_clothes' 
        ? thriftItems.length - selectedIndices.size 
        : motorItems.length - selectedIndices.size;
      if (remainingCount === 0) {
        router.push('/listings');
      }
    } catch (error) {
      console.error('Save error:', error);
      setSaveError(error instanceof Error ? error.message : 'Failed to save listings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">AI Batch Listings</h1>
        <p className="text-gray-600">
          Upload multiple images and let AI extract detailed eBay listings
        </p>
      </div>

      {/* Batch Type Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Batch Type</label>
        <div className="flex gap-4">
          <button
            onClick={() => setBatchType('thrift_clothes')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg border-2 transition-colors ${
              batchType === 'thrift_clothes'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
            }`}
          >
            <Shirt className="w-5 h-5" />
            <span className="font-medium">Thrift Clothing</span>
          </button>
          <button
            onClick={() => setBatchType('motor_parts')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg border-2 transition-colors ${
              batchType === 'motor_parts'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
            }`}
          >
            <Package className="w-5 h-5" />
            <span className="font-medium">Motor Parts</span>
          </button>
        </div>
      </div>

      {/* Upload Section */}
      <div className="bg-white rounded-lg border-2 border-dashed border-gray-300 p-8 mb-6">
        <div className="text-center">
          <UploadCloud className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">Upload Images</h3>
          <p className="text-gray-600 mb-4">
            Select multiple images to analyze in batch
          </p>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          <label
            htmlFor="file-upload"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors"
          >
            Choose Files
          </label>
          {selectedFiles.length > 0 && (
            <p className="text-sm text-gray-600 mt-4">
              {selectedFiles.length} file(s) selected
            </p>
          )}
        </div>

        {/* Image Previews */}
        {previewUrls.length > 0 && (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {previewUrls.map((url, index) => (
              <div key={index} className="relative aspect-square rounded-lg overflow-hidden border">
                <Image
                  src={url}
                  alt={`Preview ${index + 1}`}
                  fill
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        {selectedFiles.length > 0 && (
          <div className="mt-6 flex justify-center gap-4">
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                'Analyze with AI'
              )}
            </button>
            <button
              onClick={handleClearAll}
              disabled={loading}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50"
            >
              Clear All
            </button>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Save Error Message */}
        {saveError && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            <strong>Save Error:</strong> {saveError}
          </div>
        )}
      </div>

      {/* Results Section */}
      {result && (
        <div className="mb-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
            <p className="text-green-700">
              ✅ Successfully analyzed {result.items_count} items in {result.processing_time_ms}ms
            </p>
          </div>
        </div>
      )}

      {/* Thrift Clothing Items */}
      {thriftItems.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              Thrift Clothing Items ({thriftItems.length})
            </h2>
            <div className="flex gap-2">
              {selectedIndices.size > 0 && (
                <>
                  <button
                    onClick={handleSaveSelected}
                    disabled={saving}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      `Save Selected (${selectedIndices.size})`
                    )}
                  </button>
                  <button
                    onClick={deselectAll}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
                  >
                    Deselect All
                  </button>
                  <button
                    onClick={deleteSelected}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                  >
                    Delete Selected ({selectedIndices.size})
                  </button>
                </>
              )}
              {selectedIndices.size === 0 && (
                <button
                  onClick={selectAll}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
                >
                  Select All
                </button>
              )}
              <button
                onClick={handleSaveAll}
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save All Items'
                )}
              </button>
            </div>
          </div>
          {thriftItems.map((item, index) => (
            <div
              key={item.id}
              className={`relative ${selectedIndices.has(index) ? 'ring-2 ring-blue-500' : ''}`}
            >
              <div className="absolute top-4 left-4 z-10 flex gap-2">
                <input
                  type="checkbox"
                  checked={selectedIndices.has(index)}
                  onChange={() => toggleSelection(index)}
                  className="w-5 h-5 cursor-pointer"
                />
              </div>
              <ThriftClothingItemForm
                item={item}
                onChange={(updated) => updateThriftItem(index, updated)}
              />
              <button
                onClick={() => deleteThriftItem(index)}
                className="absolute top-4 right-4 px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors text-sm"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Motor Parts Items */}
      {motorItems.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Motor Parts ({motorItems.length})</h2>
            <div className="flex gap-2">
              {selectedIndices.size > 0 && (
                <>
                  <button
                    onClick={handleSaveSelected}
                    disabled={saving}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      `Save Selected (${selectedIndices.size})`
                    )}
                  </button>
                  <button
                    onClick={deselectAll}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
                  >
                    Deselect All
                  </button>
                  <button
                    onClick={deleteSelected}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                  >
                    Delete Selected ({selectedIndices.size})
                  </button>
                </>
              )}
              {selectedIndices.size === 0 && (
                <button
                  onClick={selectAll}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors text-sm"
                >
                  Select All
                </button>
              )}
              <button
                onClick={handleSaveAll}
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save All Items'
                )}
              </button>
            </div>
          </div>
          {motorItems.map((item, index) => (
            <div
              key={item.id}
              className={`relative ${selectedIndices.has(index) ? 'ring-2 ring-blue-500' : ''}`}
            >
              <div className="absolute top-4 left-4 z-10 flex gap-2">
                <input
                  type="checkbox"
                  checked={selectedIndices.has(index)}
                  onChange={() => toggleSelection(index)}
                  className="w-5 h-5 cursor-pointer"
                />
              </div>
              <MotorPartItemForm
                item={item}
                onChange={(updated) => updateMotorItem(index, updated)}
              />
              <button
                onClick={() => deleteMotorItem(index)}
                className="absolute top-4 right-4 px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors text-sm"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BatchListingsPage() {
  return (
    <Suspense fallback={<div className="flex h-96 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <BatchListingsContent />
    </Suspense>
  );
}
