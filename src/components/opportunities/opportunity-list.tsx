'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { OpportunityWithPage, OpportunityType, OpportunityStatus } from '@/types/database';

interface OpportunityListProps {
  opportunities: OpportunityWithPage[];
  loading?: boolean;
  onGenerateSuggestions: (opportunityId: string) => void;
  generatingId?: string | null;
}

const typeLabels: Record<OpportunityType, string> = {
  declining_traffic: 'Declining Traffic',
  low_ctr: 'Low CTR',
  near_page_one: 'Near Page 1',
  stale_content: 'Stale Content',
};

const typeVariants: Record<OpportunityType, 'danger' | 'warning' | 'info' | 'default'> = {
  declining_traffic: 'danger',
  low_ctr: 'warning',
  near_page_one: 'info',
  stale_content: 'default',
};

const statusVariants: Record<OpportunityStatus, 'default' | 'info' | 'success' | 'warning' | 'danger'> = {
  detected: 'default',
  analyzing: 'info',
  ready_for_review: 'warning',
  approved: 'success',
  rejected: 'danger',
  implemented: 'success',
};

export function OpportunityList({
  opportunities,
  loading,
  onGenerateSuggestions,
  generatingId,
}: OpportunityListProps) {
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-gray-200 bg-white">
        <p className="text-sm text-gray-500">Loading opportunities...</p>
      </div>
    );
  }

  if (opportunities.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-gray-200 bg-white">
        <p className="text-sm text-gray-500">No opportunities detected</p>
        <p className="mt-1 text-xs text-gray-400">
          Run opportunity detection to find pages that need updates
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {opportunities.map((opp) => (
        <div
          key={opp.id}
          className="rounded-lg border border-gray-200 bg-white p-4 transition-shadow hover:shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Badge variant={typeVariants[opp.type]}>
                  {typeLabels[opp.type]}
                </Badge>
                <Badge variant={statusVariants[opp.status]}>
                  {opp.status.replace(/_/g, ' ')}
                </Badge>
                <span className="text-xs text-gray-400">
                  Score: {opp.priority_score.toFixed(1)}
                </span>
              </div>

              <h3 className="mt-2 text-sm font-medium text-gray-900">
                {opp.page?.title || opp.page?.path || 'Unknown page'}
              </h3>
              <p className="mt-0.5 text-xs text-gray-500">
                {opp.page?.url}
              </p>

              <div className="mt-2 flex gap-4 text-xs text-gray-600">
                {opp.details.current_traffic !== undefined && (
                  <span>Traffic: {opp.details.current_traffic}</span>
                )}
                {opp.details.traffic_change_percent !== undefined && (
                  <span
                    className={
                      opp.details.traffic_change_percent < 0
                        ? 'text-red-600'
                        : 'text-green-600'
                    }
                  >
                    Change: {opp.details.traffic_change_percent > 0 ? '+' : ''}
                    {opp.details.traffic_change_percent.toFixed(1)}%
                  </span>
                )}
                {opp.details.current_position !== undefined && (
                  <span>Position: {opp.details.current_position.toFixed(1)}</span>
                )}
                {opp.details.impressions !== undefined && (
                  <span>Impressions: {opp.details.impressions}</span>
                )}
              </div>
            </div>

            <div className="ml-4">
              {(opp.status === 'detected' || opp.status === 'ready_for_review') && (
                <Button
                  size="sm"
                  variant={opp.status === 'detected' ? 'primary' : 'secondary'}
                  loading={generatingId === opp.id}
                  onClick={() => onGenerateSuggestions(opp.id)}
                >
                  {opp.status === 'detected' ? 'Generate Suggestions' : 'View Suggestions'}
                </Button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
