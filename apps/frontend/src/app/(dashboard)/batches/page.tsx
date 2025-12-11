"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Search, 
  Filter, 
  MoreHorizontal, 
  Eye, 
  Trash2, 
  RefreshCw,
  Package,
  Shirt,
  Car
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { batchApi } from "@/lib/api";
import { BatchJob, BatchStatus } from "@/lib/types/batch-listing-shared";
import { formatDistanceToNow } from "date-fns";

export default function BatchesPage() {
  const router = useRouter();
  const [batches, setBatches] = useState<BatchJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const fetchBatches = async () => {
    setIsLoading(true);
    try {
      const response = await batchApi.getBatches();
      // Handle potential paginated response structure
      const data = Array.isArray(response) ? response : (response.items || response.data || []);
      setBatches(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch batches:", error);
      setBatches([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const filteredBatches = batches.filter((batch) => {
    const matchesSearch = batch.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || batch.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: BatchStatus) => {
    switch (status) {
      case BatchStatus.COMPLETED:
        return "bg-green-100 text-green-800";
      case BatchStatus.PROCESSING:
        return "bg-blue-100 text-blue-800";
      case BatchStatus.FAILED:
        return "bg-red-100 text-red-800";
      case BatchStatus.PENDING:
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getVerticalIcon = (type?: string) => {
    if (type === 'MOTOR_PARTS') return <Car className="h-4 w-4" />;
    if (type === 'THRIFT_CLOTHES') return <Shirt className="h-4 w-4" />;
    return <Package className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Batches</h1>
          <p className="text-muted-foreground">
            Manage and monitor your listing generation batches.
          </p>
        </div>
        <Button onClick={() => router.push("/ai-listings/batch")}>
          Create New Batch
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Batch History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search batches..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value={BatchStatus.COMPLETED}>Completed</SelectItem>
                <SelectItem value={BatchStatus.PROCESSING}>Processing</SelectItem>
                <SelectItem value={BatchStatus.PENDING}>Pending</SelectItem>
                <SelectItem value={BatchStatus.FAILED}>Failed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={fetchBatches}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>

          <div className="rounded-md border">
            <div className="relative w-full overflow-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b">
                  <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Batch ID
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Type
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Progress
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Created
                    </th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="h-24 text-center">
                        Loading batches...
                      </td>
                    </tr>
                  ) : filteredBatches.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="h-24 text-center">
                        No batches found.
                      </td>
                    </tr>
                  ) : (
                    filteredBatches.map((batch) => (
                      <tr
                        key={batch.id}
                        className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                      >
                        <td className="p-4 align-middle font-medium">
                          {batch.id.substring(0, 8)}...
                        </td>
                        <td className="p-4 align-middle">
                          <div className="flex items-center gap-2">
                            {getVerticalIcon(batch.verticalType)}
                            <span className="capitalize">
                              {batch.verticalType?.replace('_', ' ').toLowerCase() || 'General'}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 align-middle">
                          <Badge
                            variant="secondary"
                            className={getStatusColor(batch.status)}
                          >
                            {batch.status}
                          </Badge>
                        </td>
                        <td className="p-4 align-middle">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 rounded-full bg-secondary">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{
                                  width: `${
                                    (batch.processedCount / batch.totalImages) * 100
                                  }%`,
                                }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {batch.processedCount}/{batch.totalImages}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 align-middle">
                          {formatDistanceToNow(new Date(batch.createdAt), {
                            addSuffix: true,
                          })}
                        </td>
                        <td className="p-4 align-middle text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Open menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem
                                onClick={() => router.push(`/batches/${batch.id}`)}
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-red-600">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete Batch
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
