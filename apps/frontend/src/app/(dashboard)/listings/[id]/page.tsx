"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  Save, 
  Upload, 
  Wand2, 
  Loader2,
  ExternalLink,
  AlertCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { listingApi } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

interface Listing {
  id: string;
  title: string;
  description?: string;
  price: number;
  currency?: string;
  status: string;
  sku?: string;
  mainImage?: string;
  images?: string[];
  condition?: string;
  brand?: string;
  model?: string;
  mpn?: string;
  validationStatus?: string;
  validationErrors?: string[];
}

export default function ListingDetailPage() {
  const router = useRouter();
  const params = useParams();
  const listingId = params.id as string;
  const { toast } = useToast();

  const [listing, setListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<Listing>>({});

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const data = await listingApi.getListing(listingId);
        setListing(data);
        setFormData(data);
      } catch (error) {
        console.error("Failed to fetch listing:", error);
        toast({
          title: "Error",
          description: "Failed to load listing details",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (listingId) {
      fetchListing();
    }
  }, [listingId, toast]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await listingApi.updateListing(listingId, formData);
      toast({
        title: "Success",
        description: "Listing updated successfully",
      });
      // Refresh data
      const data = await listingApi.getListing(listingId);
      setListing(data);
    } catch (error) {
      console.error("Failed to update listing:", error);
      toast({
        title: "Error",
        description: "Failed to update listing",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (field: keyof Listing, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <h2 className="text-xl font-semibold">Listing not found</h2>
        <Button onClick={() => router.push("/listings")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Listings
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/listings")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Edit Listing</h1>
            <p className="text-slate-500">{listing.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => router.push("/listings")}>Discard Changes</Button>
          <Button 
            className="bg-blue-600 hover:bg-blue-700" 
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Listing
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Product Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Title</label>
                <div className="flex gap-2">
                  <Input 
                    value={formData.title || ''}
                    onChange={(e) => handleChange('title', e.target.value)}
                  />
                  <Button variant="outline" size="icon" title="AI Optimize Title">
                    <Wand2 className="h-4 w-4 text-purple-600" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-500">$</span>
                    <Input 
                      type="number" 
                      className="pl-7"
                      value={formData.price || ''}
                      onChange={(e) => handleChange('price', parseFloat(e.target.value))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">SKU</label>
                  <Input 
                    value={formData.sku || ''}
                    onChange={(e) => handleChange('sku', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Description</label>
                <Textarea 
                  className="min-h-[150px]"
                  value={formData.description || ''}
                  onChange={(e) => handleChange('description', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Item Specifics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Brand</label>
                  <Input 
                    value={formData.brand || ''}
                    onChange={(e) => handleChange('brand', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Model</label>
                  <Input 
                    value={formData.model || ''}
                    onChange={(e) => handleChange('model', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">MPN</label>
                  <Input 
                    value={formData.mpn || ''}
                    onChange={(e) => handleChange('mpn', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Condition</label>
                  <Input 
                    value={formData.condition || ''}
                    onChange={(e) => handleChange('condition', e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">Listing Status</span>
                <Badge variant="secondary" className="capitalize">{listing.status}</Badge>
              </div>
              {listing.validationErrors && listing.validationErrors.length > 0 && (
                <div className="rounded-md bg-red-50 p-3">
                  <div className="flex items-center gap-2 text-red-800 mb-2">
                    <AlertCircle className="h-4 w-4" />
                    <span className="text-sm font-medium">Validation Errors</span>
                  </div>
                  <ul className="text-xs text-red-700 list-disc pl-4 space-y-1">
                    {listing.validationErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
              <Button className="w-full" variant="outline">
                <ExternalLink className="mr-2 h-4 w-4" />
                Preview on eBay
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Images</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {listing.mainImage && (
                  <div className="col-span-2 aspect-square relative rounded-md overflow-hidden border border-slate-200">
                    <img 
                      src={listing.mainImage} 
                      alt="Main" 
                      className="object-cover w-full h-full"
                    />
                    <Badge className="absolute top-2 left-2">Main</Badge>
                  </div>
                )}
                {listing.images?.filter(img => img !== listing.mainImage).map((img, i) => (
                  <div key={i} className="aspect-square relative rounded-md overflow-hidden border border-slate-200">
                    <img 
                      src={img} 
                      alt={`Gallery ${i}`} 
                      className="object-cover w-full h-full"
                    />
                  </div>
                ))}
                <div className="aspect-square rounded-md border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 hover:bg-slate-50 hover:border-slate-300 cursor-pointer transition-colors">
                  <Upload className="h-6 w-6 mb-2" />
                  <span className="text-xs">Add Photo</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
