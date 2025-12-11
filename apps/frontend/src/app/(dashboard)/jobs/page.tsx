'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Activity, CheckCircle, XCircle, Clock, RefreshCw, Play } from 'lucide-react';

const jobs = [
  {
    id: 'JOB-10234',
    type: 'Bulk Import',
    status: 'completed',
    duration: '2m 15s',
    created: '2 mins ago',
    details: 'Imported 150 items from CSV'
  },
  {
    id: 'JOB-10235',
    type: 'Image Optimization',
    status: 'processing',
    progress: 45,
    created: '5 mins ago',
    details: 'Optimizing 24 images for Batch #2024-002'
  },
  {
    id: 'JOB-10236',
    type: 'Price Sync',
    status: 'failed',
    duration: '15s',
    created: '1 hour ago',
    details: 'Connection timeout with eBay API'
  },
  {
    id: 'JOB-10237',
    type: 'Inventory Sync',
    status: 'completed',
    duration: '45s',
    created: '2 hours ago',
    details: 'Synced 1,240 items'
  }
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'completed':
      return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Completed</Badge>;
    case 'processing':
      return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Processing</Badge>;
    case 'failed':
      return <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Failed</Badge>;
    default:
      return <Badge variant="secondary">Unknown</Badge>;
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': return <CheckCircle className="h-5 w-5 text-green-600" />;
    case 'processing': return <RefreshCw className="h-5 w-5 text-blue-600 animate-spin" />;
    case 'failed': return <XCircle className="h-5 w-5 text-red-600" />;
    default: return <Clock className="h-5 w-5 text-slate-400" />;
  }
};

export default function JobsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">System Jobs</h1>
          <p className="text-slate-500">Monitor background tasks and system processes.</p>
        </div>
        <Button variant="outline">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Active Jobs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">1</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Completed (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">145</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">Failed (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">2</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {jobs.map((job) => (
              <div key={job.id} className="flex items-center p-4 hover:bg-slate-50 transition-colors">
                <div className="mr-4">
                  {getStatusIcon(job.status)}
                </div>
                
                <div className="flex-1 min-w-0 mr-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-slate-900">{job.type}</span>
                    {getStatusBadge(job.status)}
                  </div>
                  <div className="text-sm text-slate-500">
                    {job.details}
                  </div>
                </div>

                <div className="text-right text-sm text-slate-500">
                  <div className="font-medium text-slate-900">{job.duration || `${job.progress}%`}</div>
                  <div>{job.created}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
