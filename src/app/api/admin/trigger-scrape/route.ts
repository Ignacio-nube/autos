import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')?.value
  const validToken = process.env.ADMIN_SECRET || 'admin123'
  if (token !== validToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { source } = await request.json()
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/scrape-${source}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
