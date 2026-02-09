-- Content Performance Optimization Platform - Initial Schema

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- ============================================
-- Sites: Client websites we're monitoring
-- ============================================
create table sites (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  domain text not null unique,
  cms_platform text not null check (cms_platform in ('webflow', 'wordpress')),
  cms_api_key text,
  cms_site_id text,
  gsc_property_url text,
  ga4_property_id text,
  status text not null default 'setup' check (status in ('active', 'paused', 'setup')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================
-- Pages: Individual URLs with content snapshots
-- ============================================
create table pages (
  id uuid primary key default uuid_generate_v4(),
  site_id uuid not null references sites(id) on delete cascade,
  url text not null,
  path text not null,
  title text,
  cms_item_id text,
  content_snapshot text,
  content_hash text,
  last_content_update timestamptz,
  last_crawled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(site_id, path)
);

-- ============================================
-- Performance Metrics: Time-series from GSC/GA4
-- ============================================
create table performance_metrics (
  id uuid primary key default uuid_generate_v4(),
  page_id uuid not null references pages(id) on delete cascade,
  date date not null,
  impressions integer not null default 0,
  clicks integer not null default 0,
  ctr numeric(5,4) not null default 0,
  average_position numeric(6,2) not null default 0,
  sessions integer,
  engagement_rate numeric(5,4),
  conversions integer,
  source text not null check (source in ('gsc', 'ga4')),
  created_at timestamptz not null default now(),
  unique(page_id, date, source)
);

-- ============================================
-- Opportunities: Flagged pages needing updates
-- ============================================
create table opportunities (
  id uuid primary key default uuid_generate_v4(),
  page_id uuid not null references pages(id) on delete cascade,
  type text not null check (type in ('declining_traffic', 'low_ctr', 'near_page_one', 'stale_content')),
  status text not null default 'detected' check (status in ('detected', 'analyzing', 'ready_for_review', 'approved', 'rejected', 'implemented')),
  priority_score numeric(8,2) not null default 0,
  details jsonb not null default '{}',
  detected_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================
-- Update Suggestions: AI-generated recommendations
-- ============================================
create table update_suggestions (
  id uuid primary key default uuid_generate_v4(),
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  type text not null check (type in ('freshness', 'semantic_expansion', 'structure_improvement')),
  status text not null default 'draft' check (status in ('draft', 'approved', 'rejected', 'pushed_to_cms', 'published')),
  title text not null,
  description text not null,
  original_content text,
  suggested_content text,
  rationale text not null,
  expected_impact text not null,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================
-- Update History: Tracking implementations & results
-- ============================================
create table update_history (
  id uuid primary key default uuid_generate_v4(),
  page_id uuid not null references pages(id) on delete cascade,
  suggestion_id uuid references update_suggestions(id) on delete set null,
  update_type text not null,
  changes_summary text not null,
  implemented_at timestamptz not null default now(),
  metrics_before jsonb,
  metrics_after jsonb,
  measured_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================
-- Indexes for query performance
-- ============================================
create index idx_pages_site_id on pages(site_id);
create index idx_performance_metrics_page_date on performance_metrics(page_id, date desc);
create index idx_performance_metrics_date on performance_metrics(date desc);
create index idx_opportunities_page_id on opportunities(page_id);
create index idx_opportunities_status on opportunities(status);
create index idx_opportunities_priority on opportunities(priority_score desc);
create index idx_update_suggestions_opportunity on update_suggestions(opportunity_id);
create index idx_update_suggestions_status on update_suggestions(status);
create index idx_update_history_page on update_history(page_id);

-- ============================================
-- Updated_at trigger function
-- ============================================
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger sites_updated_at before update on sites
  for each row execute function update_updated_at();
create trigger pages_updated_at before update on pages
  for each row execute function update_updated_at();
create trigger opportunities_updated_at before update on opportunities
  for each row execute function update_updated_at();
create trigger update_suggestions_updated_at before update on update_suggestions
  for each row execute function update_updated_at();

-- ============================================
-- Row Level Security (basic - expand as needed)
-- ============================================
alter table sites enable row level security;
alter table pages enable row level security;
alter table performance_metrics enable row level security;
alter table opportunities enable row level security;
alter table update_suggestions enable row level security;
alter table update_history enable row level security;

-- Allow authenticated users full access (small team)
create policy "Authenticated users can manage sites" on sites
  for all using (auth.role() = 'authenticated');
create policy "Authenticated users can manage pages" on pages
  for all using (auth.role() = 'authenticated');
create policy "Authenticated users can manage metrics" on performance_metrics
  for all using (auth.role() = 'authenticated');
create policy "Authenticated users can manage opportunities" on opportunities
  for all using (auth.role() = 'authenticated');
create policy "Authenticated users can manage suggestions" on update_suggestions
  for all using (auth.role() = 'authenticated');
create policy "Authenticated users can manage history" on update_history
  for all using (auth.role() = 'authenticated');
