'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getStore, Store } from '@/lib/stores-api';
import {
  getOptimizationSummary,
  getPendingActions,
  getActiveExperiments,
  getCompletedExperiments,
  approveAction,
  rejectAction,
  applyAction,
  endExperiment,
  OptimizationSummary,
  OptimizationActionDetail,
  ABTestResult,
} from '@/lib/optimization-api';

export default function OptimizationCenterPage() {
  const params = useParams();
  const storeId = params.id as string;

  const [store, setStore] = useState<Store | null>(null);
  const [summary, setSummary] = useState<OptimizationSummary | null>(null);
  const [pendingActions, setPendingActions] = useState<OptimizationActionDetail[]>([]);
  const [activeExperiments, setActiveExperiments] = useState<OptimizationActionDetail[]>([]);
  const [completedExperiments, setCompletedExperiments] = useState<ABTestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'experiments' | 'history'>('pending');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [storeData, summaryData, pendingData, activeExp, completedExp] = await Promise.all([
        getStore(storeId),
        getOptimizationSummary(storeId),
        getPendingActions(storeId),
        getActiveExperiments(storeId),
        getCompletedExperiments(storeId),
      ]);

      setStore(storeData);
      setSummary(summaryData);
      setPendingActions(pendingData);
      setActiveExperiments(activeExp);
      setCompletedExperiments(completedExp);
    } catch (err) {
      setError('Failed to load optimization data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleApprove = async (actionId: string, asAbTest: boolean = false) => {
    try {
      setActionLoading(actionId);
      await approveAction(actionId, asAbTest);
      await fetchData();
    } catch (err) {
      setError('Failed to approve action');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (actionId: string) => {
    if (!rejectReason.trim()) {
      setError('Please provide a rejection reason');
      return;
    }

    try {
      setActionLoading(actionId);
      await rejectAction(actionId, rejectReason);
      setShowRejectModal(null);
      setRejectReason('');
      await fetchData();
    } catch (err) {
      setError('Failed to reject action');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleApply = async (actionId: string) => {
    try {
      setActionLoading(actionId);
      await applyAction(actionId);
      await fetchData();
    } catch (err) {
      setError('Failed to apply action');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleEndExperiment = async (experimentId: string) => {
    try {
      setActionLoading(experimentId);
      await endExperiment(experimentId);
      await fetchData();
    } catch (err) {
      setError('Failed to end experiment');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const getTriggerLabel = (trigger: string) => {
    const labels: Record<string, string> = {
      low_impressions: 'Low Impressions',
      low_ctr: 'Low CTR',
      high_views_low_sales: 'High Views, Low Sales',
      high_watchers_low_sales: 'High Watchers, Low Sales',
      price_undercut: 'Price Undercut',
      ebay_recommendation: 'eBay Recommendation',
      scheduled: 'Scheduled',
      manual: 'Manual',
    };
    return labels[trigger] || trigger;
  };

  const getDimensionLabel = (dimension: string) => {
    const labels: Record<string, string> = {
      title: 'Title',
      description: 'Description',
      price: 'Price',
      item_specifics: 'Item Specifics',
      images: 'Images',
      category: 'Category',
      shipping: 'Shipping',
    };
    return labels[dimension] || dimension;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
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
              <h1 className="text-2xl font-bold text-gray-900">Optimization Center</h1>
              <p className="text-gray-600 mt-1">Review and approve AI-powered optimizations</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
            <button onClick={() => setError(null)} className="ml-4 text-red-800 underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">Pending Approval</p>
              <p className="text-2xl font-bold text-yellow-600">{summary.pendingApproval}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">Approved</p>
              <p className="text-2xl font-bold text-blue-600">{summary.approved}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">Applied</p>
              <p className="text-2xl font-bold text-green-600">{summary.applied}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">Active A/B Tests</p>
              <p className="text-2xl font-bold text-purple-600">{summary.activeExperiments}</p>
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-sm text-gray-500">Opportunities</p>
              <p className="text-2xl font-bold text-gray-900">{summary.listingsWithOpportunities}</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('pending')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'pending'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Pending Approval ({pendingActions.length})
            </button>
            <button
              onClick={() => setActiveTab('experiments')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'experiments'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Active Experiments ({activeExperiments.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'history'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              History
            </button>
          </nav>
        </div>

        {/* Pending Actions Tab */}
        {activeTab === 'pending' && (
          <div className="space-y-4">
            {pendingActions.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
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
                <p className="mt-4 text-gray-500">No pending optimizations</p>
              </div>
            ) : (
              pendingActions.map((action) => (
                <div key={action.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-semibold text-gray-900">{action.listingTitle}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded">
                          {getTriggerLabel(action.trigger)}
                        </span>
                        {action.dimensions.map((dim) => (
                          <span
                            key={dim}
                            className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded"
                          >
                            {getDimensionLabel(dim)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-sm text-gray-500">
                      {new Date(action.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Changes */}
                  <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Proposed Changes:</h4>
                    {Object.entries(action.changes).map(([field, change]) => (
                      <div key={field} className="mb-2">
                        <span className="text-sm font-medium text-gray-600 capitalize">{field}:</span>
                        <div className="grid grid-cols-2 gap-4 mt-1">
                          <div className="text-sm">
                            <span className="text-gray-400">Before:</span>
                            <p className="text-gray-700 line-clamp-2">
                              {typeof change.before === 'number'
                                ? `$${change.before.toFixed(2)}`
                                : change.before}
                            </p>
                          </div>
                          <div className="text-sm">
                            <span className="text-green-600">After:</span>
                            <p className="text-gray-900 font-medium line-clamp-2">
                              {typeof change.after === 'number'
                                ? `$${change.after.toFixed(2)}`
                                : change.after}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* AI Reasoning */}
                  {action.aiReasoning && (
                    <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                      <h4 className="text-sm font-medium text-blue-800 mb-1">💡 AI Reasoning:</h4>
                      <p className="text-sm text-blue-700">{action.aiReasoning}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex justify-end gap-3">
                    <button
                      onClick={() => setShowRejectModal(action.id)}
                      disabled={actionLoading === action.id}
                      className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleApprove(action.id, true)}
                      disabled={actionLoading === action.id}
                      className="px-4 py-2 text-purple-600 hover:bg-purple-50 rounded-lg disabled:opacity-50"
                    >
                      {actionLoading === action.id ? 'Loading...' : 'Approve as A/B Test'}
                    </button>
                    <button
                      onClick={() => handleApprove(action.id, false)}
                      disabled={actionLoading === action.id}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {actionLoading === action.id ? 'Loading...' : 'Approve & Apply'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Active Experiments Tab */}
        {activeTab === 'experiments' && (
          <div className="space-y-4">
            {activeExperiments.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
                  />
                </svg>
                <p className="mt-4 text-gray-500">No active A/B tests</p>
                <p className="text-sm text-gray-400 mt-2">
                  Approve an optimization as an A/B test to start experimenting
                </p>
              </div>
            ) : (
              activeExperiments.map((exp) => (
                <div key={exp.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-xs rounded mb-2 inline-block">
                        A/B TEST ACTIVE
                      </span>
                      <h3 className="font-semibold text-gray-900">{exp.listingTitle}</h3>
                    </div>
                    <button
                      onClick={() => handleEndExperiment(exp.id)}
                      disabled={actionLoading === exp.id}
                      className="px-4 py-2 text-orange-600 hover:bg-orange-50 rounded-lg disabled:opacity-50"
                    >
                      {actionLoading === exp.id ? 'Ending...' : 'End Experiment'}
                    </button>
                  </div>
                  <div className="text-sm text-gray-500">
                    Started: {new Date(exp.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <h3 className="font-semibold text-gray-900">Completed Experiments</h3>
            </div>
            {completedExperiments.length === 0 ? (
              <div className="p-8 text-center text-gray-500">No completed experiments yet</div>
            ) : (
              <div className="divide-y">
                {completedExperiments.map((result) => (
                  <div key={result.experimentId} className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-medium text-gray-900">Listing: {result.listingId}</h4>
                        <p className="text-sm text-gray-500 mt-1">
                          {result.durationDays} days • Ended{' '}
                          {result.endDate ? new Date(result.endDate).toLocaleDateString() : 'Unknown'}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                          result.winner === 'variant'
                            ? 'bg-green-100 text-green-800'
                            : result.winner === 'control'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {result.winner === 'variant'
                          ? '✓ Variant Won'
                          : result.winner === 'control'
                          ? '✗ Control Won'
                          : '? Inconclusive'}
                      </span>
                    </div>

                    {/* Metrics Comparison */}
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div className="p-4 bg-gray-50 rounded-lg">
                        <h5 className="text-sm font-medium text-gray-600 mb-2">Control (Original)</h5>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>CTR: {result.controlMetrics.ctr.toFixed(2)}%</div>
                          <div>Conv: {result.controlMetrics.conversionRate.toFixed(2)}%</div>
                          <div>Sales: {result.controlMetrics.sales}</div>
                          <div>Revenue: ${result.controlMetrics.revenue.toFixed(2)}</div>
                        </div>
                      </div>
                      <div className="p-4 bg-blue-50 rounded-lg">
                        <h5 className="text-sm font-medium text-blue-700 mb-2">Variant (Optimized)</h5>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>CTR: {result.variantMetrics.ctr.toFixed(2)}%</div>
                          <div>Conv: {result.variantMetrics.conversionRate.toFixed(2)}%</div>
                          <div>Sales: {result.variantMetrics.sales}</div>
                          <div>Revenue: ${result.variantMetrics.revenue.toFixed(2)}</div>
                        </div>
                      </div>
                    </div>

                    {/* Recommendations */}
                    {result.recommendations.length > 0 && (
                      <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                        <h5 className="text-sm font-medium text-yellow-800 mb-1">Recommendations:</h5>
                        <ul className="text-sm text-yellow-700 list-disc list-inside">
                          {result.recommendations.map((rec, i) => (
                            <li key={i}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Reject Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h2 className="text-xl font-bold mb-4">Reject Optimization</h2>
              <p className="text-gray-600 mb-4">Please provide a reason for rejecting this optimization:</p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Enter rejection reason..."
                rows={3}
              />
              <div className="flex justify-end gap-3 mt-4">
                <button
                  onClick={() => {
                    setShowRejectModal(null);
                    setRejectReason('');
                  }}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleReject(showRejectModal)}
                  disabled={!rejectReason.trim() || actionLoading === showRejectModal}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {actionLoading === showRejectModal ? 'Rejecting...' : 'Reject'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
