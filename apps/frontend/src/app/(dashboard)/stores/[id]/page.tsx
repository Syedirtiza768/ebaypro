'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  getStore,
  updateStore,
  deleteStore,
  getEbayConnectUrl,
  disconnectEbay,
  Store,
  UpdateStoreDto,
} from '@/lib/stores-api';
import { getStoreMetricsSummary, StoreMetricsSummary } from '@/lib/monitoring-api';
import { getOptimizationSummary, OptimizationSummary } from '@/lib/optimization-api';

export default function StoreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const storeId = params.id as string;

  const [store, setStore] = useState<Store | null>(null);
  const [metrics, setMetrics] = useState<StoreMetricsSummary | null>(null);
  const [optimization, setOptimization] = useState<OptimizationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'settings' | 'team'>('overview');
  const [saving, setSaving] = useState(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    name: '',
    description: '',
    automationLevel: 'semi_auto' as 'manual' | 'semi_auto' | 'full_auto',
    pricingStrategy: 'balanced' as 'aggressive' | 'balanced' | 'high_margin',
    abTestingEnabled: false,
    autoApplyRecommendations: false,
  });

  const fetchStoreData = useCallback(async () => {
    try {
      setLoading(true);
      const [storeData, metricsData, optData] = await Promise.all([
        getStore(storeId),
        getStoreMetricsSummary(storeId).catch(() => null),
        getOptimizationSummary(storeId).catch(() => null),
      ]);

      setStore(storeData);
      setMetrics(metricsData);
      setOptimization(optData);

      // Populate settings form
      setSettingsForm({
        name: storeData.name,
        description: storeData.description || '',
        automationLevel: storeData.settings.automationLevel,
        pricingStrategy: storeData.settings.pricingStrategy,
        abTestingEnabled: storeData.settings.abTestingEnabled,
        autoApplyRecommendations: storeData.settings.autoApplyRecommendations,
      });
    } catch (err) {
      setError('Failed to load store');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    fetchStoreData();
  }, [fetchStoreData]);

  const handleConnectEbay = async () => {
    try {
      const { authUrl } = await getEbayConnectUrl(storeId);
      window.location.href = authUrl;
    } catch (err) {
      setError('Failed to get eBay connection URL');
      console.error(err);
    }
  };

  const handleDisconnectEbay = async () => {
    if (!confirm('Are you sure you want to disconnect from eBay?')) return;

    try {
      const updatedStore = await disconnectEbay(storeId);
      setStore(updatedStore);
    } catch (err) {
      setError('Failed to disconnect from eBay');
      console.error(err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updatedStore = await updateStore(storeId, {
        name: settingsForm.name,
        description: settingsForm.description || undefined,
        settings: {
          automationLevel: settingsForm.automationLevel,
          pricingStrategy: settingsForm.pricingStrategy,
          abTestingEnabled: settingsForm.abTestingEnabled,
          autoApplyRecommendations: settingsForm.autoApplyRecommendations,
        },
      });
      setStore(updatedStore);
      setError(null);
    } catch (err) {
      setError('Failed to save settings');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStore = async () => {
    if (!confirm('Are you sure you want to delete this store? This action cannot be undone.')) return;

    try {
      await deleteStore(storeId);
      router.push('/stores');
    } catch (err) {
      setError('Failed to delete store');
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900">Store not found</h2>
          <Link href="/stores" className="text-blue-600 hover:underline mt-2 inline-block">
            Back to stores
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/stores" className="text-blue-600 hover:underline text-sm mb-2 inline-block">
            ← Back to Stores
          </Link>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{store.name}</h1>
              <p className="text-gray-600 mt-1">{store.description || 'No description'}</p>
            </div>
            <div className="flex items-center gap-2">
              {store.ebayConnected ? (
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  eBay Connected
                </span>
              ) : (
                <button
                  onClick={handleConnectEbay}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Connect eBay
                </button>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="flex space-x-8">
            {(['overview', 'settings', 'team'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm capitalize ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Active Listings</p>
                <p className="text-2xl font-bold text-gray-900">{store.activeListings}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Total Sales</p>
                <p className="text-2xl font-bold text-gray-900">{store.totalSales}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Revenue</p>
                <p className="text-2xl font-bold text-gray-900">${store.totalRevenue.toFixed(2)}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <p className="text-sm text-gray-500">Avg Health Score</p>
                <p className="text-2xl font-bold text-gray-900">{metrics?.averageHealthScore || 0}%</p>
              </div>
            </div>

            {/* Health Distribution */}
            {metrics && (
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold mb-4">Listing Health Distribution</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600">{metrics.healthyListings}</div>
                    <div className="text-sm text-gray-500">Healthy</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-yellow-600">{metrics.watchListings}</div>
                    <div className="text-sm text-gray-500">Watch</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-orange-600">{metrics.optimizeListings}</div>
                    <div className="text-sm text-gray-500">Optimize</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-red-600">{metrics.criticalListings}</div>
                    <div className="text-sm text-gray-500">Critical</div>
                  </div>
                </div>
              </div>
            )}

            {/* Optimization Summary */}
            {optimization && (
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">Optimization</h3>
                  <Link
                    href={`/stores/${storeId}/optimization`}
                    className="text-blue-600 hover:underline text-sm"
                  >
                    View All →
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-2xl font-bold text-yellow-600">
                      {optimization.pendingApproval}
                    </div>
                    <div className="text-sm text-gray-500">Pending Approval</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600">
                      {optimization.activeExperiments}
                    </div>
                    <div className="text-sm text-gray-500">Active A/B Tests</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-blue-600">
                      {optimization.listingsWithOpportunities}
                    </div>
                    <div className="text-sm text-gray-500">Opportunities</div>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link
                href={`/stores/${storeId}/monitoring`}
                className="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold text-gray-900">Performance Dashboard</h3>
                <p className="text-sm text-gray-500 mt-1">View detailed metrics and trends</p>
              </Link>
              <Link
                href={`/stores/${storeId}/optimization`}
                className="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold text-gray-900">Optimization Center</h3>
                <p className="text-sm text-gray-500 mt-1">Review and approve optimizations</p>
              </Link>
              <Link
                href={`/upload?storeId=${storeId}`}
                className="bg-white rounded-lg shadow p-6 hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold text-gray-900">Upload Images</h3>
                <p className="text-sm text-gray-500 mt-1">Add new products to this store</p>
              </Link>
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-lg shadow p-6">
            <form onSubmit={handleSaveSettings}>
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-4">Store Information</h3>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Store Name
                      </label>
                      <input
                        type="text"
                        value={settingsForm.name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        value={settingsForm.description}
                        onChange={(e) => setSettingsForm({ ...settingsForm, description: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        rows={3}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-4">Automation Settings</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Automation Level
                      </label>
                      <select
                        value={settingsForm.automationLevel}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            automationLevel: e.target.value as any,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="manual">Manual - Review all changes</option>
                        <option value="semi_auto">Semi-Auto - Auto-approve minor changes</option>
                        <option value="full_auto">Full Auto - Auto-apply all optimizations</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Pricing Strategy
                      </label>
                      <select
                        value={settingsForm.pricingStrategy}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            pricingStrategy: e.target.value as any,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="aggressive">Aggressive - Prioritize quick sales</option>
                        <option value="balanced">Balanced - Balance sales and margin</option>
                        <option value="high_margin">High Margin - Prioritize profits</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={settingsForm.abTestingEnabled}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, abTestingEnabled: e.target.checked })
                        }
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        Enable A/B Testing for optimizations
                      </span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={settingsForm.autoApplyRecommendations}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            autoApplyRecommendations: e.target.checked,
                          })
                        }
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">
                        Auto-apply AI recommendations (requires Full Auto)
                      </span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <button
                    type="button"
                    onClick={handleDeleteStore}
                    className="text-red-600 hover:text-red-700 text-sm"
                  >
                    Delete Store
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Settings'}
                  </button>
                </div>
              </div>
            </form>

            {/* eBay Connection Section */}
            <div className="mt-8 pt-8 border-t">
              <h3 className="text-lg font-semibold mb-4">eBay Connection</h3>
              {store.ebayConnected ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-green-600">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span>Connected to eBay ({store.ebayMarketplace || 'EBAY_US'})</span>
                  </div>
                  <p className="text-sm text-gray-500">
                    Connected since{' '}
                    {store.ebayConnectedAt
                      ? new Date(store.ebayConnectedAt).toLocaleDateString()
                      : 'Unknown'}
                  </p>
                  <button
                    onClick={handleDisconnectEbay}
                    className="text-red-600 hover:text-red-700 text-sm"
                  >
                    Disconnect from eBay
                  </button>
                </div>
              ) : (
                <div>
                  <p className="text-gray-600 mb-4">
                    Connect your eBay seller account to start publishing listings.
                  </p>
                  <button
                    onClick={handleConnectEbay}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Connect eBay Account
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Team Tab */}
        {activeTab === 'team' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Team Members</h3>
            <p className="text-gray-500">Team management coming soon...</p>
          </div>
        )}
      </div>
    </div>
  );
}
