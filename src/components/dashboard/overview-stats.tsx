'use client';

import { StatCard } from '@/components/ui/stat-card';
import { formatNumber, formatPercent } from '@/lib/utils';
import type { PageWithMetrics } from '@/types/database';

interface OverviewStatsProps {
  pages: PageWithMetrics[];
}

export function OverviewStats({ pages }: OverviewStatsProps) {
  const pagesWithMetrics = pages.filter((p) => p.latest_metrics);

  const totalImpressions = pagesWithMetrics.reduce(
    (sum, p) => sum + (p.latest_metrics?.impressions || 0),
    0
  );
  const totalClicks = pagesWithMetrics.reduce(
    (sum, p) => sum + (p.latest_metrics?.clicks || 0),
    0
  );
  const avgCtr =
    pagesWithMetrics.length > 0
      ? pagesWithMetrics.reduce((sum, p) => sum + (p.latest_metrics?.ctr || 0), 0) /
        pagesWithMetrics.length
      : 0;
  const avgPosition =
    pagesWithMetrics.length > 0
      ? pagesWithMetrics.reduce(
          (sum, p) => sum + (p.latest_metrics?.average_position || 0),
          0
        ) / pagesWithMetrics.length
      : 0;

  // Calculate average trends
  const pagesWithTrends = pages.filter((p) => p.trend);
  const avgClicksChange =
    pagesWithTrends.length > 0
      ? pagesWithTrends.reduce((sum, p) => sum + (p.trend?.clicks_change || 0), 0) /
        pagesWithTrends.length
      : undefined;

  const avgImpressionsChange =
    pagesWithTrends.length > 0
      ? pagesWithTrends.reduce((sum, p) => sum + (p.trend?.impressions_change || 0), 0) /
        pagesWithTrends.length
      : undefined;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Total Impressions"
        value={formatNumber(totalImpressions)}
        change={avgImpressionsChange}
        changeLabel="avg"
      />
      <StatCard
        label="Total Clicks"
        value={formatNumber(totalClicks)}
        change={avgClicksChange}
        changeLabel="avg"
      />
      <StatCard
        label="Avg. CTR"
        value={formatPercent(avgCtr)}
      />
      <StatCard
        label="Avg. Position"
        value={avgPosition > 0 ? avgPosition.toFixed(1) : '-'}
      />
    </div>
  );
}
