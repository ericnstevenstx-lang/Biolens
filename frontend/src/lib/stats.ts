import { createClient } from "@supabase/supabase-js";

export type SiteStats = {
  materials: number;
  concernAssessments: number;
  concernCategories: number;
  tariffComparisons: number;
  sourcedProducts: number;
  asOf: string | null;
};

// Snapshot from the database on 2026-11-29. Used only if the live query fails
// (missing env vars, Supabase outage), so the pages never show zeros.
export const FALLBACK_STATS: SiteStats = {
  materials: 1039,
  concernAssessments: 9604,
  concernCategories: 14,
  tariffComparisons: 1292,
  sourcedProducts: 10155,
  asOf: null,
};

async function countRows(
  supabase: any,
  table: string,
  filter?: (q: any) => any
): Promise<number | null> {
  let q: any = supabase.from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count, error } = await q;
  return error || count == null ? null : count;
}

export async function getSiteStats(): Promise<SiteStats> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.REACT_APP_SUPABASE_URL || "";
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.REACT_APP_SUPABASE_ANON_KEY ||
      "";
    if (!supabaseUrl || !supabaseKey) return FALLBACK_STATS;

    const supabase = createClient(supabaseUrl, supabaseKey);
    const [materials, concernAssessments, tariffComparisons, sourcedProducts] = await Promise.all([
      countRows(supabase, "materials"),
      countRows(supabase, "material_concern_assessments"),
      countRows(supabase, "tariff_comparisons"),
      // Real products only: excludes synthetic "generated" rows used for coverage testing.
      countRows(supabase, "products", (q) => q.or("source_type.is.null,source_type.neq.generated")),
    ]);

    return {
      materials: materials ?? FALLBACK_STATS.materials,
      concernAssessments: concernAssessments ?? FALLBACK_STATS.concernAssessments,
      concernCategories: FALLBACK_STATS.concernCategories,
      tariffComparisons: tariffComparisons ?? FALLBACK_STATS.tariffComparisons,
      sourcedProducts: sourcedProducts ?? FALLBACK_STATS.sourcedProducts,
      asOf: new Date().toISOString().slice(0, 10),
    };
  } catch {
    return FALLBACK_STATS;
  }
}

export const fmt = (n: number) => n.toLocaleString("en-US");
