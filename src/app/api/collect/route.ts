import { NextRequest, NextResponse } from 'next/server';
import { runFullCollection } from '@/lib/services/data-collector';

/**
 * Data collection endpoint.
 * Can be triggered manually or via cron job.
 * Requires either auth or CRON_SECRET header.
 */
export async function POST(request: NextRequest) {
  // Verify authorization
  const cronSecret = request.headers.get('x-cron-secret');
  if (cronSecret !== process.env.CRON_SECRET) {
    // Check if user is authenticated via Supabase
    const { createServerSupabaseClient } = await import('@/lib/supabase/server');
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const body = await request.json();
  const siteId = body.site_id;

  if (!siteId) {
    return NextResponse.json({ error: 'site_id required' }, { status: 400 });
  }

  try {
    const result = await runFullCollection(siteId);
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Collection failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
