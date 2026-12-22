 import { createSupabaseServerClient } from '@/lib/supabase/server'

export interface GraphMaterial {
  material: string
  risk: string | null
  toxicity: number | null
  lifecycle: number | null
  bio_pure: boolean | null
  alternatives: string[]
  /** materials.is_petro_based as recorded; null when not read or not set. */
  petro_flag?: boolean | null
  /** materials.is_biobased as recorded; null when not read or not set. */
  bio_flag?: boolean | null
}

export interface NormalizedMaterial {
  name: string
  classification: 'bio' | 'bridge' | 'synthetic' | 'unknown'
  percentage?: number
  healthScore?: number
  confidence?: string
  notes?: string
  role?: string
  /**
   * What the material record says about its source, independent of any score:
   * true = marked oil-based, false = marked plant or animal based, null = not recorded.
   */
  oilBased?: boolean | null
  /** True when the material has no score of its own, so its class comes only from the record above. */
  unscored?: boolean
}

export interface NormalizedHealth {
  hazardSignal?: string
  endocrineDisruption?: boolean | null
  carcinogenicity?: boolean | null
  leachateRisk?: boolean | null
  exposurePathways?: Array<{ type: string; risk: 'low' | 'moderate' | 'high'; notes?: string }>
  chemicalFlags?: string[]
  confidence?: string
  evidenceAvailable?: boolean
  notes?: string
}

export interface NormalizedLifecycle {
  score: number
  recyclable?: boolean | null
  compostable?: boolean | null
  landfillPersistenceYears?: number
  microplasticRisk?: string
  endOfLifePathway?: string
  confidence?: string
}

export interface NormalizedAlternative {
  id: string
  name: string
  material?: string
  petroloadImprovement: number
  microplasticReduction?: number
  lifecycleImprovement?: number
  confidence?: string
}

export interface NormalizedCorporate {
  brand?: string
  brandOwner?: string
  manufacturer?: string
  distributor?: string
  parentCompany?: string
  confidence?: string
}

export interface NormalizedEvidence {
  sources?: Array<{ title: string; type: string; year?: number; url?: string }>
  methodology?: string
  lastUpdated?: string
}

export interface NormalizedCapitalFlow {
  /** Estimated tariff drain per dollar spent (0-1) */
  tariffDrainPct: number
  /** Pct of price retained in domestic economy */
  domesticRetentionPct: number
  /** Pct of price leaked to foreign supply chains */
  foreignLeakagePct: number
  /** Whether origin country triggers Section 301 tariff */
  section301Applies: boolean
  /** FEOC (Foreign Entity of Concern) disqualified */
  feocDisqualified: boolean
  /** UFLPA forced labor risk flag */
  uflpaRisk: boolean
  /** BABA (Buy America Build America) eligible */
  babaEligible: boolean
  /** Tariff rate as percentage */
  tariffRatePct: number
  /** Origin country ISO code */
  originCountry: string | null
  /** Comparison: domestic alternative tariff rate */
  domesticAlternativeTariffPct: number | null
  /** Dollar amounts at a given price point */
  atPrice?: {
    price: number
    tariffDrain: number
    domesticRetention: number
    foreignLeakage: number
  }
  confidence: string
}

export interface NormalizedPoliticalActivity {
  companyName: string
  totalContributions: number
  republicanPct: number
  democratPct: number
  otherPct: number
  cycle: number
  pacName: string
  topRecipients: Array<{ name: string; party: string; amount: number }>
  confidence: string
}

export interface EnrichedIntelligence {
  petroloadIndex: number | null
  petroloadLabel: string
  materials: NormalizedMaterial[]
  healthEffects: NormalizedHealth | null
  lifecycle: NormalizedLifecycle | null
  alternatives: NormalizedAlternative[]
  corporate: NormalizedCorporate | null
  evidence: NormalizedEvidence | null
  capitalFlow: NormalizedCapitalFlow | null
  politicalActivity: NormalizedPoliticalActivity | null
  materialInsight: { headline: string; body: string } | null
  confidence: string
  /** Per-part composition. Empty when the product is not split by part. */
  parts?: NormalizedPart[]
  /** 'full' = every part disclosed, 'partial' = at least one part missing, 'unsplit' = no part data. */
  disclosure?: 'full' | 'partial' | 'unsplit'
}

export interface NormalizedPart {
  component: string
  label: string | null
  disclosure: 'disclosed' | 'partial' | 'missing'
  evidenceType: string
  shareNote: string | null
  materials: Array<{ name: string; percentage: number | null }>
}

/**
 * Parts of a product (shell, fill, pile, backing...) from product_components,
 * with the materials linked to each part via product_materials.component.
 * Returns unsplit when the table is missing or the product has no part rows,
 * so this is safe to deploy before the migration.
 */
export async function fetchProductParts(
  productId: string
): Promise<{ parts: NormalizedPart[]; disclosure: 'full' | 'partial' | 'unsplit' }> {
  const none = { parts: [], disclosure: 'unsplit' as const }
  try {
    const supabase = await createSupabaseServerClient()
    const { data: comps, error } = await supabase
      .from('product_components')
      .select('component, label, disclosure, evidence_type, share_note')
      .eq('product_id', productId)
    if (error || !comps?.length) return none

    const { data: links } = await supabase
      .from('product_materials')
      .select('component, percentage, declared_percentage, materials(material_name)')
      .eq('product_id', productId)
      .not('component', 'is', null)

    const parts: NormalizedPart[] = comps.map((c: any) => ({
      component: c.component,
      label: c.label ?? null,
      disclosure: c.disclosure,
      evidenceType: c.evidence_type,
      shareNote: c.share_note ?? null,
      materials: (links ?? [])
        .filter((l: any) => l.component === c.component)
        .map((l: any) => ({
          name: l.materials?.material_name ?? 'Unknown material',
          percentage: l.declared_percentage ?? l.percentage ?? null,
        })),
    }))
    // Outside first, then inside: the order a shopper sees and touches the parts.
    const ORDER = ['shell', 'face', 'cover', 'upholstery', 'body', 'main', 'main_body', 'outer_layer',
      'top', 'back', 'backing', 'lining', 'inner_layer', 'cushion', 'foam', 'fill', 'frame', 'legs', 'trim']
    const rank = (c: string) => { const i = ORDER.indexOf(c); return i === -1 ? ORDER.length : i }
    parts.sort((a, b) => rank(a.component) - rank(b.component) || a.component.localeCompare(b.component))
    const disclosure = parts.every((p) => p.disclosure === 'disclosed') ? 'full' : 'partial'
    return { parts, disclosure }
  } catch {
    return none
  }
}

type SupabaseMaterialRow = {
  id: string
  material_name: string
  normalized_name: string | null
  petroload_score: number | null
  bio_based_flag: boolean | null
  petro_based_flag: boolean | null
  synthetic_flag: boolean | null
  default_confidence_score: number | null
}

type SupabaseAliasRow = {
  id: string
  material_id: string
  alias: string
  materials: SupabaseMaterialRow | SupabaseMaterialRow[] | null
}

type RankedMaterialMatch = {
  material: GraphMaterial
  rank: number
  source:
    | 'normalized_exact'
    | 'name_exact'
    | 'alias_exact'
    | 'name_prefix'
    | 'alias_prefix'
    | 'name_contains'
    | 'alias_contains'
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)))
}

function safePetroScore(value: unknown): number | null {
  if (value == null) return null
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return null
  return numeric <= 1 ? clampScore(numeric * 100) : clampScore(numeric)
}

function riskToScore(risk: string | null | undefined): number | null {
  if (risk == null) return null

  const raw = String(risk).trim()
  if (!raw) return null

  const num = parseFloat(raw)
  if (!Number.isNaN(num)) {
    return num <= 1 ? clampScore(num * 100) : clampScore(num)
  }

  const r = raw.toLowerCase()
  if (r.includes('very_high') || r.includes('critical')) return 90
  if (r.includes('high')) return 75
  if (r.includes('medium') || r.includes('moderate')) return 50
  if (r.includes('low')) return 25
  if (r.includes('bio') || r.includes('natural')) return 15

  return null
}

function scoreToClassification(
  score: number | null,
  bioPure?: boolean | null
): NormalizedMaterial['classification'] {
  if (bioPure) return 'bio'
  if (score === null) return 'unknown'
  if (score <= 20) return 'bio'
  if (score <= 50) return 'bridge'
  return 'synthetic'
}

/** Source as recorded on the material: oil-based wins over plant-based if both are set. */
function recordedOilSource(g: GraphMaterial | undefined | null): boolean | null {
  if (g?.petro_flag === true) return true
  if (g?.bio_flag === true) return false
  return null
}

/**
 * Class from the material's own score. With no score, a material the record
 * marks oil-based is classed 'synthetic' (the record, not an invented score);
 * anything else unscored stays 'unknown'.
 */
function classifyMaterial(
  score: number | null,
  bioPure: boolean | null | undefined,
  oilBased: boolean | null
): NormalizedMaterial['classification'] {
  if (score === null && !bioPure && oilBased === true) return 'synthetic'
  return scoreToClassification(score, bioPure)
}

function toLabelScale(value: number | null | undefined): number | null {
  if (value == null) return null
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return null
  return numeric <= 1 ? clampScore(numeric * 100) : clampScore(numeric)
}

export function petroLabel(score: number | null): string {
  if (score === null) return 'unknown'
  if (score <= 20) return 'bio-based'
  if (score <= 50) return 'bridge'
  if (score <= 80) return 'synthetic'
  return 'petrochemical'
}

function riskToHazard(risk: string | null | undefined): string {
  if (risk == null) return 'unknown'
  const v = String(risk).toLowerCase()
  if (v.includes('high') || v.includes('critical')) return 'high'
  if (v.includes('medium') || v.includes('moderate')) return 'moderate'
  if (v.includes('low') || v.includes('bio')) return 'low'
  return 'unknown'
}

function averageScores(values: Array<number | null | undefined>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  if (!valid.length) return null
  return clampScore(valid.reduce((sum, value) => sum + value, 0) / valid.length)
}

function toxicityToHealthScore(value: number | null | undefined): number | undefined {
  if (value == null || !Number.isFinite(value)) return undefined
  const normalized = value <= 1 ? value : value / 100
  return clampScore((1 - normalized) * 100)
}

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeCompare(value: string | null | undefined): string {
  return (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildMaterialCandidates(input: string): string[] {
  const normalized = normalizeSearchText(input)
  if (!normalized) return []

  const stopwords = new Set([
    'the',
    'and',
    'for',
    'with',
    'made',
    'from',
    'blend',
    'shirt',
    'jacket',
    'hoodie',
    'pant',
    'pants',
    'sock',
    'socks',
    'bag',
    'tote',
    'apparel',
    'clothing',
    'product',
    'item',
    'fabric',
    'fabrics',
    'textile',
    'textiles',
  ])

  const tokens = normalized
    .split(' ')
    .map((t) => t.trim())
    .filter(Boolean)

  const filteredTokens = tokens.filter((t) => !stopwords.has(t) && t.length > 2)

  const candidates = new Set<string>()

  if (normalized) candidates.add(normalized)

  for (const token of filteredTokens) {
    candidates.add(token)
  }

  for (let i = 0; i < filteredTokens.length - 1; i++) {
    const bigram = `${filteredTokens[i]} ${filteredTokens[i + 1]}`
    candidates.add(bigram)
  }

  return Array.from(candidates).slice(0, 6)
}

function rowToGraphMaterial(row: SupabaseMaterialRow): GraphMaterial {
  const petro = safePetroScore(row.petroload_score)

  return {
    material: row.material_name,
    risk: petro != null ? String(petro) : null,
    toxicity: null,
    lifecycle: null,
    bio_pure: row.bio_based_flag ?? null,
    alternatives: [],
  }
}

function scoreMaterialRow(row: SupabaseMaterialRow, candidate: string): RankedMaterialMatch | null {
  const materialName = normalizeCompare(row.material_name)
  const normalizedName = normalizeCompare(row.normalized_name)
  const c = normalizeCompare(candidate)

  if (!c) return null

  let rank = 0
  let source: RankedMaterialMatch['source'] | null = null

  if (normalizedName && normalizedName === c) {
    rank = 100
    source = 'normalized_exact'
  } else if (materialName === c) {
    rank = 95
    source = 'name_exact'
  } else if (normalizedName && normalizedName.startsWith(c)) {
    rank = 80
    source = 'name_prefix'
  } else if (materialName.startsWith(c)) {
    rank = 76
    source = 'name_prefix'
  } else if (normalizedName && normalizedName.includes(c)) {
    rank = 60
    source = 'name_contains'
  } else if (materialName.includes(c)) {
    rank = 55
    source = 'name_contains'
  } else {
    return null
  }

  if (c.length <= 4 && rank < 90) {
    rank -= 10
  }

  return {
    material: rowToGraphMaterial(row),
    rank,
    source,
  }
}

function scoreAliasRow(row: SupabaseAliasRow, candidate: string): RankedMaterialMatch | null {
  const mat = Array.isArray(row.materials) ? row.materials[0] : row.materials
  if (!mat?.material_name) return null

  const alias = normalizeCompare(row.alias)
  const c = normalizeCompare(candidate)

  if (!c || !alias) return null

  let rank = 0
  let source: RankedMaterialMatch['source'] | null = null

  if (alias === c) {
    rank = 92
    source = 'alias_exact'
  } else if (alias.startsWith(c)) {
    rank = 72
    source = 'alias_prefix'
  } else if (alias.includes(c)) {
    rank = 52
    source = 'alias_contains'
  } else {
    return null
  }

  if (c.length <= 4 && rank < 90) {
    rank -= 10
  }

  return {
    material: rowToGraphMaterial(mat),
    rank,
    source,
  }
}

async function resolveMaterialsFromSupabase(names: string[]): Promise<GraphMaterial[]> {
  if (!names.length) return []

  try {
    const supabase = await createSupabaseServerClient()
    const ranked = new Map<string, RankedMaterialMatch>()

    const lookup = async (candidate: string) => {
      const normalizedCandidate = normalizeSearchText(candidate)
      if (!normalizedCandidate) return

      const { data: materialRows } = await supabase
        .from('materials')
        .select(
          'id, material_name, normalized_name, petroload_score, bio_based_flag, petro_based_flag, synthetic_flag, default_confidence_score'
        )
        .or(
          [
            `normalized_name.ilike.${normalizedCandidate}`,
            `material_name.ilike.${normalizedCandidate}`,
            `normalized_name.ilike.${normalizedCandidate}%`,
            `material_name.ilike.${normalizedCandidate}%`,
            `normalized_name.ilike.%${normalizedCandidate}%`,
            `material_name.ilike.%${normalizedCandidate}%`,
          ].join(',')
        )
        .limit(20)

      if (Array.isArray(materialRows)) {
        for (const row of materialRows as SupabaseMaterialRow[]) {
          const scored = scoreMaterialRow(row, normalizedCandidate)
          if (!scored) continue

          const existing = ranked.get(scored.material.material)
          if (!existing || scored.rank > existing.rank) {
            ranked.set(scored.material.material, scored)
          }
        }
      }

      const { data: aliasRows } = await supabase
        .from('material_aliases')
        .select(
          `
          id,
          material_id,
          alias,
          materials (
            id,
            material_name,
            normalized_name,
            petroload_score,
            bio_based_flag,
            petro_based_flag,
            synthetic_flag,
            default_confidence_score
          )
        `
        )
        .or(
          [
            `alias.ilike.${normalizedCandidate}`,
            `alias.ilike.${normalizedCandidate}%`,
            `alias.ilike.%${normalizedCandidate}%`,
          ].join(',')
        )
        .limit(20)

      if (Array.isArray(aliasRows)) {
        for (const row of aliasRows as SupabaseAliasRow[]) {
          const scored = scoreAliasRow(row, normalizedCandidate)
          if (!scored) continue

          const existing = ranked.get(scored.material.material)
          if (!existing || scored.rank > existing.rank) {
            ranked.set(scored.material.material, scored)
          }
        }
      }
    }

    // Was one candidate at a time; 8 at once keeps the order of results irrelevant
    // (best rank wins) and cuts the wait on multi-word searches.
    for (let i = 0; i < names.length; i += 8) {
      await Promise.all(names.slice(i, i + 8).map(lookup))
    }

    const sorted = Array.from(ranked.values()).sort((a, b) => b.rank - a.rank)
    const topRank = sorted[0]?.rank ?? 0

    const filtered = sorted.filter((item) => {
      if (item.rank >= 90) return true
      if (item.rank >= 75 && item.rank >= topRank - 12) return true
      if (item.rank >= 60 && item.rank >= topRank - 5 && sorted.length <= 3) return true
      return false
    })

    return filtered.slice(0, 5).map((item) => item.material)
  } catch (err) {
    console.error('Supabase material resolution failed:', err)
    return []
  }
}

/**
 * Per-material summary (risk, toxicity, lifecycle, bio-based, top alternatives).
 * Formerly read from a Neo4j graph; now read from Supabase so there is one data store.
 */
export async function fetchMaterialSummaries(names: string[], materialIds: string[] = []): Promise<GraphMaterial[]> {
  const wanted = Array.from(new Set(names.map((n) => String(n ?? '').trim()).filter(Boolean))).slice(0, 80)
  const ids0 = Array.from(new Set(materialIds.filter(Boolean)))
  if (!wanted.length && !ids0.length) return []

  try {
    const supabase = await createSupabaseServerClient()
    let query = supabase
      .from('materials')
      .select('id, material_name, petroload_score, risk_level, toxicity_score, bio_based_flag, is_petro_based, is_biobased')
    if (ids0.length) {
      // Exact ids (product page): primary-key lookup instead of a text scan.
      query = query.in('id', ids0)
    } else {
      const orFilter = wanted
        .map((n) => n.replace(/[,()*%"\\]/g, ' ').trim())
        .filter(Boolean)
        .map((n) => `material_name.ilike.${n},normalized_name.ilike.${n}`)
        .join(',')
      if (!orFilter) return []
      query = query.or(orFilter)
    }
    const { data: mats, error } = await query.limit(200)
    if (error) throw error
    if (!mats?.length) return []

    const ids = mats.map((m: any) => m.id)
    const [{ data: lifecycle }, { data: alts }] = await Promise.all([
      supabase.from('lifecycle_scores').select('material_id, composite_score').in('material_id', ids),
      supabase
        .from('material_alternatives')
        .select('material_id, priority_rank, alternative_material:materials!material_alternatives_alternative_material_id_fkey ( material_name )')
        .in('material_id', ids)
        .order('priority_rank', { ascending: true }),
    ])

    const lifecycleById = new Map((lifecycle ?? []).map((r: any) => [r.material_id, r.composite_score]))
    const altsById = new Map<string, string[]>()
    for (const a of (alts ?? []) as any[]) {
      const name = a.alternative_material?.material_name
      if (!name) continue
      const list = altsById.get(a.material_id) ?? []
      if (list.length < 3) list.push(name)
      altsById.set(a.material_id, list)
    }

    return mats.map((m: any) => {
      const petro = safePetroScore(m.petroload_score)
      const lc = lifecycleById.get(m.id)
      return {
        material: m.material_name,
        risk: petro != null ? String(petro) : m.risk_level ?? null,
        toxicity: m.toxicity_score != null ? Number(m.toxicity_score) : null,
        lifecycle: lc != null ? Number(lc) : null,
        bio_pure: m.bio_based_flag ?? null,
        alternatives: altsById.get(m.id) ?? [],
        petro_flag: m.is_petro_based ?? null,
        bio_flag: m.is_biobased ?? null,
      }
    })
  } catch (err) {
    console.error('Material summary lookup failed:', err)
    return []
  }
}

/**
 * Fetch corporate political activity for a company name.
 * Looks up PAC registry and contribution summaries from FEC data.
 */
export async function fetchPoliticalActivity(
  companyName: string | undefined | null,
  cycle: number = 2024
): Promise<NormalizedPoliticalActivity | null> {
  if (!companyName) return null
  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.rpc('get_corporate_political_activity', {
      p_company_name: companyName,
      p_cycle: cycle,
    })

    if (error || !data || !data.pacs || !data.pacs.length) return null

    // Find the PAC with actual summary data
    const pacWithData = data.pacs.find((p: any) => p.summary)
    if (!pacWithData) return null

    const s = pacWithData.summary
    const totalToParties = (s.contributions_to_republicans || 0) + (s.contributions_to_democrats || 0) + (s.contributions_to_other || 0)
    if (totalToParties === 0) return null

    return {
      companyName: data.company_name,
      totalContributions: s.contributions_to_candidates || 0,
      republicanPct: Math.round(((s.contributions_to_republicans || 0) / totalToParties) * 100),
      democratPct: Math.round(((s.contributions_to_democrats || 0) / totalToParties) * 100),
      otherPct: Math.round(((s.contributions_to_other || 0) / totalToParties) * 100),
      cycle: s.cycle,
      pacName: pacWithData.fec_committee_name,
      topRecipients: (pacWithData.top_recipients || []).slice(0, 5).map((r: any) => ({
        name: r.recipient_name,
        party: r.recipient_party,
        amount: r.amount,
      })),
      confidence: 'verified',
    }
  } catch (err) {
    console.error('Political activity fetch failed:', err)
    return null
  }
}

/**
 * Fetch concern assessments directly for a list of material names.
 * Uses the get_concerns_for_materials RPC which does a proper SQL join.
 * Used when the RPC health_concerns is empty (e.g. search-originated products).
 */
export async function fetchConcernAssessmentsForMaterials(
  materialNames: string[]
): Promise<any[]> {
  if (!materialNames.length) return []
  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.rpc('get_concerns_for_materials', {
      p_material_names: materialNames,
    })

    if (error || !data) return []
    return Array.isArray(data) ? data : []
  } catch (err) {
    console.error('Concern assessment fetch failed:', err)
    return []
  }
}

export async function enrichByMaterialNames(names: string[]): Promise<GraphMaterial[]> {
  if (!names.length) return []

  const expandedNames = Array.from(new Set(names.flatMap((name) => buildMaterialCandidates(name))))
  if (!expandedNames.length) return []

  const supabaseMatches = await resolveMaterialsFromSupabase(expandedNames)
  const summaryMatches = await fetchMaterialSummaries(expandedNames)

  const merged = new Map<string, GraphMaterial>()

  for (const row of supabaseMatches) {
    merged.set(row.material, row)
  }

  for (const row of summaryMatches) {
    const existing = merged.get(row.material)

    if (!existing) {
      merged.set(row.material, row)
      continue
    }

    merged.set(row.material, {
      material: row.material,
      risk: existing.risk ?? row.risk,
      toxicity: existing.toxicity ?? row.toxicity,
      lifecycle: existing.lifecycle ?? row.lifecycle,
      bio_pure: existing.bio_pure ?? row.bio_pure,
      alternatives: existing.alternatives.length ? existing.alternatives : row.alternatives,
    })
  }

  return Array.from(merged.values())
}

const COUNTRY_NAMES: Record<string, string> = {
  US: 'United States', CN: 'China', CA: 'Canada', MX: 'Mexico', VN: 'Vietnam',
  IN: 'India', BD: 'Bangladesh', TW: 'Taiwan', KR: 'South Korea', JP: 'Japan',
  DE: 'Germany', IT: 'Italy', PT: 'Portugal', FR: 'France', GB: 'United Kingdom',
  TR: 'Turkey', ID: 'Indonesia', TH: 'Thailand', PK: 'Pakistan',
}
const COUNTRY_ALIASES: Record<string, string> = {
  usa: 'US', us: 'US', 'u.s.': 'US', 'u.s.a.': 'US', america: 'US',
  'united states': 'US', 'united states of america': 'US', 'the usa': 'US', 'the us': 'US',
  prc: 'CN', 'peoples republic of china': 'CN', "people's republic of china": 'CN',
  uk: 'GB', 'great britain': 'GB', england: 'GB', korea: 'KR', 'republic of korea': 'KR',
  'viet nam': 'VN',
}

/** Map free-text origin ("Made in USA.", "China", "CN") to an ISO-2 code, or null. */
export function normalizeCountryIso(raw: string | null | undefined): string | null {
  if (!raw) return null
  let s = String(raw).trim().toLowerCase()
  s = s.replace(/^(proudly\s+)?(made|manufactured|assembled|produced)\s+in\s+/, '')
  s = s.replace(/[.\s]+$/, '').trim()
  if (!s) return null
  if (/^[a-z]{2}$/.test(s) && COUNTRY_NAMES[s.toUpperCase()]) return s.toUpperCase()
  if (COUNTRY_ALIASES[s]) return COUNTRY_ALIASES[s]
  for (const [iso, name] of Object.entries(COUNTRY_NAMES)) {
    if (name.toLowerCase() === s) return iso
  }
  return null
}

/**
 * Resolve capital flow / tariff data for a product.
 * Pulls from product_origin_profile, tariff_comparisons, and supply_chain_resilience_profile.
 */
export async function resolveCapitalFlow(
  productId: string,
  displayPrice?: number | null,
  materialNames: string[] = []
): Promise<NormalizedCapitalFlow | null> {
  try {
    const supabase = await createSupabaseServerClient()

    // Get origin profile with tariff exposure
    const { data: originProfile } = await supabase
      .from('product_origin_profile')
      .select('*')
      .eq('product_id', productId)
      .maybeSingle()

    // Get product country_of_origin from products table
    const { data: product } = await supabase
      .from('products')
      .select('country_of_origin, display_price')
      .eq('id', productId)
      .single()

    const price = displayPrice ?? product?.display_price ?? null
    const originRaw: string | null = product?.country_of_origin ?? null
    const originIso = normalizeCountryIso(originRaw)
    // Show a clean country name when we recognize it ("Made in USA." -> "United States")
    const originCountry = originIso ? (COUNTRY_NAMES[originIso] ?? originRaw) : originRaw

    // Tariff comparisons only apply when the product's origin matches the
    // comparison's foreign origin, and only for this product's own materials.
    let tariffComps: any[] | null = null
    if (originIso && originIso !== 'US' && materialNames.length) {
      const { data: mats } = await supabase
        .from('materials')
        .select('id')
        .in('material_name', materialNames)
      const ids = (mats ?? []).map((m: any) => m.id)
      if (ids.length) {
        const { data } = await supabase
          .from('tariff_comparisons')
          .select('*')
          .in('material_b_id', ids)
          .eq('origin_country_b', originIso)
          .limit(5)
        tariffComps = data ?? null
      }
    }

    // Get supply chain resilience data
    const { data: resilience } = await supabase
      .from('supply_chain_resilience_profile')
      .select('*')
      .eq('product_id', productId)
      .maybeSingle()

    // Calculate capital flow from available data
    const tariffPct = originProfile?.tariff_exposure_typical_pct
      ? Number(originProfile.tariff_exposure_typical_pct)
      : null

    // If no product-level tariff data, try material-based tariff lookup
    if (tariffPct === null && !tariffComps?.length && !originCountry && materialNames.length) {
      const { data: materialTariff } = await supabase.rpc('get_tariff_for_materials', {
        p_material_names: materialNames,
      })

      if (materialTariff && materialTariff.tariff_rate_pct != null) {
        const mt = materialTariff
        const mtTariffPct = Number(mt.tariff_rate_pct)
        return {
          tariffDrainPct: mtTariffPct / 100,
          domesticRetentionPct: mtTariffPct,
          foreignLeakagePct: Math.max(0, 100 - mtTariffPct),
          section301Applies: mt.section_301_applies ?? false,
          feocDisqualified: mt.feoc_disqualified ?? false,
          uflpaRisk: mt.uflpa_risk ?? false,
          babaEligible: mt.baba_eligible ?? false,
          tariffRatePct: mtTariffPct,
          originCountry: mt.origin_country ?? null,
          domesticAlternativeTariffPct: mt.domestic_rate_pct != null ? Number(mt.domestic_rate_pct) : null,
          confidence: 'inferred',
        }
      }
    }

    // If still no tariff data at all, return null
    if (tariffPct === null && !tariffComps?.length && !originCountry) {
      return null
    }

    const effectiveTariffPct = tariffPct ?? 0

    // Determine flags from tariff comparisons or origin
    let section301 = false
    let feocDisqualified = false
    let uflpaRisk = false
    let babaEligible = false
    let domesticAltTariff: number | null = null

    if (tariffComps?.length) {
      const foreignComp = tariffComps.find((c) => c.section_301_applies_b)
      if (foreignComp) {
        section301 = foreignComp.section_301_applies_b ?? false
        feocDisqualified = foreignComp.feoc_disqualified_b ?? false
        uflpaRisk = foreignComp.uflpa_risk_b ?? false
        babaEligible = foreignComp.baba_eligible_a ?? false
        domesticAltTariff = foreignComp.duty_rate_a != null ? Number(foreignComp.duty_rate_a) : null
      }
    }

    // Capital flow calculation:
    // If domestic (US): 100% retention, 0% leakage
    // If imported: tariff goes to govt, remainder to foreign supply chain
    const isDomestic = originIso === 'US'
    const domesticRetention = isDomestic ? 100 : Math.max(0, effectiveTariffPct)
    const foreignLeakage = isDomestic ? 0 : Math.max(0, 100 - effectiveTariffPct)

    const capitalFlow: NormalizedCapitalFlow = {
      tariffDrainPct: effectiveTariffPct / 100,
      domesticRetentionPct: isDomestic ? 100 : effectiveTariffPct,
      foreignLeakagePct: foreignLeakage,
      section301Applies: section301,
      feocDisqualified: feocDisqualified,
      uflpaRisk: uflpaRisk,
      babaEligible: babaEligible,
      tariffRatePct: effectiveTariffPct,
      originCountry,
      domesticAlternativeTariffPct: domesticAltTariff,
      confidence: originProfile ? 'estimated' : tariffComps?.length ? 'inferred' : 'limited',
    }

    // Add dollar amounts if we have a price
    if (price && price > 0) {
      capitalFlow.atPrice = {
        price,
        tariffDrain: isDomestic ? 0 : Math.round((price * effectiveTariffPct / 100) * 100) / 100,
        domesticRetention: isDomestic ? price : Math.round((price * effectiveTariffPct / 100) * 100) / 100,
        foreignLeakage: isDomestic ? 0 : Math.round((price * (100 - effectiveTariffPct) / 100) * 100) / 100,
      }
    }

    return capitalFlow
  } catch (err) {
    console.error('Capital flow resolution failed:', err)
    return null
  }
}

export async function enrichByProductId(productId: string): Promise<EnrichedIntelligence> {
  let pi: Record<string, any> | null = null
  let materialNames: string[] = []
  let materialIds: string[] = []

  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.rpc('get_biolens_product_intelligence', {
      p_product_id: productId,
    })

    if (!error && data) {
      pi = data as Record<string, unknown>
      const mats = (data as any)?.materials
      if (Array.isArray(mats)) {
        materialNames = mats
          .map((m: any) => m?.name ?? m?.material_name)
          .filter(Boolean)
        materialIds = mats.map((m: any) => m?.material_id).filter(Boolean)
      }
    }
  } catch {
    // RPC unavailable
  }

  // The RPC already returns the product's exact materials, so read their
  // summaries by name instead of fuzzy-searching every ingredient (that made
  // one round trip per spelling variant and took 20-50 s on long labels).
  // These lookups do not depend on each other, so run them together.
  const [graphMaterials, capitalFlow, partInfo] = await Promise.all([
    fetchMaterialSummaries(materialNames, materialIds),
    resolveCapitalFlow(productId, pi?.display_price, materialNames),
    fetchProductParts(productId),
  ])

  // If RPC didn't return health_concerns (no product_materials entries),
  // fetch concern assessments directly for the matched materials
  const rpcConcerns = Array.isArray(pi?.health_concerns) ? pi.health_concerns : []
  let directConcerns: any[] = []

  // When the RPC returned the product's materials it has already checked their
  // concern assessments; an empty list there means none are assessed, and the
  // by-name lookup (5+ s on long labels) would only repeat that answer.
  if (!rpcConcerns.length && !materialIds.length && graphMaterials.length) {
    directConcerns = await fetchConcernAssessmentsForMaterials(
      graphMaterials.map((g) => g.material)
    )
  }

  const result = normalizeIntelligence(pi, graphMaterials, capitalFlow, directConcerns)
  return applyPartDisclosure(result, partInfo)
}

/**
 * A product with an undisclosed part must not get a clean score: the score
 * would only describe the parts we can see. Withhold it and say why.
 */
export function applyPartDisclosure(
  result: EnrichedIntelligence,
  { parts, disclosure }: { parts: NormalizedPart[]; disclosure: 'full' | 'partial' | 'unsplit' }
): EnrichedIntelligence {
  const out: EnrichedIntelligence = { ...result, parts, disclosure }
  if (disclosure !== 'partial') return out
  const missing = parts.filter((p) => p.disclosure !== 'disclosed').map((p) => (p.label ?? p.component).toLowerCase())
  out.petroloadIndex = null
  out.petroloadLabel = petroLabel(null)
  out.materialInsight = {
    headline: 'Not scored: part of this product is not disclosed',
    body: `The label does not say what the ${missing.join(' and ')} is made of, so a score would only describe part of it.`,
  }
  return out
}

export function normalizeIntelligence(
  pi: Record<string, any> | null,
  graphMaterials: GraphMaterial[],
  capitalFlow: NormalizedCapitalFlow | null = null,
  directConcerns: any[] = []
): EnrichedIntelligence {
  const rpcPetroScore =
    safePetroScore(pi?.material_profile?.petroload_score) ??
    safePetroScore(pi?.petroload_score) ??
    safePetroScore(pi?.petroload_index) ??
    safePetroScore(pi?.petroload)

  const graphPetroScore = averageScores(graphMaterials.map((g) => riskToScore(g.risk)))
  const petroloadIndex = rpcPetroScore ?? graphPetroScore

  const materials: NormalizedMaterial[] = []
  const rpcMaterials: any[] = Array.isArray(pi?.materials) ? pi.materials : []
  const graphByName = new Map(graphMaterials.map((g) => [g.material, g]))

  if (rpcMaterials.length) {
    for (const material of rpcMaterials) {
      const materialName = material.name ?? material.material_name
      if (!materialName) continue

      const graphMaterial = graphByName.get(materialName)

      // Only the material's own score. A material with no score must not
      // inherit the product's score: an unscored spandex in a cotton blend
      // would otherwise read as plant-based.
      const petro =
        riskToScore(graphMaterial?.risk) ??
        safePetroScore(material?.petroload_score) ??
        safePetroScore(material?.petroload_index)

      const oilBased = recordedOilSource(graphMaterial)

      const toxicity =
        graphMaterial?.toxicity ??
        (material?.toxicity_score != null ? Number(material.toxicity_score) : null)

      materials.push({
        name: materialName,
        classification: classifyMaterial(petro, graphMaterial?.bio_pure, oilBased),
        percentage: material.percentage != null ? Number(material.percentage) : undefined,
        healthScore: toxicityToHealthScore(toxicity),
        confidence: material.confidence ?? (graphMaterial ? 'inferred' : 'estimated'),
        notes: material.notes ?? material.consumer_facing_summary ?? undefined,
        role: material.material_role ?? material.role ?? undefined,
        oilBased,
        unscored: petro === null,
      })
    }
  } else if (graphMaterials.length) {
    for (const graphMaterial of graphMaterials) {
      const petro = riskToScore(graphMaterial.risk)
      const oilBased = recordedOilSource(graphMaterial)
      materials.push({
        name: graphMaterial.material,
        classification: classifyMaterial(petro, graphMaterial.bio_pure, oilBased),
        healthScore: toxicityToHealthScore(graphMaterial.toxicity),
        confidence: 'inferred',
        oilBased,
        unscored: petro === null,
      })
    }
  }

  // --- Health Effects: merge graph toxicity + RPC health_concerns ---
  let healthEffects: NormalizedHealth | null = null

  // Use material_profile toxicity if available from RPC
  const profileToxicity = pi?.material_profile?.toxicity_score != null
    ? Number(pi.material_profile.toxicity_score)
    : null

  const maxToxicity = graphMaterials.length
    ? Math.max(...graphMaterials.map((g) => g.toxicity ?? 0))
    : profileToxicity ?? (pi?.toxicity_score != null ? Number(pi.toxicity_score) : null)

  // Parse health_concerns from RPC (concern assessments) + merge direct concerns
  const rpcHealthConcerns: any[] = Array.isArray(pi?.health_concerns) ? pi.health_concerns : []
  const healthConcerns: any[] = rpcHealthConcerns.length ? rpcHealthConcerns : directConcerns

  // Derive boolean flags from concern codes
  const hasConcern = (code: string) =>
    healthConcerns.some((c) => c.concern_code === code && (c.concern_tier === 'high' || c.concern_tier === 'very_high'))

  if (maxToxicity !== null || healthConcerns.length || pi?.health_effects) {
    // Concern assessments are the most reliable hazard signal — prefer over toxicity score
    const hazard = healthConcerns.length
      ? healthConcerns.some((c) => c.concern_tier === 'high' || c.concern_tier === 'very_high') ? 'high' : 'moderate'
      : maxToxicity !== null
        ? maxToxicity > 0.7
          ? 'high'
          : maxToxicity > 0.4
            ? 'moderate'
            : 'low'
        : riskToHazard(pi?.risk_level)

    const he = pi?.health_effects as any

    // Build exposure pathways from concern domains (deduplicated by type)
    const exposurePathways: Array<{ type: string; risk: 'low' | 'moderate' | 'high'; notes?: string }> = []
    const pathwayMap: Record<string, string> = {
      dermal_contact: 'dermal',
      inhalation: 'inhalation',
      ingestion_adjacency: 'ingestion',
    }
    const seenPathways = new Set<string>()
    for (const concern of healthConcerns) {
      const pathway = pathwayMap[concern.concern_code]
      if (pathway && !seenPathways.has(pathway)) {
        seenPathways.add(pathway)
        exposurePathways.push({
          type: pathway,
          risk: concern.concern_tier === 'high' ? 'high' : 'moderate',
        })
      }
    }

    // Build chemical flags from high-tier concerns (deduplicated)
    const chemicalFlags = [...new Set(
      healthConcerns
        .filter((c) => c.concern_tier === 'high' || c.concern_tier === 'very_high')
        .map((c) => c.concern_name as string)
    )].slice(0, 5)

    // When we have concern data, derive booleans. When no data, leave null.
    const hasData = healthConcerns.length > 0
    const edFlag = hasData ? hasConcern('endocrine_disruption') : (he?.endocrine_disruption ?? null)
    const carcFlag = hasData ? hasConcern('carcinogenicity') : (he?.carcinogenicity ?? null)
    const leachFlag = hasData
      ? (hasConcern('plasticizer') || hasConcern('persistent_chemical') || hasConcern('microplastic_shedding'))
      : (he?.leachate_risk ?? null)

    healthEffects = {
      hazardSignal: hazard,
      endocrineDisruption: edFlag,
      carcinogenicity: carcFlag,
      leachateRisk: leachFlag,
      chemicalFlags: chemicalFlags.length ? chemicalFlags : (he?.chemical_flags ?? []),
      exposurePathways: exposurePathways.length ? exposurePathways : (he?.exposure_pathways ?? []),
      confidence: healthConcerns.length ? 'estimated' : graphMaterials.length ? 'inferred' : 'estimated',
      evidenceAvailable: healthConcerns.length > 0 || graphMaterials.length > 0,
      notes: he?.notes ?? undefined,
    }
  }

  let lifecycle: NormalizedLifecycle | null = null
  const lifecycleScores = graphMaterials
    .map((g) => g.lifecycle)
    .filter((v): v is number => v != null)
  const rpcLifecycle = pi?.lifecycle as any

  if (lifecycleScores.length || rpcLifecycle) {
    const averageLifecycle = lifecycleScores.length
      ? lifecycleScores.reduce((a, b) => a + b, 0) / lifecycleScores.length
      : null

    const score =
      toLabelScale(rpcLifecycle?.composite_score) ??
      toLabelScale(averageLifecycle) ??
      0

    lifecycle = {
      score,
      recyclable: rpcLifecycle?.recyclable ?? null,
      compostable: rpcLifecycle?.compostable ?? null,
      landfillPersistenceYears: rpcLifecycle?.landfill_persistence_years ?? undefined,
      microplasticRisk: rpcLifecycle?.microplastic_risk ?? undefined,
      endOfLifePathway:
        rpcLifecycle?.best_end_of_life ?? rpcLifecycle?.end_of_life_pathway ?? undefined,
      confidence: rpcLifecycle ? 'estimated' : 'inferred',
    }
  }

  const alternatives: NormalizedAlternative[] = []
  const rpcAlternatives: any[] = Array.isArray(pi?.alternatives) ? pi.alternatives : []

  if (rpcAlternatives.length) {
    for (const alt of rpcAlternatives) {
      const altPetro =
        safePetroScore(alt?.petroload_score) ??
        safePetroScore(alt?.petroload_index)

      alternatives.push({
        id: String(alt.id ?? alt.material_id ?? alternatives.length),
        name: alt.name ?? alt.alternative_material_name ?? alt.material_name ?? 'Unknown',
        material: alt.material ?? alt.material_class ?? undefined,
        petroloadImprovement:
          alt.petroload_improvement ??
          Math.max(0, (petroloadIndex ?? 0) - (altPetro ?? 0)),
        microplasticReduction: alt.microplastic_reduction ?? undefined,
        lifecycleImprovement: alt.lifecycle_improvement ?? undefined,
        confidence: alt.confidence ?? 'estimated',
      })
    }
  } else {
    const seen = new Set<string>()

    for (const graphMaterial of graphMaterials) {
      const sourcePetro = riskToScore(graphMaterial.risk) ?? petroloadIndex ?? 0

      for (const name of graphMaterial.alternatives) {
        if (seen.has(name)) continue
        seen.add(name)

        alternatives.push({
          id: name,
          name,
          petroloadImprovement: Math.max(0, sourcePetro - 20),
          confidence: 'inferred',
        })
      }
    }
  }

  let corporate: NormalizedCorporate | null = null
  const corp = pi?.corporate as any

  if (corp || pi?.brand || pi?.manufacturer_name) {
    corporate = {
      brand: corp?.brand ?? pi?.brand ?? undefined,
      brandOwner: corp?.brand_owner ?? corp?.brandOwner ?? undefined,
      manufacturer: corp?.manufacturer ?? pi?.manufacturer_name ?? undefined,
      distributor: corp?.distributor ?? undefined,
      parentCompany: corp?.parent_company ?? corp?.parentCompany ?? undefined,
      confidence: corp?.confidence ?? 'estimated',
    }
  }

  let evidence: NormalizedEvidence | null = null
  const sources: NonNullable<NormalizedEvidence['sources']> = []

  if (Array.isArray(pi?.evidence_sources)) {
    sources.push(...(pi.evidence_sources as any[]))
  }

  if (sources.length || pi?.methodology) {
    evidence = {
      sources,
      methodology: pi?.methodology ?? undefined,
      // Only a date the database recorded; never today's date as a stand-in.
      lastUpdated: pi?.last_updated ?? undefined,
    }
  }

  let materialInsight: { headline: string; body: string } | null = null
  if (materials.length) {
    const top = materials[0]
    const label = petroLabel(petroloadIndex)
    const scoreText = petroloadIndex === null ? 'unknown' : `${petroloadIndex}/100`

    materialInsight = {
      headline: `${top.name} - ${label}`,
      body:
        top.notes ??
        `Primary material scored ${scoreText} on the petroload index.${materials.length > 1 ? ` ${materials.length} materials analyzed.` : ''}`,
    }
  }

  return {
    petroloadIndex,
    petroloadLabel: petroLabel(petroloadIndex),
    materials,
    healthEffects: healthEffects ?? null,
    lifecycle: lifecycle ?? null,
    alternatives: alternatives.slice(0, 5),
    corporate: corporate ?? null,
    evidence: evidence ?? null,
    capitalFlow,
    politicalActivity: null,
    materialInsight,
    confidence: graphMaterials.length > 0 ? (pi ? 'estimated' : 'inferred') : 'limited',
  }
}
