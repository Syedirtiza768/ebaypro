'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CoreDetailsStep from '@/components/ebay-motors/CoreDetailsStep';
import MotorsSpecificsStep from '@/components/ebay-motors/MotorsSpecificsStep';
import FitmentStep from '@/components/ebay-motors/FitmentStep';
import MediaStep from '@/components/ebay-motors/MediaStep';
import ShippingReturnsStep from '@/components/ebay-motors/ShippingReturnsStep';
import PreviewStep from '@/components/ebay-motors/PreviewStep';
import { CreateListingRequest } from '@/types/ebay-motors';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';

const STEPS = [
  { id: 1, name: 'Core Details', component: CoreDetailsStep },
  { id: 2, name: 'Motors Specifics', component: MotorsSpecificsStep },
  { id: 3, name: 'Fitment', component: FitmentStep },
  { id: 4, name: 'Media', component: MediaStep },
  { id: 5, name: 'Shipping & Returns', component: ShippingReturnsStep },
  { id: 6, name: 'Preview', component: PreviewStep },
];

export default function CreateMotorsListingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [listingData, setListingData] = useState<Partial<CreateListingRequest>>({
    listingFormat: 'FixedPrice' as any,
    condition: 'New' as any,
    quantity: 1,
    handlingTime: 3,
    returnsAccepted: true,
    returnPeriod: 30,
    returnShippingPaidBy: 'Buyer',
    verticalType: 'MOTOR_PARTS',
    performancePart: false,
    universalFitment: false,
    vintagePart: false,
    classicPart: false,
    customBundle: false,
    hazmat: false,
    freeShipping: false,
    bestOfferEnabled: false,
    fitment: [],
    media: [],
    specifics: [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const updateListingData = (data: Partial<CreateListingRequest>) => {
    setListingData(prev => ({ ...prev, ...data }));
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!listingData.title || listingData.title.length === 0) {
        newErrors.title = 'Title is required';
      } else if (listingData.title.length > 80) {
        newErrors.title = 'Title must be 80 characters or less';
      }
      if (!listingData.description) newErrors.description = 'Description is required';
      if (!listingData.ebayCategoryId) newErrors.ebayCategoryId = 'Category is required';
      if (!listingData.price || listingData.price <= 0) newErrors.price = 'Valid price is required';
    }

    if (step === 2) {
      if (!listingData.brand) newErrors.brand = 'Brand is required';
      if (!listingData.manufacturerPartNumber) newErrors.manufacturerPartNumber = 'MPN is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSave = async () => {
    if (!validateStep(currentStep)) return;

    try {
      const response = await fetch('/api/listings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(listingData),
      });

      if (!response.ok) {
        const error = await response.json();
        alert(`Error: ${error.message || 'Failed to create listing'}`);
        return;
      }

      const listing = await response.json();
      alert('Listing created successfully!');
      router.push(`/listings/${listing.id}`);
    } catch (error) {
      console.error('Failed to create listing:', error);
      alert('Failed to create listing. Please try again.');
    }
  };

  const CurrentStepComponent = STEPS[currentStep - 1].component;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Create eBay Motors Listing</h1>
        </div>
      </nav>

      {/* Step indicator */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      currentStep >= step.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {step.id}
                  </div>
                  <span
                    className={`ml-2 text-sm font-medium ${
                      currentStep >= step.id ? 'text-blue-600' : 'text-gray-500'
                    }`}
                  >
                    {step.name}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-4 ${
                      currentStep > step.id ? 'bg-blue-600' : 'bg-gray-200'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Step content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="bg-white rounded-lg shadow p-6">
          <CurrentStepComponent
            data={listingData}
            onChange={updateListingData}
            errors={errors}
          />
        </div>

        {/* Navigation buttons */}
        <div className="mt-6 flex justify-between">
          <button
            onClick={handleBack}
            disabled={currentStep === 1}
            className="flex items-center gap-2 px-6 py-3 border border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-6 py-3 border border-blue-600 text-blue-600 rounded-lg font-semibold hover:bg-blue-50"
            >
              <Save className="w-5 h-5" />
              Save Draft
            </button>

            {currentStep < STEPS.length ? (
              <button
                onClick={handleNext}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                Next
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={handleSave}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700"
              >
                Create Listing
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
