import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import Nav from "@/components/Nav";
import LightFooter from "@/components/LightFooter";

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
  bio: { label: "Bio-based", min: 0, max: 0.2 },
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

// Same band names and palette as the results page.
const BAND_STYLE: Record<string, { label: string; cls: string }> = {
  bio: { label: "Bio-based", cls: "bg-[#E6F2EA] text-[#1E5B36]" },
  bridge: { label: "Bridge", cls: "bg-[#E8F1F6] text-[#24506A]" },
  synthetic: { label: "Synthetic", cls: "bg-[#EDEAF5] text-[#3F3470]" },
  petro: { label: "Petrochemical", cls: "bg-[#EDEAF5] text-[#3F3470]" },
  none: { label: "Not scored", cls: "bg-[#F1EFE9] text-[#5B6270]" },
};
function bandKey(score: number | null): string {
  if (score === null) return "none";
  return score <= 20 ? "bio" : score <= 50 ? "bridge" : score <= 80 ? "synthetic" : "petro";
}

const chip = (active: boolean) =>
  `rounded-full border px-3 py-1.5 text-xs font-semibold ${
    active ? "border-[#0E7490] bg-[#0E7490] text-white" : "border-[#CFC8B8] bg-white text-[#1F2328] hover:border-[#0E7490]"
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
    <main className="min-h-screen bg-[#FAF8F3] text-[#1F2328]">
      <Nav />
      <section className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
        <div className="mb-6">
          <h1 className="font-manrope text-3xl font-bold tracking-tight text-[#0F1B2D]">Materials</h1>
          <p className="mt-2 max-w-2xl text-[#4A5260]">
            What products are made from, where each material comes from, and what it means for the people who use it.
            To look up a product instead, use the <Link href="/" className="text-[#0E7490] underline-offset-2 hover:underline">search on the home page</Link>.
          </p>
        </div>

        <form action="/explore" method="get" className="mb-3 flex gap-2">
          {type && <input type="hidden" name="type" value={type} />}
          <label htmlFor="mq" className="sr-only">Search materials</label>
          <input
            id="mq" type="search" name="q" defaultValue={q}
            placeholder="e.g. nylon, hemp, PVC"
            className="min-w-0 flex-1 rounded-lg border border-[#CFC8B8] bg-white px-4 py-3 text-base outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
          />
          <button type="submit" className="rounded-lg bg-[#0E7490] px-5 py-3 font-semibold text-white hover:bg-[#0B5E75]">Search</button>
        </form>
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Link href={hrefFor({ q })} className={chip(!type)}>All</Link>
          {Object.entries(TYPES).map(([key, t]) => (
            <Link key={key} href={hrefFor({ q, type: key })} className={chip(type === key)}>{t.label}</Link>
          ))}
          <span className="ml-auto text-xs text-[#5B6270]">{total.toLocaleString("en-US")} material{total === 1 ? "" : "s"}</span>
        </div>

        {materials.length === 0 ? (
          <div className="rounded-xl border border-[#E7E2D6] bg-white p-6 text-[#4A5260]">
            {q || type ? "No materials match that search." : "No published materials available yet."}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map((material) => {
              const band = BAND_STYLE[bandKey(material.petroload)];
              const href = `/results/${encodeURIComponent(material.name)}?type=search&q=${encodeURIComponent(material.name)}`;
              return (
                <Link key={material.slug || material.name} href={href}
                  className="group flex flex-col rounded-xl border border-[#E7E2D6] bg-white p-5 hover:border-[#0E7490]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#5B6270]">{material.category}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${band.cls}`}>
                      {band.label}{material.petroload !== null && <span className="opacity-70"> {material.petroload}/100</span>}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-[#0F1B2D] group-hover:text-[#0E7490]">{material.name}</h2>
                  <p className="mt-1 line-clamp-3 text-sm leading-6 text-[#4A5260]">{material.summary}</p>
                  <span className="mt-auto pt-3 text-sm font-medium text-[#0E7490]">See details</span>
                </Link>
              );
            })}
          </div>
        )}

        {pages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
            {page > 1
              ? <Link href={hrefFor({ q, type, page: page - 1 })} className="rounded-lg border border-[#CFC8B8] bg-white px-4 py-2 text-[#0E7490] hover:border-[#0E7490]">Previous</Link>
              : <span className="px-4 py-2 text-[#B0AA9C]">Previous</span>}
            <span className="text-[#5B6270]">Page {page} of {pages}</span>
            {page < pages
              ? <Link href={hrefFor({ q, type, page: page + 1 })} className="rounded-lg border border-[#CFC8B8] bg-white px-4 py-2 text-[#0E7490] hover:border-[#0E7490]">Next</Link>
              : <span className="px-4 py-2 text-[#B0AA9C]">Next</span>}
          </nav>
        )}
        <p className="mt-8 text-xs text-[#5B6270]">The band summarizes where a material comes from. It is not a safety rating.</p>
      </section>
      <LightFooter />
    </main>
  );
}
