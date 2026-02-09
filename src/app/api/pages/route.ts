import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const siteId = request.nextUrl.searchParams.get('site_id');

  if (!siteId) {
    return NextResponse.json({ error: 'site_id required' }, { status: 400 });
  }

  // Get pages with their latest metrics
  const { data: pages, error } = await supabase
    .from('pages')
    .select('*')
    .eq('site_id', siteId)
    .order('title', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Enrich with latest metrics and trend data
  const enrichedPages = await Promise.all(
    (pages || []).map(async (page) => {
      // Get the two most recent metric entries for trend calculation
      const { data: metrics } = await supabase
        .from('performance_metrics')
        .select('*')
        .eq('page_id', page.id)
        .eq('source', 'gsc')
        .order('date', { ascending: false })
        .limit(2);

      const latest = metrics?.[0] || null;
      const previous = metrics?.[1] || null;

      let trend = null;
      if (latest && previous) {
        trend = {
          impressions_change: previous.impressions > 0
            ? ((latest.impressions - previous.impressions) / previous.impressions) * 100
            : 0,
          clicks_change: previous.clicks > 0
            ? ((latest.clicks - previous.clicks) / previous.clicks) * 100
            : 0,
          ctr_change: previous.ctr > 0
            ? ((latest.ctr - previous.ctr) / previous.ctr) * 100
            : 0,
          position_change: latest.average_position - previous.average_position,
        };
      }

      return {
        ...page,
        latest_metrics: latest,
        trend,
      };
    })
  );

  return NextResponse.json(enrichedPages);
}
