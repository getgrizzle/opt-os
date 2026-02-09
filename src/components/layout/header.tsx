'use client';

import { useEffect, useState } from 'react';
import type { Site } from '@/types/database';

interface HeaderProps {
  activeSiteId: string | null;
  onSiteChange: (siteId: string) => void;
}

export function Header({ activeSiteId, onSiteChange }: HeaderProps) {
  const [sites, setSites] = useState<Site[]>([]);

  useEffect(() => {
    fetch('/api/sites')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setSites(data);
          if (!activeSiteId && data.length > 0) {
            onSiteChange(data[0].id);
          }
        }
      })
      .catch(console.error);
  }, [activeSiteId, onSiteChange]);

  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
        {sites.length > 0 && (
          <select
            value={activeSiteId || ''}
            onChange={(e) => onSiteChange(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name} ({site.domain})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-500">
          {sites.find((s) => s.id === activeSiteId)?.status === 'active'
            ? 'Collecting data'
            : 'Setup required'}
        </span>
      </div>
    </header>
  );
}
