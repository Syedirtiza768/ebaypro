"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  Image as ImageIcon, 
  ExternalLink,
  Loader2,
  RefreshCw
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { batchApi, listingApi } from "@/lib/api";
import { BatchJob, BatchStatus } from "@/lib/types/batch-listing-shared";
import { formatDistanceToNow } from "date-fns";

// Define Listing interface locally if not available globally yet
interface Listing {
  id: string;
  title: string;
  price: number;
  currency?: string;
  status: string;
  sku?: string;
  mainImage?: string;
  validationStatus?: string;
  validationErrors?: string[];
}

export default function BatchDetailPage() {
  const router = useRouter();
  const params = useParams();
  const batchId = params.id as string;

  const [batch, setBatch] = useState<BatchJob | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [batchData, listingsData] = await Promise.all([
        batchApi.getBatch(batchId),
        listingApi.getBatchListings(batchId)
      ]);
      setBatch(batchData);
      // Handle if listingsData is array or object
      const listings = Array.isArray(listingsData) ? listingsData : (listingsData.items || listingsData.data || []);
      setListings(Array.isArray(listings) ? listings : []);
    } catch (error) {
      console.error("Failed to fetch batch details:", error);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  useEffect(() => {
    if (batchId) {
      fetchData().finally(() => setIsLoading(false));
    }
  }, [batchId]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <h2 className="text-xl font-semibold">Batch not found</h2>
        <Button onClick={() => router.push("/batches")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Batches
        </Button>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case BatchStatus.COMPLETED:
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Completed</Badge>;
      case BatchStatus.PROCESSING:
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Processing</Badge>;
      case BatchStatus.FAILED:
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Failed</Badge>;
      case BatchStatus.PENDING:
        return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getListingStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
      case 'ready':
        return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Ready</Badge>;
      case 'draft':
      case 'needs_review':
        return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">Needs Review</Badge>;
      case 'error':
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Error</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/batches")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Batch Details
            </h1>
            <p className="text-slate-500">
              ID: {batch.id}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Batch Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Status</p>
                {getStatusBadge(batch.status)}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Type</p>
                <p className="font-medium capitalize">{batch.verticalType?.replace('_', ' ').toLowerCase() || 'General'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Created</p>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>{formatDistanceToNow(new Date(batch.createdAt), { addSuffix: true })}</span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Progress</p>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${(batch.processedCount / batch.totalImages) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium">
                    {batch.processedCount}/{batch.totalImages}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Generated Listings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b">
                  <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground w-[80px]">
                      Image
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Title
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Price
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {listings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="h-24 text-center">
                        No listings generated yet.
                      </td>
                    </tr>
                  ) : (
                    listings.map((listing) => (
                      <tr
                        key={listing.id}
                        className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                      >
                        <td className="p-4 align-middle">
                          {listing.mainImage ? (
                            <img 
                              src={listing.mainImage} 
                              alt={listing.title} 
                              className="h-10 w-10 rounded object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded bg-muted">
                              <ImageIcon className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                        </td>
                        <td className="p-4 align-middle font-medium">
                          <div className="max-w-[400px] truncate" title={listing.title}>
                            {listing.title || 'Untitled Listing'}
                          </div>
                          {listing.validationErrors && listing.validationErrors.length > 0 && (
                            <div className="text-xs text-red-500 mt-1 flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              {listing.validationErrors[0]}
                            </div>
                          )}
                        </td>
                        <td className="p-4 align-middle">
                          {listing.currency || '$'}{listing.price}
                        </td>
                        <td className="p-4 align-middle">
                          {getListingStatusBadge(listing.status || listing.validationStatus || 'draft')}
                        </td>
                        <td className="p-4 align-middle text-right">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/listings/${listing.id}`}>
                              <ExternalLink className="h-4 w-4" />
                              <span className="sr-only">View</span>
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
