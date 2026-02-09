import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('sites')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const body = await request.json();

  const { data, error } = await supabase
    .from('sites')
    .insert({
      name: body.name,
      domain: body.domain,
      cms_platform: body.cms_platform,
      cms_api_key: body.cms_api_key || null,
      cms_site_id: body.cms_site_id || null,
      gsc_property_url: body.gsc_property_url || null,
      ga4_property_id: body.ga4_property_id || null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
