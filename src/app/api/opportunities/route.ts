import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { detectOpportunities } from '@/lib/services/opportunity-detector';

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const siteId = request.nextUrl.searchParams.get('site_id');
  const status = request.nextUrl.searchParams.get('status');

  if (!siteId) {
    return NextResponse.json({ error: 'site_id required' }, { status: 400 });
  }

  // Get pages for this site first
  const { data: pages } = await supabase
    .from('pages')
    .select('id')
    .eq('site_id', siteId);

  if (!pages || pages.length === 0) {
    return NextResponse.json([]);
  }

  const pageIds = pages.map((p) => p.id);

  let query = supabase
    .from('opportunities')
    .select(`
      *,
      page:pages!inner(id, url, path, title, site_id)
    `)
    .in('page_id', pageIds)
    .order('priority_score', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/**
 * Trigger opportunity detection for a site.
 */
export async function POST(request: NextRequest) {
  const body = await request.json();
  const siteId = body.site_id;

  if (!siteId) {
    return NextResponse.json({ error: 'site_id required' }, { status: 400 });
  }

  try {
    const result = await detectOpportunities(siteId);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Detection failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
