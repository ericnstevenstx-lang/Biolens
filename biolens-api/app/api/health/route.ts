import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function GET() {
  const checks: Record<string, string> = {}
  try {
    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.from('products').select('id').limit(1)
    checks.supabase = error ? `error: ${error.message}` : 'ok'
  } catch (e) {
    checks.supabase = `error: ${e}`
  }
  const healthy = Object.values(checks).every(v => v === 'ok')
  return NextResponse.json(
    { status: healthy ? 'healthy' : 'degraded', checks },
    { status: healthy ? 200 : 503 }
  )
}
