import { createSupabaseServerClient } from '@/lib/supabase/server'

/**
 * Estimated dollars moved out of oil-based goods for a linked Sane Goods
 * store product (fix 30, method formula_d_v1). The figure is worked out in
 * the database view v_store_oil_shift_estimate; this only reads it and
 * spells out how it was worked out. No figure in the view means no figure
 * here: never zero.
 */
export interface OilShiftEstimate {
  isEstimate: true
  label: string
  usdMin: number
  usdMax: number
  currency: string
  priceMin: number
  priceMax: number
  priceObservedAt: string | null
  priceSource: string | null
  ownOilPct: number
  comparatorBasis: string
  method: string
  howWorkedOut: string
  basis: string
}

const BASIS = 'Spending shifted between products, not oil company revenue.'

function money(n: number): string {
  return `$${n.toFixed(2)}`
}

function pct(share: number): string {
  const p = Math.round(share * 1000) / 10
  return `${p}%`
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function describeOilShift(row: Record<string, any> | null | undefined): OilShiftEstimate | null {
  if (!row || row.blank_reason) return null
  const usdMin = num(row.est_moved_usd_at_min_price)
  const usdMax = num(row.est_moved_usd_at_max_price) ?? usdMin
  const priceMin = num(row.min_price)
  const priceMax = num(row.max_price) ?? priceMin
  const ownOil = num(row.own_oil_share)
  const compOil = num(row.comparator_oil_share) ?? 1
  if (usdMin === null || usdMax === null || priceMin === null || priceMax === null || ownOil === null) return null
  if (usdMax <= 0) return null

  const amount = usdMin === usdMax ? money(usdMin) : `${money(usdMin)} to ${money(usdMax)}`
  const price = priceMin === priceMax ? money(priceMin) : `${money(priceMin)} to ${money(priceMax)}`
  const comparator = String(
    row.comparator_basis ?? `${pct(compOil)} oil-based version of the same item at the same price`
  )
  const comparatorText = /^an? /i.test(comparator) ? comparator : `a ${comparator}`

  return {
    isEstimate: true,
    label: `est. ${amount} moved out of oil-based goods`,
    usdMin,
    usdMax,
    currency: String(row.currency ?? 'USD'),
    priceMin,
    priceMax,
    priceObservedAt: row.price_observed_at ?? null,
    priceSource: row.price_source ?? null,
    ownOilPct: Math.round(ownOil * 1000) / 10,
    comparatorBasis: comparator,
    method: String(row.method_version ?? 'formula_d_v1'),
    howWorkedOut:
      `Price ${price}, compared with ${comparatorText}. This one is ${pct(ownOil)} oil-based, ` +
      `so ${pct(Math.max(0, compOil - ownOil))} of the price moves away from oil-based goods: ${amount}.`,
    basis: BASIS,
  }
}

export async function fetchOilShift(productId: string): Promise<OilShiftEstimate | null> {
  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from('v_store_oil_shift_estimate')
      .select('*')
      .eq('biolens_product_id', productId)
      .limit(2)
    // More than one store row for one product: don't pick one silently.
    if (error || !data || data.length !== 1) return null
    return describeOilShift(data[0] as Record<string, any>)
  } catch {
    return null
  }
}
