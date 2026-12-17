import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { fetchMaterialSummaries } from '@/lib/intelligence/enrich'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ barcode: string }> }
) {
  const { barcode } = await params
  if (!barcode || barcode.length < 6) {
    return NextResponse.json({ error: 'Invalid barcode' }, { status: 400, headers: CORS })
  }
  try {
    const supabase = await createSupabaseServerClient()

    const { data: cached } = await supabase
      .from('neo4j_scan_cache')
      .select('payload')
      .eq('barcode', barcode)
      .eq('cache_key', 'scan_v1')
      .gt('expires_at', new Date().toISOString())
      .single()

    if (cached?.payload) {
      return NextResponse.json({ ...cached.payload, cached: true }, { headers: CORS })
    }

    const { data: barcodeRow } = await supabase
      .from('product_barcodes')
      .select('product_id')
      .eq('barcode', barcode)
      .single()

    if (!barcodeRow) {
      return NextResponse.json({ error: 'Product not found', barcode }, { status: 404, headers: CORS })
    }

    const { data: intelligence, error: rpcError } = await supabase
      .rpc('get_biolens_product_intelligence', { p_product_id: barcodeRow.product_id })

    if (rpcError) {
      return NextResponse.json({ error: rpcError.message }, { status: 500, headers: CORS })
    }

    let graphData: Awaited<ReturnType<typeof fetchMaterialSummaries>> | null = null
    const materialNames: string[] = intelligence?.materials?.map((m: { name: string }) => m.name) ?? []
    if (materialNames.length > 0) {
      graphData = await fetchMaterialSummaries(materialNames)
    }

    const payload = { barcode, product: intelligence, graph: graphData, cached: false, timestamp: new Date().toISOString() }

    const expiresAt = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString()
    void Promise.resolve(supabase.from('neo4j_scan_cache').upsert({ barcode, cache_key: 'scan_v1', payload, expires_at: expiresAt }))

    return NextResponse.json(payload, { headers: CORS })
  } catch (err) {
    console.error('Scan error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500, headers: CORS })
  }
}
