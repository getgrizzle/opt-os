'use client';

import { useEffect, useState, useCallback } from 'react';
import { OverviewStats } from '@/components/dashboard/overview-stats';
import { PagesTable } from '@/components/dashboard/pages-table';
import { Button } from '@/components/ui/button';
import type { PageWithMetrics } from '@/types/database';

export default function DashboardPage() {
  const [pages, setPages] = useState<PageWithMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [collecting, setCollecting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const getActiveSiteId = () => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('activeSiteId');
    }
    return null;
  };

  const loadPages = useCallback(async () => {
    const siteId = getActiveSiteId();
    if (!siteId) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/pages?site_id=${siteId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setPages(data);
      }
    } catch (error) {
      console.error('Failed to load pages:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Re-check for site ID periodically (set by header)
    const interval = setInterval(() => {
      if (getActiveSiteId()) {
        loadPages();
        clearInterval(interval);
      }
    }, 500);

    loadPages();
    return () => clearInterval(interval);
  }, [loadPages]);

  const handleCollect = async () => {
    const siteId = getActiveSiteId();
    if (!siteId) return;

    setCollecting(true);
    setMessage(null);

    try {
      const res = await fetch('/api/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site_id: siteId }),
      });
      const data = await res.json();

      if (data.success) {
        setMessage(
          `Synced ${data.pages.synced} pages (${data.pages.created} new), collected ${data.metrics.collected} metrics`
        );
        await loadPages();
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : 'Failed'}`);
    } finally {
      setCollecting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">
            Content Performance Overview
          </h2>
          <p className="text-sm text-gray-500">
            Monitor your pages and identify optimization opportunities
          </p>
        </div>
        <Button loading={collecting} onClick={handleCollect}>
          {collecting ? 'Collecting...' : 'Sync Data'}
        </Button>
      </div>

      {message && (
        <div
          className={`rounded-lg p-3 text-sm ${
            message.startsWith('Error')
              ? 'bg-red-50 text-red-700'
              : 'bg-green-50 text-green-700'
          }`}
        >
          {message}
        </div>
      )}

      <OverviewStats pages={pages} />

      <div>
        <h3 className="mb-3 text-sm font-medium text-gray-700">All Pages</h3>
        <PagesTable pages={pages} loading={loading} />
      </div>
    </div>
  );
}
