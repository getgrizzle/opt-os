export type SiteStatus = 'active' | 'paused' | 'setup';
export type CmsPlatform = 'webflow' | 'wordpress';
export type OpportunityType = 'declining_traffic' | 'low_ctr' | 'near_page_one' | 'stale_content';
export type OpportunityStatus = 'detected' | 'analyzing' | 'ready_for_review' | 'approved' | 'rejected' | 'implemented';
export type SuggestionType = 'freshness' | 'semantic_expansion' | 'structure_improvement';
export type SuggestionStatus = 'draft' | 'approved' | 'rejected' | 'pushed_to_cms' | 'published';

export interface Site {
  id: string;
  name: string;
  domain: string;
  cms_platform: CmsPlatform;
  cms_api_key: string | null;
  cms_site_id: string | null;
  gsc_property_url: string | null;
  ga4_property_id: string | null;
  status: SiteStatus;
  created_at: string;
  updated_at: string;
}

export interface Page {
  id: string;
  site_id: string;
  url: string;
  path: string;
  title: string | null;
  cms_item_id: string | null;
  content_snapshot: string | null;
  content_hash: string | null;
  last_content_update: string | null;
  last_crawled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PerformanceMetric {
  id: string;
  page_id: string;
  date: string;
  impressions: number;
  clicks: number;
  ctr: number;
  average_position: number;
  sessions: number | null;
  engagement_rate: number | null;
  conversions: number | null;
  source: 'gsc' | 'ga4';
  created_at: string;
}

export interface Opportunity {
  id: string;
  page_id: string;
  type: OpportunityType;
  status: OpportunityStatus;
  priority_score: number;
  details: OpportunityDetails;
  detected_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OpportunityDetails {
  current_traffic?: number;
  previous_traffic?: number;
  traffic_change_percent?: number;
  current_position?: number;
  primary_keyword?: string;
  current_ctr?: number;
  expected_ctr?: number;
  impressions?: number;
  days_since_update?: number;
  potential_improvement?: number;
}

export interface UpdateSuggestion {
  id: string;
  opportunity_id: string;
  type: SuggestionType;
  status: SuggestionStatus;
  title: string;
  description: string;
  original_content: string | null;
  suggested_content: string | null;
  rationale: string;
  expected_impact: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdateHistory {
  id: string;
  page_id: string;
  suggestion_id: string | null;
  update_type: string;
  changes_summary: string;
  implemented_at: string;
  metrics_before: MetricsSnapshot | null;
  metrics_after: MetricsSnapshot | null;
  measured_at: string | null;
  created_at: string;
}

export interface MetricsSnapshot {
  impressions: number;
  clicks: number;
  ctr: number;
  average_position: number;
  sessions?: number;
}

// Joined types for the UI
export interface PageWithMetrics extends Page {
  site?: Site;
  latest_metrics?: PerformanceMetric;
  trend?: {
    impressions_change: number;
    clicks_change: number;
    ctr_change: number;
    position_change: number;
  };
}

export interface OpportunityWithPage extends Opportunity {
  page: PageWithMetrics;
  suggestions_count?: number;
}
