'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  getStoreMetricsSummary,
  getStoreTrends,
  getListingsNeedingAttention,
  refreshHealthScores,
  StoreMetricsSummary,
  ListingPerformanceDetail,
  MetricsTrend,
} from '@/lib/monitoring-api';
import { getStore, Store } from '@/lib/stores-api';

export default function MonitoringDashboardPage() {
  const params = useParams();
  const storeId = params.id as string;

  const [store, setStore] = useState<Store | null>(null);
  const [metrics, setMetrics] = useState<StoreMetricsSummary | null>(null);
  const [trends, setTrends] = useState<MetricsTrend[]>([]);
  const [attentionListings, setAttentionListings] = useState<ListingPerformanceDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<7 | 14 | 30>(7);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [storeData, metricsData, trendsData, attentionData] = await Promise.all([
        getStore(storeId),
        getStoreMetricsSummary(storeId),
        getStoreTrends(storeId, timeRange),
        getListingsNeedingAttention(storeId),
      ]);

      setStore(storeData);
      setMetrics(metricsData);
      setTrends(trendsData);
      setAttentionListings(attentionData);
    } catch (err) {
      setError('Failed to load monitoring data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [storeId, timeRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefreshHealth = async () => {
    try {
      setRefreshing(true);
      await refreshHealthScores(storeId);
      await fetchData();
    } catch (err) {
      setError('Failed to refresh health scores');
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  };

  const getHealthStateColor = (state: string) => {
    switch (state) {
      case 'healthy':
        return 'text-green-600 bg-green-100';
      case 'watch':
        return 'text-yellow-600 bg-yellow-100';
      case 'optimize':
        return 'text-orange-600 bg-orange-100';
      case 'critical':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href={`/stores/${storeId}`} className="text-blue-600 hover:underline text-sm mb-2 inline-block">
            ← Back to {store?.name || 'Store'}
          </Link>
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Performance Dashboard</h1>
              <p className="text-gray-600 mt-1">Monitor your listing performance and health</p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(parseInt(e.target.value) as 7 | 14 | 30)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
              </select>
              <button
                onClick={handleRefreshHealth}
                disabled={refreshing}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {refreshing ? 'Refreshing...' : 'Refresh Health'}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {metrics && (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Impressions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {metrics.totalImpressions7Day.toLocaleString()}
                </p>
                <p className="text-xs text-gray-400">Last 7 days</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Page Views</p>
                <p className="text-2xl font-bold text-gray-900">
                  {metrics.totalPageViews7Day.toLocaleString()}
                </p>
                <p className="text-xs text-gray-400">Last 7 days</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Sales</p>
                <p className="text-2xl font-bold text-gray-900">{metrics.totalSales7Day}</p>
                <p className="text-xs text-gray-400">Last 7 days</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Revenue</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${metrics.totalRevenue7Day.toFixed(2)}
                </p>
                <p className="text-xs text-gray-400">Last 7 days</p>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Average Health Score</p>
                <div className="flex items-end gap-2">
                  <p className="text-3xl font-bold text-gray-900">{metrics.averageHealthScore}</p>
                  <p className="text-lg text-gray-400 mb-1">/100</p>
                </div>
                <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${
                      metrics.averageHealthScore >= 70
                        ? 'bg-green-500'
                        : metrics.averageHealthScore >= 50
                        ? 'bg-yellow-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${metrics.averageHealthScore}%` }}
                  />
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Average CTR</p>
                <p className="text-3xl font-bold text-gray-900">{metrics.averageCTR}%</p>
                <p className="text-xs text-gray-400 mt-2">
                  {metrics.averageCTR >= 2 ? '✓ Above benchmark' : 'Below 2% benchmark'}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Conversion Rate</p>
                <p className="text-3xl font-bold text-gray-900">{metrics.averageConversionRate}%</p>
                <p className="text-xs text-gray-400 mt-2">
                  {metrics.averageConversionRate >= 1 ? '✓ Good performance' : 'Room for improvement'}
                </p>
              </div>
            </div>

            {/* Health Distribution */}
            <div className="bg-white rounded-lg shadow p-6 mb-8">
              <h3 className="text-lg font-semibold mb-4">Listing Health Distribution</h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-3xl font-bold text-green-600">{metrics.healthyListings}</div>
                  <div className="text-sm text-green-700 font-medium">Healthy</div>
                  <div className="text-xs text-gray-500 mt-1">Score 70+</div>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <div className="text-3xl font-bold text-yellow-600">{metrics.watchListings}</div>
                  <div className="text-sm text-yellow-700 font-medium">Watch</div>
                  <div className="text-xs text-gray-500 mt-1">Score 50-69</div>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-3xl font-bold text-orange-600">{metrics.optimizeListings}</div>
                  <div className="text-sm text-orange-700 font-medium">Optimize</div>
                  <div className="text-xs text-gray-500 mt-1">Score 30-49</div>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-3xl font-bold text-red-600">{metrics.criticalListings}</div>
                  <div className="text-sm text-red-700 font-medium">Critical</div>
                  <div className="text-xs text-gray-500 mt-1">Score &lt;30</div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Trends Chart Placeholder */}
        {trends.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h3 className="text-lg font-semibold mb-4">Performance Trends</h3>
            <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
              <div className="text-center text-gray-500">
                <p>Chart visualization would go here</p>
                <p className="text-sm mt-2">Showing {trends.length} days of data</p>
              </div>
            </div>
            {/* Simple data table as fallback */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="pb-2">Date</th>
                    <th className="pb-2">Impressions</th>
                    <th className="pb-2">Views</th>
                    <th className="pb-2">Sales</th>
                    <th className="pb-2">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {trends.slice(0, 7).map((trend) => (
                    <tr key={trend.date} className="border-t">
                      <td className="py-2">{trend.date}</td>
                      <td className="py-2">{trend.impressions}</td>
                      <td className="py-2">{trend.pageViews}</td>
                      <td className="py-2">{trend.sales}</td>
                      <td className="py-2">${trend.revenue.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Listings Needing Attention */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Listings Needing Attention</h3>
            <Link
              href={`/stores/${storeId}/optimization`}
              className="text-blue-600 hover:underline text-sm"
            >
              View Optimization Center →
            </Link>
          </div>

          {attentionListings.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <svg
                className="mx-auto h-12 w-12 text-green-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="mt-2">All listings are healthy!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {attentionListings.map((listing) => (
                <div
                  key={listing.listingId}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${getHealthStateColor(
                          listing.healthState
                        )}`}
                      >
                        {listing.healthState.toUpperCase()}
                      </span>
                      <span className="text-sm text-gray-500">Score: {listing.healthScore}</span>
                    </div>
                    <h4 className="font-medium text-gray-900 line-clamp-1">{listing.title}</h4>
                    <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                      <span>${listing.price.toFixed(2)}</span>
                      <span>{listing.impressions7Day} impressions</span>
                      <span>{listing.watchers} watchers</span>
                    </div>
                    {listing.recommendations.length > 0 && (
                      <p className="text-sm text-orange-600 mt-2">
                        💡 {listing.recommendations[0]}
                      </p>
                    )}
                  </div>
                  <Link
                    href={`/listings/${listing.listingId}`}
                    className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg text-sm"
                  >
                    View Details
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
