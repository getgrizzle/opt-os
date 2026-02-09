/**
 * Webflow API Integration
 * Handles fetching site pages and CMS items from Webflow.
 */

const WEBFLOW_API_BASE = 'https://api.webflow.com/v2';

interface WebflowPage {
  id: string;
  title: string;
  slug: string;
  createdOn: string;
  lastUpdated: string;
  archived: boolean;
  draft: boolean;
  seo?: {
    title?: string;
    description?: string;
  };
}

interface WebflowCollectionItem {
  id: string;
  fieldData: Record<string, unknown>;
  createdOn: string;
  lastUpdated: string;
  isArchived: boolean;
  isDraft: boolean;
}

interface WebflowCollection {
  id: string;
  displayName: string;
  slug: string;
}

async function webflowFetch<T>(path: string, apiToken?: string): Promise<T> {
  const token = apiToken || process.env.WEBFLOW_API_TOKEN;
  if (!token) throw new Error('Webflow API token not configured');

  const res = await fetch(`${WEBFLOW_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'accept-version': '2.0.0',
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Webflow API error ${res.status}: ${body}`);
  }

  return res.json();
}

export async function getSitePages(siteId: string, apiToken?: string): Promise<WebflowPage[]> {
  const data = await webflowFetch<{ pages: WebflowPage[] }>(
    `/sites/${siteId}/pages`,
    apiToken
  );
  return data.pages.filter((p) => !p.archived && !p.draft);
}

export async function getCollections(siteId: string, apiToken?: string): Promise<WebflowCollection[]> {
  const data = await webflowFetch<{ collections: WebflowCollection[] }>(
    `/sites/${siteId}/collections`,
    apiToken
  );
  return data.collections;
}

export async function getCollectionItems(
  collectionId: string,
  apiToken?: string
): Promise<WebflowCollectionItem[]> {
  const allItems: WebflowCollectionItem[] = [];
  let offset = 0;
  const limit = 100;

  while (true) {
    const data = await webflowFetch<{
      items: WebflowCollectionItem[];
      pagination: { total: number };
    }>(`/collections/${collectionId}/items?offset=${offset}&limit=${limit}`, apiToken);

    allItems.push(...data.items);

    if (allItems.length >= data.pagination.total) break;
    offset += limit;
  }

  return allItems.filter((item) => !item.isArchived && !item.isDraft);
}

export async function getAllSiteContent(siteId: string, domain: string, apiToken?: string) {
  // Get static pages
  const pages = await getSitePages(siteId, apiToken);
  const pageResults = pages.map((page) => ({
    cmsItemId: page.id,
    url: `https://${domain}/${page.slug}`,
    path: `/${page.slug}`,
    title: page.seo?.title || page.title,
    lastUpdated: page.lastUpdated,
  }));

  // Get CMS collection items
  const collections = await getCollections(siteId, apiToken);
  const cmsResults: typeof pageResults = [];

  for (const collection of collections) {
    const items = await getCollectionItems(collection.id, apiToken);
    for (const item of items) {
      const name = (item.fieldData.name as string) || (item.fieldData.title as string) || '';
      const slug = (item.fieldData.slug as string) || '';
      cmsResults.push({
        cmsItemId: item.id,
        url: `https://${domain}/${collection.slug}/${slug}`,
        path: `/${collection.slug}/${slug}`,
        title: name,
        lastUpdated: item.lastUpdated,
      });
    }
  }

  return [...pageResults, ...cmsResults];
}

// Push content update as a draft (Phase 2)
export async function updateCollectionItemDraft(
  collectionId: string,
  itemId: string,
  fieldData: Record<string, unknown>,
  apiToken?: string
): Promise<void> {
  const token = apiToken || process.env.WEBFLOW_API_TOKEN;
  if (!token) throw new Error('Webflow API token not configured');

  const res = await fetch(
    `${WEBFLOW_API_BASE}/collections/${collectionId}/items/${itemId}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'accept-version': '2.0.0',
      },
      body: JSON.stringify({ fieldData, isDraft: true }),
    }
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Webflow update error ${res.status}: ${body}`);
  }
}
