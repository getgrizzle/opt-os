/**
 * Google Search Console API Integration
 * Fetches search analytics data (impressions, clicks, CTR, position) per page.
 */

import { google } from 'googleapis';

function getAuthClient() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!clientEmail || !privateKey) {
    throw new Error('Google service account credentials not configured');
  }

  return new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
  });
}

export interface GSCPageData {
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GSCDateRange {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

/**
 * Fetch search analytics data grouped by page for a date range.
 */
export async function fetchSearchAnalytics(
  siteUrl: string,
  dateRange: GSCDateRange,
  rowLimit = 5000
): Promise<GSCPageData[]> {
  const auth = getAuthClient();
  const searchconsole = google.searchconsole({ version: 'v1', auth });

  const response = await searchconsole.searchanalytics.query({
    siteUrl,
    requestBody: {
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      dimensions: ['page'],
      rowLimit,
      type: 'web',
    },
  });

  return (response.data.rows || []).map((row) => ({
    page: row.keys![0],
    clicks: row.clicks || 0,
    impressions: row.impressions || 0,
    ctr: row.ctr || 0,
    position: row.position || 0,
  }));
}

/**
 * Fetch daily search analytics for a specific page URL.
 */
export async function fetchPageDailyMetrics(
  siteUrl: string,
  pageUrl: string,
  dateRange: GSCDateRange
): Promise<{ date: string; clicks: number; impressions: number; ctr: number; position: number }[]> {
  const auth = getAuthClient();
  const searchconsole = google.searchconsole({ version: 'v1', auth });

  const response = await searchconsole.searchanalytics.query({
    siteUrl,
    requestBody: {
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      dimensions: ['date'],
      dimensionFilterGroups: [
        {
          filters: [
            {
              dimension: 'page',
              operator: 'equals',
              expression: pageUrl,
            },
          ],
        },
      ],
      type: 'web',
    },
  });

  return (response.data.rows || []).map((row) => ({
    date: row.keys![0],
    clicks: row.clicks || 0,
    impressions: row.impressions || 0,
    ctr: row.ctr || 0,
    position: row.position || 0,
  }));
}

/**
 * Fetch top queries for a specific page.
 */
export async function fetchPageTopQueries(
  siteUrl: string,
  pageUrl: string,
  dateRange: GSCDateRange,
  rowLimit = 50
): Promise<{ query: string; clicks: number; impressions: number; ctr: number; position: number }[]> {
  const auth = getAuthClient();
  const searchconsole = google.searchconsole({ version: 'v1', auth });

  const response = await searchconsole.searchanalytics.query({
    siteUrl,
    requestBody: {
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      dimensions: ['query'],
      dimensionFilterGroups: [
        {
          filters: [
            {
              dimension: 'page',
              operator: 'equals',
              expression: pageUrl,
            },
          ],
        },
      ],
      rowLimit,
      type: 'web',
    },
  });

  return (response.data.rows || []).map((row) => ({
    query: row.keys![0],
    clicks: row.clicks || 0,
    impressions: row.impressions || 0,
    ctr: row.ctr || 0,
    position: row.position || 0,
  }));
}

/**
 * Get date range helper - returns ISO date strings for the past N months.
 */
export function getDateRange(monthsBack: number): GSCDateRange {
  const end = new Date();
  end.setDate(end.getDate() - 3); // GSC data has ~3 day delay
  const start = new Date(end);
  start.setMonth(start.getMonth() - monthsBack);

  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  };
}
