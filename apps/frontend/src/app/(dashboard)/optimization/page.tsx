'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, ArrowRight, Check, X } from 'lucide-react';

const optimizations = [
  {
    id: 1,
    title: 'Price Optimization',
    listing: 'Vintage Camera Lens 50mm f/1.8',
    current: '$45.00',
    proposed: '$49.99',
    reason: 'Similar items sold for higher price in last 7 days.',
    impact: '+11% Revenue',
    confidence: 'High'
  },
  {
    id: 2,
    title: 'Title Improvement',
    listing: 'Leather Messenger Bag Brown',
    current: 'Leather Messenger Bag Brown',
    proposed: 'Vintage Leather Messenger Bag Brown Laptop Satchel 15"',
    reason: 'Missing key search terms "Vintage", "Laptop", "Satchel".',
    impact: '+25% Impressions',
    confidence: 'Medium'
  },
  {
    id: 3,
    title: 'Category Update',
    listing: 'Blue Ceramic Vase',
    current: 'Home & Garden > Decor',
    proposed: 'Pottery & Glass > Decorative Pottery > Vases',
    reason: 'Better category match for higher visibility.',
    impact: '+15% CTR',
    confidence: 'High'
  }
];

export default function OptimizationPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Optimization Center</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline">Auto-Apply Settings</Button>
          <Button>Run Analysis</Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-blue-50 border-blue-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-blue-700 text-lg">Opportunities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-900">24</div>
            <p className="text-sm text-blue-600">Pending review</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50 border-purple-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-purple-700 text-lg">Potential Lift</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-900">+$1,250</div>
            <p className="text-sm text-purple-600">Monthly revenue</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-100">
          <CardHeader className="pb-2">
            <CardTitle className="text-green-700 text-lg">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-900">92%</div>
            <p className="text-sm text-green-600">Applied optimizations</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Suggested Improvements</h2>
        
        {optimizations.map((opt) => (
          <Card key={opt.id}>
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                      <Sparkles className="mr-1 h-3 w-3" />
                      {opt.title}
                    </Badge>
                    <span className="text-sm text-slate-500">{opt.listing}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{opt.reason}</p>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-green-600 font-medium">{opt.impact}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500">Confidence: {opt.confidence}</span>
                  </div>
                </div>

                <div className="flex items-center gap-8 bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <div className="text-center">
                    <div className="text-xs text-slate-500 uppercase tracking-wider">Current</div>
                    <div className="font-medium text-slate-700 mt-1">{opt.current}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                  <div className="text-center">
                    <div className="text-xs text-blue-600 uppercase tracking-wider font-medium">Proposed</div>
                    <div className="font-bold text-blue-700 mt-1">{opt.proposed}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                    <X className="mr-2 h-4 w-4" />
                    Reject
                  </Button>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                    <Check className="mr-2 h-4 w-4" />
                    Apply
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
