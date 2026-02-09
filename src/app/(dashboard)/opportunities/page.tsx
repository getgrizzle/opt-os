'use client';

import { useEffect, useState, useCallback } from 'react';
import { OpportunityList } from '@/components/opportunities/opportunity-list';
import { Button } from '@/components/ui/button';
import type { OpportunityWithPage } from '@/types/database';

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<OpportunityWithPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [detecting, setDetecting] = useState(false);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const getActiveSiteId = () => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('activeSiteId');
    }
    return null;
  };

  const loadOpportunities = useCallback(async () => {
    const siteId = getActiveSiteId();
    if (!siteId) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/opportunities?site_id=${siteId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setOpportunities(data);
      }
    } catch (error) {
      console.error('Failed to load opportunities:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (getActiveSiteId()) {
        loadOpportunities();
        clearInterval(interval);
      }
    }, 500);

    loadOpportunities();
    return () => clearInterval(interval);
  }, [loadOpportunities]);

  const handleDetect = async () => {
    const siteId = getActiveSiteId();
    if (!siteId) return;

    setDetecting(true);
    setMessage(null);

    try {
      const res = await fetch('/api/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site_id: siteId }),
      });
      const data = await res.json();

      if (data.success) {
        const types = Object.entries(data.byType)
          .map(([type, count]) => `${count} ${type.replace(/_/g, ' ')}`)
          .join(', ');
        setMessage(`Detected ${data.detected} opportunities: ${types || 'none'}`);
        await loadOpportunities();
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : 'Failed'}`);
    } finally {
      setDetecting(false);
    }
  };

  const handleGenerateSuggestions = async (opportunityId: string) => {
    setGeneratingId(opportunityId);

    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunity_id: opportunityId }),
      });
      const data = await res.json();

      if (data.success) {
        setMessage(`Generated ${data.suggestions.length} suggestions`);
        await loadOpportunities();
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : 'Failed'}`);
    } finally {
      setGeneratingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Opportunities</h2>
          <p className="text-sm text-gray-500">
            Pages that need content updates, sorted by priority
          </p>
        </div>
        <Button loading={detecting} onClick={handleDetect}>
          {detecting ? 'Analyzing...' : 'Run Detection'}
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

      <OpportunityList
        opportunities={opportunities}
        loading={loading}
        onGenerateSuggestions={handleGenerateSuggestions}
        generatingId={generatingId}
      />
    </div>
  );
}
