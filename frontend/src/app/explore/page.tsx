import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 48;

type MaterialCard = {
  slug: string;
  name: string;
  category: string;
  summary: string;
  petroload: number | null;
};

// Petroload is stored 0-1; these bands match petroLabel() below.
const TYPES: Record<string, { label: string; min: number; max: number }> = {
  bio: { label: "Bio-Based", min: 0, max: 0.2 },
  bridge: { label: "Bridge", min: 0.2001, max: 0.5 },
  synthetic: { label: "Synthetic", min: 0.5001, max: 0.8 },
  petro: { label: "Petrochemical", min: 0.8001, max: 1 },
};

async function getMaterials(
  q: string,
  type: string,
  page: number
): Promise<{ items: MaterialCard[]; total: number }> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.REACT_APP_SUPABASE_URL || "";
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.REACT_APP_SUPABASE_ANON_KEY || "";

    if (!supabaseUrl || !supabaseKey) return { items: [], total: 0 };

    const supabase = createClient(supabaseUrl, supabaseKey);
    let query = supabase
      .from("materials")
      .select("id, material_name, material_family, petroload_score, consumer_facing_summary", { count: "exact" })
      .eq("review_status", "published")
      // Rows without a consumer summary are unreviewed ingestion output; keep them off the public library.
      .not("consumer_facing_summary", "is", null);

    if (q) query = query.ilike("material_name", `%${q.replace(/[%_,()]/g, " ")}%`);
    const band = TYPES[type];
    if (band) query = query.gte("petroload_score", band.min).lte("petroload_score", band.max);

    const from = (page - 1) * PAGE_SIZE;
    const { data, error, count } = await query
      .order("material_name", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error || !data) return { items: [], total: 0 };

    return {
      total: count ?? data.length,
      items: data.map((item: any) => ({
        slug: String(item.material_name ?? "").trim(),
        name: String(item.material_name ?? "Unknown Material"),
        category: String(item.material_family ?? "Material"),
        summary: String(item.consumer_facing_summary ?? ""),
        petroload: item.petroload_score != null ? Math.round(Number(item.petroload_score) * 100) : null,
      })),
    };
  } catch {
    return { items: [], total: 0 };
  }
}

function hrefFor(params: { q?: string; type?: string; page?: number }) {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.type) sp.set("type", params.type);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const s = sp.toString();
  return s ? `/explore?${s}` : "/explore";
}

function petroLabel(score: number | null): string {
  if (score === null) return "Unknown";
  if (score <= 20) return "Bio-Based";
  if (score <= 50) return "Bridge";
  if (score <= 80) return "Synthetic";
  return "Petrochemical";
}

const chip = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-xs font-semibold ${
    active ? "border-cyan-400 bg-cyan-400 text-[#070b12]" : "border-cyan-500/20 text-slate-300 hover:border-cyan-400/50"
  }`;

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const type = TYPES[sp.type ?? ""] ? (sp.type as string) : "";
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const { items: materials, total } = await getMaterials(q, type, page);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <main className="min-h-screen bg-[#06131f] text-white">
      <Nav />
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-10">
          <div className="mb-3 text-xs uppercase tracking-[0.28em] text-cyan-300/80">
            Explore Materials
          </div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Material intelligence library
          </h1>
          <p className="mt-4 max-w-3xl text-base text-slate-300 sm:text-lg">
            Browse the materials BioLens uses to classify petrochemical
            dependency, replacement potential, and product risk.
          </p>
        </div>

        {/* Search + type filters */}
        <form action="/explore" method="get" className="mb-4 flex gap-2">
          {type && <input type="hidden" name="type" value={type} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search materials, e.g. nylon, hemp, PVC"
            className="min-w-0 flex-1 rounded-xl border border-cyan-500/20 bg-[#0a1b2b] px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400/50 focus:outline-none"
          />
          <button type="submit" className="rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-[#070b12] hover:bg-cyan-300">
            Search
          </button>
        </form>
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <Link href={hrefFor({ q })} className={chip(!type)}>All</Link>
          {Object.entries(TYPES).map(([key, t]) => (
            <Link key={key} href={hrefFor({ q, type: key })} className={chip(type === key)}>
              {t.label}
            </Link>
          ))}
          <span className="ml-auto text-xs text-slate-500">
            {total.toLocaleString("en-US")} material{total === 1 ? "" : "s"}
          </span>
        </div>

        {materials.length === 0 ? (
          <div className="rounded-2xl border border-cyan-500/20 bg-[#0a1b2b] p-8 text-slate-300">
            {q || type ? "No materials match that search." : "No published materials available yet."}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {materials.map((material) => (
              <article
                key={material.slug || material.name}
                className="rounded-2xl border border-cyan-500/20 bg-[#0a1b2b] p-6 shadow-[0_0_0_1px_rgba(34,211,238,0.03)]"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-cyan-200">
                    {material.category}
                  </span>
                  <span className="text-sm text-slate-300">
                    {petroLabel(material.petroload)}
                  </span>
                </div>

                <h2 className="text-2xl font-semibold tracking-tight">
                  {material.name}
                </h2>

                <p className="mt-3 line-clamp-4 text-sm leading-6 text-slate-300">
                  {material.summary}
                </p>

                <div className="mt-6 flex items-center justify-between">
                  <div className="text-sm text-slate-400">
                    Petroload:{" "}
                    <span className="font-medium text-white">
                      {material.petroload === null ? "Unknown" : material.petroload}
                    </span>
                  </div>

                  <Link
                    href={`/results/${encodeURIComponent(material.name)}?type=search&q=${encodeURIComponent(material.name)}`}
                    className="rounded-full border border-cyan-400/20 px-4 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-400/10"
                  >
                    Analyze
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {pages > 1 && (
          <nav className="mt-10 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
            {page > 1 ? (
              <Link href={hrefFor({ q, type, page: page - 1 })} className="rounded-full border border-cyan-400/20 px-4 py-2 text-cyan-200 hover:bg-cyan-400/10">
                Previous
              </Link>
            ) : (
              <span className="px-4 py-2 text-slate-600">Previous</span>
            )}
            <span className="text-slate-400">Page {page} of {pages}</span>
            {page < pages ? (
              <Link href={hrefFor({ q, type, page: page + 1 })} className="rounded-full border border-cyan-400/20 px-4 py-2 text-cyan-200 hover:bg-cyan-400/10">
                Next
              </Link>
            ) : (
              <span className="px-4 py-2 text-slate-600">Next</span>
            )}
          </nav>
        )}
      </section>
      <Footer />
    </main>
  );
}
