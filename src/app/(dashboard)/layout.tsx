'use client';

import { useState, useCallback } from 'react';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeSiteId, setActiveSiteId] = useState<string | null>(null);

  const handleSiteChange = useCallback((siteId: string) => {
    setActiveSiteId(siteId);
    // Store in sessionStorage so child pages can access it
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('activeSiteId', siteId);
    }
  }, []);

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header activeSiteId={activeSiteId} onSiteChange={handleSiteChange} />
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
