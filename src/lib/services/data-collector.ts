/**
 * Data Collection Service
 * Orchestrates fetching data from Webflow and GSC, storing in Supabase.
 */

import { createServiceClient } from '@/lib/supabase/server';
import { getAllSiteContent } from '@/lib/integrations/webflow';
import { fetchSearchAnalytics, getDateRange } from '@/lib/integrations/google-search-console';
import type { Site } from '@/types/database';

/**
 * Sync pages from Webflow CMS into the database.
 */
export async function syncWebflowPages(site: Site): Promise<{ synced: number; created: number }> {
  if (!site.cms_site_id || !site.cms_api_key) {
    throw new Error(`Site ${site.name} missing Webflow configuration`);
  }

  const supabase = createServiceClient();
  const webflowPages = await getAllSiteContent(site.cms_site_id, site.domain, site.cms_api_key);

  let created = 0;

  for (const wp of webflowPages) {
    const { data: existing } = await supabase
      .from('pages')
      .select('id')
      .eq('site_id', site.id)
      .eq('path', wp.path)
      .single();

    if (existing) {
      await supabase
        .from('pages')
        .update({
          title: wp.title,
          url: wp.url,
          cms_item_id: wp.cmsItemId,
          last_content_update: wp.lastUpdated,
          last_crawled_at: new Date().toISOString(),
        })
        .eq('id', existing.id);
    } else {
      await supabase.from('pages').insert({
        site_id: site.id,
        url: wp.url,
        path: wp.path,
        title: wp.title,
        cms_item_id: wp.cmsItemId,
        last_content_update: wp.lastUpdated,
        last_crawled_at: new Date().toISOString(),
      });
      created++;
    }
  }

  return { synced: webflowPages.length, created };
}

/**
 * Collect GSC performance metrics for all pages of a site.
 */
export async function collectGSCMetrics(
  site: Site,
  monthsBack = 6
): Promise<{ collected: number }> {
  if (!site.gsc_property_url) {
    throw new Error(`Site ${site.name} missing GSC property URL`);
  }

  const supabase = createServiceClient();
  const dateRange = getDateRange(monthsBack);
  const gscData = await fetchSearchAnalytics(site.gsc_property_url, dateRange);

  let collected = 0;

  for (const row of gscData) {
    // Match GSC page URL to our stored pages
    const url = new URL(row.page);
    const path = url.pathname;

    const { data: page } = await supabase
      .from('pages')
      .select('id')
      .eq('site_id', site.id)
      .eq('path', path)
      .single();

    if (!page) continue; // Page not tracked yet

    // GSC aggregate query returns totals for the date range,
    // so we store as a single metric entry with the end date
    const { error } = await supabase.from('performance_metrics').upsert(
      {
        page_id: page.id,
        date: dateRange.endDate,
        impressions: row.impressions,
        clicks: row.clicks,
        ctr: row.ctr,
        average_position: row.position,
        source: 'gsc',
      },
      { onConflict: 'page_id,date,source' }
    );

    if (!error) collected++;
  }

  return { collected };
}

/**
 * Collect daily GSC metrics for a specific date range.
 * Used for more granular time-series data.
 */
export async function collectDailyGSCMetrics(
  site: Site,
  startDate: string,
  endDate: string
): Promise<{ collected: number }> {
  if (!site.gsc_property_url) {
    throw new Error(`Site ${site.name} missing GSC property URL`);
  }

  const supabase = createServiceClient();

  // Fetch data with date dimension
  const gscData = await fetchSearchAnalytics(site.gsc_property_url, {
    startDate,
    endDate,
  });

  let collected = 0;

  for (const row of gscData) {
    const url = new URL(row.page);
    const path = url.pathname;

    const { data: page } = await supabase
      .from('pages')
      .select('id')
      .eq('site_id', site.id)
      .eq('path', path)
      .single();

    if (!page) continue;

    const { error } = await supabase.from('performance_metrics').upsert(
      {
        page_id: page.id,
        date: endDate,
        impressions: row.impressions,
        clicks: row.clicks,
        ctr: row.ctr,
        average_position: row.position,
        source: 'gsc',
      },
      { onConflict: 'page_id,date,source' }
    );

    if (!error) collected++;
  }

  return { collected };
}

/**
 * Run full data collection for a site.
 */
export async function runFullCollection(siteId: string): Promise<{
  pages: { synced: number; created: number };
  metrics: { collected: number };
}> {
  const supabase = createServiceClient();

  const { data: site, error } = await supabase
    .from('sites')
    .select('*')
    .eq('id', siteId)
    .single();

  if (error || !site) throw new Error(`Site ${siteId} not found`);

  // Step 1: Sync pages from CMS
  let pagesResult = { synced: 0, created: 0 };
  if (site.cms_platform === 'webflow' && site.cms_site_id) {
    pagesResult = await syncWebflowPages(site as Site);
  }

  // Step 2: Collect GSC metrics
  let metricsResult = { collected: 0 };
  if (site.gsc_property_url) {
    metricsResult = await collectGSCMetrics(site as Site);
  }

  // Update site status to active after first collection
  if (site.status === 'setup') {
    await supabase.from('sites').update({ status: 'active' }).eq('id', siteId);
  }

  return { pages: pagesResult, metrics: metricsResult };
}
