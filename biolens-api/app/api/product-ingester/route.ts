import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

// A run is up to 15 queries x 2 pages x 50 products; give it room.
export const maxDuration = 300

type Source = 'off' | 'obf' | 'opf'

// registry_sources rows; source_products_raw.registry_source_id must point at the right one.
const REGISTRY_SOURCE_IDS: Record<Source, string> = {
  off: '8cc45a83-9e2c-447d-a2d0-c9bb1b8e4d77', // Open Food Facts
  obf: '4abaeaca-8717-43be-a7d5-008e59bc766d', // Open Beauty Facts
  opf: '9f7a1807-546f-4d81-bfef-4920f4b56d4c', // Open Products Facts
}

const DOMAINS: Record<Source, string> = {
  off: 'world.openfoodfacts.org',
  obf: 'world.openbeautyfacts.org',
  opf: 'world.openproductsfacts.org',
}

function productUrl(source: Source, code: string): string {
  return `https://${DOMAINS[source]}/product/${code}`
}

function sourceDomain(source: Source): string {
  return DOMAINS[source]
}

// Queries matched to the database that actually carries those products.
// (Previously each weekday's queries ran against whichever source that day picked,
// e.g. "baby formula" against Open Beauty Facts, which returned almost nothing.)
const SOURCE_QUERIES: Record<Source, string[]> = {
  off: [
    'snack bar', 'protein bar', 'energy drink', 'sports drink', 'juice', 'cereal', 'granola', 'chips',
    'crackers', 'cookies', 'candy', 'chocolate', 'baby food', 'baby formula', 'baby snack',
    'frozen meal', 'instant noodles', 'soda', 'sparkling water', 'bottled water', 'yogurt', 'coffee',
    'tea', 'peanut butter', 'pasta sauce', 'salad dressing', 'chewing gum', 'popcorn', 'canned soup', 'plant based',
  ],
  obf: [
    'shampoo', 'conditioner', 'body wash', 'face wash', 'moisturizer', 'sunscreen', 'deodorant', 'toothpaste',
    'lip balm', 'hand soap', 'body lotion', 'hand sanitizer', 'makeup', 'mascara', 'foundation',
    'nail polish', 'perfume', 'shower gel', 'soap bar', 'shaving cream', 'hair spray', 'hair dye',
    'dry shampoo', 'serum', 'toner', 'eye cream', 'micellar water', 'face mask', 'baby shampoo', 'baby wipes',
  ],
  opf: [
    'laundry detergent', 'dish soap', 'all purpose cleaner', 'fabric softener', 'bleach', 'disinfectant',
    'glass cleaner', 'stain remover', 'dishwasher tablets', 'laundry pods', 'dryer sheets', 'sponge',
    'paper towels', 'trash bags', 'freezer bag', 'plastic wrap', 'aluminum foil', 'food container',
    'water bottle', 'candle', 'air freshener', 'insect repellent', 'diaper', 'toothbrush', 'razor',
    'cotton pads', 'tissues', 'toilet paper', 'batteries', 'pet food',
  ],
}

const QUERIES_PER_RUN = 15

function authorized(req: Request): boolean {
  // Trimmed so a stray space or newline pasted into the Vercel env var doesn't break auth.
  const secret = (process.env.CRON_SECRET ?? '').trim()
  // No secret configured: stay open (previous behavior). Set CRON_SECRET to lock it down.
  if (!secret) return true
  return (req.headers.get('authorization') ?? '').trim() === `Bearer ${secret}`
}

// Logs which auth check passed or failed. Never logs the secret itself.
function logAuth(req: Request, method: string) {
  console.log(
    `[ingester] ${method} secret_set=${!!(process.env.CRON_SECRET ?? '').trim()} header_present=${!!req.headers.get('authorization')} authorized=${authorized(req)} user_agent=${req.headers.get('user-agent') ?? ''}`
  )
}

interface OFFProduct {
  code: string
  product_name?: string
  brands?: string
  categories?: string
  ingredients_text?: string
  ingredients_text_en?: string
  origins?: string
  manufacturing_places?: string
  countries?: string
  stores?: string
  price?: string | number
  labels?: string
  packaging?: string
  quantity?: string
  image_url?: string
}

function splitCSV(value: string | undefined): string[] | null {
  if (!value) return null
  const arr = value.split(',').map((s) => s.trim()).filter(Boolean)
  return arr.length ? arr : null
}

async function searchOFF(query: string, page = 1, pageSize = 50, country?: string, source: Source = 'off'): Promise<OFFProduct[]> {
  const url = new URL(`https://${DOMAINS[source]}/cgi/search.pl`)
  url.searchParams.set('search_terms', query)
  url.searchParams.set('search_simple', '1')
  url.searchParams.set('action', 'process')
  url.searchParams.set('json', 'true')
  url.searchParams.set('page', String(page))
  url.searchParams.set('page_size', String(pageSize))
  if (country) url.searchParams.set('countries_tags', country)

  const resp = await fetch(url.toString(), {
    headers: {
      'User-Agent': 'BioLens-Ingester/1.0 (contact: eric@esandassociates.com)',
    },
    signal: AbortSignal.timeout(15000),
  })

  if (!resp.ok) return []
  const data = await resp.json()
  return (data.products || []) as OFFProduct[]
}

export async function POST(req: Request) {
  logAuth(req, 'POST')
  if (!authorized(req)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = await createSupabaseServerClient()
  let runRowId: string | null = null

  try {
    const body = await req.json().catch(() => ({}))
    const apiSource: Source = (['off', 'obf', 'opf'] as const).includes(body.source) ? body.source : 'off'
    const queries: string[] = body.queries || SOURCE_QUERIES[apiSource]
    const pagesPerQuery: number = body.pages_per_query || 2
    const country: string | undefined = body.country || undefined
    const startPage: number = body.start_page || 1
    const limitedQueries = queries.slice(0, QUERIES_PER_RUN)
    const registrySourceId = REGISTRY_SOURCE_IDS[apiSource]
    const startTime = Date.now()

    // source_products_raw.ingestion_run_id has a foreign key to registry_ingestion_runs.
    // The old code inserted a random UUID that was never registered there, so every
    // insert failed and the error was swallowed.
    const { data: runRow, error: runErr } = await supabase
      .from('registry_ingestion_runs')
      .insert({
        registry_source_id: registrySourceId,
        status: 'running',
        mode: 'incremental',
        started_at: new Date().toISOString(),
      })
      .select('id')
      .single()
    if (runErr || !runRow) {
      return NextResponse.json(
        { success: false, error: `Could not open ingestion run: ${runErr?.message ?? 'unknown'}` },
        { status: 500 }
      )
    }
    runRowId = runRow.id as string

    let totalInserted = 0
    let totalSkipped = 0
    let totalPromoted = 0
    let totalFetched = 0
    let totalFailed = 0
    const errors: string[] = []
    const queryResults: Array<{ query: string; fetched: number; inserted: number; promoted: number }> = []

    for (const [qi, query] of limitedQueries.entries()) {
      let qFetched = 0
      let qInserted = 0
      let qPromoted = 0

      for (let page = startPage; page < startPage + pagesPerQuery; page++) {
        if (page > startPage || qi > 0) await new Promise((r) => setTimeout(r, 150))

        const products = (await searchOFF(query, page, 50, country, apiSource)).filter((p) => p.code)
        if (!products.length) break
        qFetched += products.length

        // One dedupe query per page instead of one per product.
        const codes = products.map((p) => p.code)
        const { data: existingRows } = await supabase
          .from('source_products_raw')
          .select('external_product_id')
          .eq('source', apiSource)
          .in('external_product_id', codes)
        const existing = new Set(
          (existingRows ?? []).map((r: { external_product_id: string }) => r.external_product_id)
        )

        for (const p of products) {
          if (existing.has(p.code)) {
            totalSkipped++
            continue
          }
          existing.add(p.code)

          const ingredientText = p.ingredients_text_en || p.ingredients_text || null
          const gtin = p.code.length >= 8 ? p.code : null
          const upc = p.code.length === 12 ? p.code : null

          const { error: insertErr } = await supabase.from('source_products_raw').insert({
            registry_source_id: registrySourceId,
            ingestion_run_id: runRowId,
            source: apiSource,
            external_product_id: p.code,
            barcode: p.code,
            gtin,
            upc,
            product_name: p.product_name || null,
            brand: p.brands || null,
            category: p.categories?.split(',')[0]?.trim() || null,
            quantity: p.quantity || null,
            ingredient_list_text: ingredientText,
            inci_text: ingredientText,
            country_of_origin: splitCSV(p.origins),
            countries_sold: splitCSV(p.countries),
            manufacturing_places: splitCSV(p.manufacturing_places),
            stores: splitCSV(p.stores),
            labels_claims: splitCSV(p.labels),
            packaging_text: p.packaging || null,
            source_url: productUrl(apiSource, p.code),
            raw_payload: p,
          })

          if (insertErr) {
            totalFailed++
            if (errors.length < 5) errors.push(`${p.code}: ${insertErr.message}`)
            continue
          }
          qInserted++

          // Auto-promote if name + gtin
          if (p.product_name && gtin) {
            const { data: existingProd } = await supabase.from('products').select('id').eq('gtin', gtin).limit(1)

            if (!existingProd || existingProd.length === 0) {
              const price = p.price ? parseFloat(String(p.price)) : null
              const { data: newProd, error: promoteErr } = await supabase
                .from('products')
                .insert({
                  gtin,
                  upc,
                  product_title: p.product_name,
                  normalized_title: p.product_name.toLowerCase(),
                  manufacturer_name: p.brands || null,
                  country_of_origin: splitCSV(p.origins)?.[0] || null,
                  canonical_key: `barcode:${gtin.toLowerCase()}`,
                  source_type: apiSource,
                  source_id: productUrl(apiSource, p.code),
                  image_url: p.image_url || null,
                  display_price: price && !isNaN(price) ? price : null,
                })
                .select('id')
                .single()

              if (promoteErr) {
                if (errors.length < 5) errors.push(`promote ${p.code}: ${promoteErr.message}`)
              } else if (newProd) {
                qPromoted++
                await supabase
                  .from('source_products_raw')
                  .update({ promoted_product_id: newProd.id })
                  .eq('external_product_id', p.code)
                  .eq('source', apiSource)

                await supabase.from('product_sources').insert({
                  product_id: newProd.id,
                  source_type: apiSource,
                  source_url: productUrl(apiSource, p.code),
                  source_domain: sourceDomain(apiSource),
                  source_external_id: p.code,
                })
              }
            }
          }
        }
      }

      totalFetched += qFetched
      totalInserted += qInserted
      totalPromoted += qPromoted
      queryResults.push({ query, fetched: qFetched, inserted: qInserted, promoted: qPromoted })
    }

    await supabase
      .from('registry_ingestion_runs')
      .update({
        status: totalFailed > 0 && totalInserted === 0 ? 'failed' : 'completed',
        completed_at: new Date().toISOString(),
        rows_ingested: totalInserted,
        error_text: errors.length ? errors.join(' | ') : null,
      })
      .eq('id', runRowId)

    console.log(
      `[ingester] run ${runRowId} source=${apiSource} fetched=${totalFetched} inserted=${totalInserted} promoted=${totalPromoted} failed=${totalFailed}`
    )
    return NextResponse.json({
      success: true,
      run_id: runRowId,
      source: apiSource,
      start_page: startPage,
      queries_run: limitedQueries.length,
      total_fetched: totalFetched,
      total_inserted: totalInserted,
      total_skipped: totalSkipped,
      total_failed: totalFailed,
      total_promoted: totalPromoted,
      errors,
      elapsed_ms: Date.now() - startTime,
      query_results: queryResults,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal error'
    if (runRowId) {
      await supabase
        .from('registry_ingestion_runs')
        .update({ status: 'failed', completed_at: new Date().toISOString(), error_text: message })
        .eq('id', runRowId)
    }
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
}

// Daily schedule: rotate the source each day, walk through that source's query
// list in chunks, and move to deeper result pages each full cycle so repeat
// queries find new products instead of re-fetching the same first pages.
function todaysPlan(now = new Date()) {
  const dayIndex = Math.floor(now.getTime() / 86_400_000)
  const sources: Source[] = ['off', 'obf', 'opf']
  const source = sources[dayIndex % 3]
  const list = SOURCE_QUERIES[source]
  const chunks = Math.ceil(list.length / QUERIES_PER_RUN)
  const visit = Math.floor(dayIndex / 3) // how many times this source has come up
  const chunk = visit % chunks
  const cycle = Math.floor(visit / chunks)
  const pagesPerQuery = 2
  const startPage = 1 + (cycle % 10) * pagesPerQuery // pages 1-2, 3-4, ... 19-20, then wrap
  return {
    source,
    queries: list.slice(chunk * QUERIES_PER_RUN, (chunk + 1) * QUERIES_PER_RUN),
    pages_per_query: pagesPerQuery,
    start_page: startPage,
  }
}

export async function GET(req: Request) {
  logAuth(req, 'GET')
  // A plain GET only reports status. It used to start a full run for anyone who
  // opened the URL. Runs now need the Authorization header the cron sends.
  if (!req.headers.get('authorization') || !authorized(req)) {
    const supabase = await createSupabaseServerClient()
    const { data } = await supabase
      .from('registry_ingestion_runs')
      .select('id, registry_source_id, status, rows_ingested, error_text, started_at, completed_at')
      .in('registry_source_id', Object.values(REGISTRY_SOURCE_IDS))
      .order('created_at', { ascending: false })
      .limit(5)
    return NextResponse.json({ success: true, mode: 'status', next_plan: todaysPlan(), recent_runs: data ?? [] })
  }

  const runReq = new Request(req.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', authorization: req.headers.get('authorization') ?? '' },
    body: JSON.stringify(todaysPlan()),
  })
  return POST(runReq)
}
