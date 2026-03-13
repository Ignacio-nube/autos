import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

async function checkAuth() {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')?.value
  return token === (process.env.ADMIN_SECRET || 'admin123')
}

export async function GET() {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('scraper_configs')
    .select('*, sources(id, name, slug, base_url, is_active)')
    .order('source_id')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function PUT(request: NextRequest) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await request.json()
  const { source_id, ...updates } = body
  if (!source_id) return NextResponse.json({ error: 'source_id required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('scraper_configs')
    .upsert({ source_id, ...updates, updated_at: new Date().toISOString() }, { onConflict: 'source_id' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()

  // Create source + config in one shot
  const supabase = await createClient()

  // Insert source
  const { data: source, error: sourceErr } = await supabase
    .from('sources')
    .insert({
      name: body.name,
      slug: body.slug,
      base_url: body.base_url,
      is_active: true,
    })
    .select('id')
    .single()

  if (sourceErr) return NextResponse.json({ error: sourceErr.message }, { status: 500 })

  // Insert config
  const { data: config, error: cfgErr } = await supabase
    .from('scraper_configs')
    .insert({
      source_id: source.id,
      listing_url: body.listing_url,
      url_pattern: body.url_pattern || '{base_url}?page={page}',
      pagination_type: body.pagination_type || 'page',
      pages_to_scrape: body.pages_to_scrape || 3,
      listing_selector: body.listing_selector,
      title_selector: body.title_selector || 'h2, h3, h4',
      link_selector: body.link_selector || 'a',
      price_selector: body.price_selector || '.price, .precio',
      image_selector: body.image_selector || 'img',
      currency_default: body.currency_default || 'ARS',
      request_delay_ms: body.request_delay_ms || 2000,
      notes: body.notes || '',
    })
    .select()
    .single()

  if (cfgErr) return NextResponse.json({ error: cfgErr.message }, { status: 500 })
  return NextResponse.json({ source, config })
}
