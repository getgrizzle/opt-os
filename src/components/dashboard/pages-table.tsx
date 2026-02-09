'use client';

import { formatNumber, formatPercent, formatPosition, getChangeIndicator } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { PageWithMetrics } from '@/types/database';

interface PagesTableProps {
  pages: PageWithMetrics[];
  loading?: boolean;
}

export function PagesTable({ pages, loading }: PagesTableProps) {
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-gray-200 bg-white">
        <p className="text-sm text-gray-500">Loading pages...</p>
      </div>
    );
  }

  if (pages.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-gray-200 bg-white">
        <p className="text-sm text-gray-500">No pages found</p>
        <p className="mt-1 text-xs text-gray-400">
          Run data collection to sync pages from your CMS
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium uppercase text-gray-500">
              Page
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
              Impressions
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
              Clicks
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
              CTR
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
              Position
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium uppercase text-gray-500">
              Trend
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {pages.map((page) => {
            const m = page.latest_metrics;
            const trend = page.trend;

            return (
              <tr key={page.id} className="hover:bg-gray-50">
                <td className="max-w-xs px-4 py-3">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {page.title || page.path}
                  </p>
                  <p className="truncate text-xs text-gray-500">{page.path}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-700">
                  {m ? formatNumber(m.impressions) : '-'}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-700">
                  {m ? formatNumber(m.clicks) : '-'}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-700">
                  {m ? formatPercent(m.ctr) : '-'}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-sm text-gray-700">
                  {m ? formatPosition(m.average_position) : '-'}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {trend ? (
                    <TrendBadge change={trend.clicks_change} />
                  ) : (
                    <span className="text-xs text-gray-400">-</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TrendBadge({ change }: { change: number }) {
  const { color, arrow } = getChangeIndicator(change);
  const variant =
    change > 5 ? 'success' : change < -5 ? 'danger' : 'default';

  return (
    <Badge variant={variant}>
      <span className={color}>
        {arrow} {Math.abs(change).toFixed(1)}%
      </span>
    </Badge>
  );
}
