'use client';

import { useEffect, useState, useCallback } from 'react';
import { SuggestionReview } from '@/components/suggestions/suggestion-review';
import type { UpdateSuggestion } from '@/types/database';

export default function SuggestionsPage() {
  const [suggestions, setSuggestions] = useState<UpdateSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const getActiveSiteId = () => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('activeSiteId');
    }
    return null;
  };

  const loadSuggestions = useCallback(async () => {
    const siteId = getActiveSiteId();
    if (!siteId) {
      setLoading(false);
      return;
    }

    try {
      // Get all opportunities for this site, then load their suggestions
      const oppRes = await fetch(`/api/opportunities?site_id=${siteId}`);
      const opps = await oppRes.json();

      if (!Array.isArray(opps)) {
        setLoading(false);
        return;
      }

      const allSuggestions: UpdateSuggestion[] = [];
      for (const opp of opps) {
        if (opp.status === 'ready_for_review' || opp.status === 'approved') {
          const sugRes = await fetch(`/api/suggestions?opportunity_id=${opp.id}`);
          const sugs = await sugRes.json();
          if (Array.isArray(sugs)) {
            allSuggestions.push(...sugs);
          }
        }
      }

      setSuggestions(allSuggestions);
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (getActiveSiteId()) {
        loadSuggestions();
        clearInterval(interval);
      }
    }, 500);

    loadSuggestions();
    return () => clearInterval(interval);
  }, [loadSuggestions]);

  const handleApprove = async (id: string, editedContent?: string) => {
    try {
      const body: Record<string, string> = { id, status: 'approved' };
      if (editedContent) body.suggested_content = editedContent;

      const res = await fetch('/api/suggestions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (data.id) {
        setMessage('Suggestion approved');
        await loadSuggestions();
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : 'Failed'}`);
    }
  };

  const handleReject = async (id: string) => {
    try {
      const res = await fetch('/api/suggestions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'rejected' }),
      });
      const data = await res.json();

      if (data.id) {
        setMessage('Suggestion rejected');
        await loadSuggestions();
      } else {
        setMessage(`Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`Error: ${error instanceof Error ? error.message : 'Failed'}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          Content Update Suggestions
        </h2>
        <p className="text-sm text-gray-500">
          Review and approve AI-generated content update recommendations
        </p>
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

      <div className="flex gap-4">
        <button
          className="text-sm font-medium text-blue-600 hover:underline"
          onClick={() => loadSuggestions()}
        >
          Refresh
        </button>
        <span className="text-sm text-gray-400">
          {suggestions.filter((s) => s.status === 'draft').length} pending review
        </span>
      </div>

      <SuggestionReview
        suggestions={suggestions}
        onApprove={handleApprove}
        onReject={handleReject}
        loading={loading}
      />
    </div>
  );
}
