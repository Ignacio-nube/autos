import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'

async function checkAuth() {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')?.value
  return token === (process.env.ADMIN_SECRET || 'admin123')
}

export async function POST(request: NextRequest) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { carId, isFeatured } = await request.json()
  if (!carId) return NextResponse.json({ error: 'carId requerido' }, { status: 400 })

  const supabase = await createClient()
  const { error } = await supabase
    .from('cars')
    .update({ is_featured: isFeatured })
    .eq('id', carId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, is_featured: isFeatured })
}
