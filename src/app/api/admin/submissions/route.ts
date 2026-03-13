import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

async function checkAuth() {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')?.value
  return token === (process.env.ADMIN_SECRET || 'admin123')
}

// GET /api/admin/submissions?status=pending|approved|rejected|all
export async function GET(request: NextRequest) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') || 'all'

  const supabase = await createClient()
  let query = supabase
    .from('car_submissions')
    .select('*')
    .order('created_at', { ascending: false })

  if (status !== 'all') {
    query = query.eq('status', status)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// PATCH /api/admin/submissions
// body: { id, action: 'approve' | 'reject' | 'toggle_featured', admin_notes? }
export async function PATCH(request: NextRequest) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { id, action, admin_notes } = body

  if (!id || !action) return NextResponse.json({ error: 'id y action requeridos' }, { status: 400 })

  const supabase = await createClient()

  if (action === 'approve') {
    // 1. Get submission
    const { data: sub, error: subErr } = await supabase
      .from('car_submissions')
      .select('*')
      .eq('id', id)
      .single()

    if (subErr || !sub) return NextResponse.json({ error: 'Submission no encontrada' }, { status: 404 })

    // 2. Get "particulares" source id
    const { data: source } = await supabase
      .from('sources')
      .select('id')
      .eq('slug', 'particulares')
      .single()

    if (!source) return NextResponse.json({ error: 'Fuente particulares no encontrada' }, { status: 500 })

    // 3. Insert into cars
    const fingerprint = `particulares-${sub.marca}-${sub.modelo}-${sub.anio}-${sub.precio}-${Date.now()}`
    const { data: car, error: carErr } = await supabase
      .from('cars')
      .insert({
        source_id: source.id,
        external_id: `sub-${sub.id}`,
        source_url: 'https://autostucuman.com/publicar',
        brand: sub.marca,
        model: sub.modelo,
        year: sub.anio,
        price: sub.precio,
        currency: 'ARS',
        title: `${sub.marca} ${sub.modelo}${sub.anio ? ` ${sub.anio}` : ''}`,
        description: sub.descripcion,
        image_url: sub.image_urls?.[0] || null,
        image_urls: sub.image_urls || [],
        location: 'Tucumán',
        seller_name: sub.nombre,
        seller_type: 'owner',
        is_active: true,
        is_sponsored: true,
        is_featured: sub.is_featured,
        featured_label: 'Particular',
        fingerprint,
        first_seen_at: new Date().toISOString(),
        last_seen_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (carErr) return NextResponse.json({ error: carErr.message }, { status: 500 })

    // 4. Update submission status
    await supabase
      .from('car_submissions')
      .update({
        status: 'approved',
        approved_car_id: car.id,
        admin_notes: admin_notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    return NextResponse.json({ success: true, car_id: car.id })
  }

  if (action === 'reject') {
    const { error } = await supabase
      .from('car_submissions')
      .update({
        status: 'rejected',
        admin_notes: admin_notes || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  }

  if (action === 'toggle_featured') {
    // Get current state
    const { data: sub } = await supabase
      .from('car_submissions')
      .select('is_featured, approved_car_id')
      .eq('id', id)
      .single()

    const newFeatured = !sub?.is_featured

    // Update submission
    await supabase
      .from('car_submissions')
      .update({ is_featured: newFeatured, updated_at: new Date().toISOString() })
      .eq('id', id)

    // Also update the approved car if exists
    if (sub?.approved_car_id) {
      await supabase
        .from('cars')
        .update({ is_featured: newFeatured })
        .eq('id', sub.approved_car_id)
    }

    return NextResponse.json({ success: true, is_featured: newFeatured })
  }

  return NextResponse.json({ error: 'Acción no reconocida' }, { status: 400 })
}
