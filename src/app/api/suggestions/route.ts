import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { analyzeContent } from '@/lib/integrations/content-analyzer';
import { fetchPageTopQueries, getDateRange } from '@/lib/integrations/google-search-console';
import type { OpportunityType } from '@/types/database';

/**
 * GET: Fetch suggestions for an opportunity.
 */
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const opportunityId = request.nextUrl.searchParams.get('opportunity_id');

  if (!opportunityId) {
    return NextResponse.json({ error: 'opportunity_id required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('update_suggestions')
    .select('*')
    .eq('opportunity_id', opportunityId)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/**
 * POST: Generate AI suggestions for an opportunity.
 */
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const body = await request.json();
  const opportunityId = body.opportunity_id;

  if (!opportunityId) {
    return NextResponse.json({ error: 'opportunity_id required' }, { status: 400 });
  }

  // Get opportunity with page and site data
  const { data: opportunity, error: oppError } = await supabase
    .from('opportunities')
    .select(`
      *,
      page:pages!inner(
        id, url, path, title, content_snapshot, site_id,
        site:sites!inner(gsc_property_url)
      )
    `)
    .eq('id', opportunityId)
    .single();

  if (oppError || !opportunity) {
    return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 });
  }

  // Update status to analyzing
  await supabase
    .from('opportunities')
    .update({ status: 'analyzing' })
    .eq('id', opportunityId);

  try {
    // Fetch top queries for context
    let topQueries: { query: string; impressions: number; position: number }[] = [];
    const page = opportunity.page as { id: string; url: string; path: string; title: string; content_snapshot: string | null; site_id: string; site: { gsc_property_url: string | null } };
    if (page.site.gsc_property_url) {
      const dateRange = getDateRange(3);
      const queries = await fetchPageTopQueries(
        page.site.gsc_property_url,
        page.url,
        dateRange
      );
      topQueries = queries.map((q) => ({
        query: q.query,
        impressions: q.impressions,
        position: q.position,
      }));
    }

    const details = opportunity.details as Record<string, number | undefined>;

    // Generate AI suggestions
    const suggestions = await analyzeContent({
      pageUrl: page.url,
      pageTitle: page.title || page.path,
      currentContent: page.content_snapshot || `Page at ${page.url} (content not yet captured)`,
      opportunityType: opportunity.type as OpportunityType,
      metrics: {
        impressions: (details.impressions as number) || 0,
        clicks: (details.current_traffic as number) || 0,
        ctr: (details.current_ctr as number) || 0,
        averagePosition: (details.current_position as number) || 0,
        trafficChange: details.traffic_change_percent as number | undefined,
      },
      topQueries,
    });

    // Store suggestions in database
    const insertData = suggestions.map((s) => ({
      opportunity_id: opportunityId,
      type: s.type,
      status: 'draft' as const,
      title: s.title,
      description: s.description,
      original_content: s.originalContent,
      suggested_content: s.suggestedContent,
      rationale: s.rationale,
      expected_impact: s.expectedImpact,
    }));

    const { data: saved, error: insertError } = await supabase
      .from('update_suggestions')
      .insert(insertData)
      .select();

    if (insertError) throw insertError;

    // Update opportunity status
    await supabase
      .from('opportunities')
      .update({ status: 'ready_for_review' })
      .eq('id', opportunityId);

    return NextResponse.json({ success: true, suggestions: saved });
  } catch (error) {
    // Revert status on failure
    await supabase
      .from('opportunities')
      .update({ status: 'detected' })
      .eq('id', opportunityId);

    const message = error instanceof Error ? error.message : 'Analysis failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PATCH: Update a suggestion's status (approve/reject).
 */
export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const body = await request.json();

  const { id, status, suggested_content } = body;

  if (!id || !status) {
    return NextResponse.json({ error: 'id and status required' }, { status: 400 });
  }

  const { data: { user } } = await supabase.auth.getUser();

  const updateData: Record<string, unknown> = {
    status,
    reviewed_by: user?.id || null,
    reviewed_at: new Date().toISOString(),
  };

  // Allow editing the suggested content during review
  if (suggested_content !== undefined) {
    updateData.suggested_content = suggested_content;
  }

  const { data, error } = await supabase
    .from('update_suggestions')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
