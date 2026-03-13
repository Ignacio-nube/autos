import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { nombre, telefono, email, marca, modelo, anio, precio, descripcion, image_urls } = body

  if (!nombre || !telefono || !email || !marca || !modelo) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('car_submissions')
    .insert({
      nombre,
      telefono,
      email,
      marca,
      modelo,
      anio: anio ? parseInt(anio) : null,
      precio: precio ? parseFloat(precio) : null,
      descripcion: descripcion || null,
      image_urls: image_urls || [],
      status: 'pending',
    })
    .select('id')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, id: data.id })
}
