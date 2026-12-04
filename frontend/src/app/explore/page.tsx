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

// Petroload is stored 0-1; these bands match bandKey() below.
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

// Same dirtiness scale as the results page: green, orange, red, black.
const BAND_STYLE: Record<string, { label: string; solid: string; text: string; dot: string }> = {
  bio: { label: "Bio-based", solid: "bg-[#0F6E56]", text: "text-white", dot: "#1D9E75" },
  bridge: { label: "Bridge", solid: "bg-[#B8441A]", text: "text-white", dot: "#D85A30" },
  synthetic: { label: "Synthetic", solid: "bg-[#A32D2D]", text: "text-white", dot: "#C62828" },
  petro: { label: "Petrochemical", solid: "bg-[#141414]", text: "text-white", dot: "#141414" },
  none: { label: "Not scored", solid: "bg-[#D3D1C7]", text: "text-[#2C2C2A]", dot: "#B4B2A9" },
};
const SCALE = "linear-gradient(90deg, #1D9E75 0%, #1D9E75 15%, #D85A30 40%, #C62828 65%, #141414 90%)";
function bandKey(score: number | null): string {
  if (score === null) return "none";
  return score <= 20 ? "bio" : score <= 50 ? "bridge" : score <= 80 ? "synthetic" : "petro";
}

function MiniScore({ score }: { score: number }) {
  const pct = Math.max(2, Math.min(100, score));
  return (
    <div className="h-2 rounded-full bg-[#E7E2D6]" aria-hidden>
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundImage: SCALE, backgroundSize: `${10000 / pct}% 100%` }} />
    </div>
  );
}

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

  const chip = (key: string) => {
    const active = key ? type === key : !type;
    const b = BAND_STYLE[key];
    if (active) return `inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-bold ring-2 ring-white ${b ? `${b.solid} ${b.text}` : "bg-[#06B6D4] text-[#062A33]"}`;
    return "inline-flex items-center gap-2 rounded-full border border-white/25 px-3.5 py-2 text-sm font-semibold text-white hover:bg-white/10";
  };

  return (
    <main className="min-h-screen bg-[#FAF8F3] text-[#1F2328]">
      <Nav />
      <section className="bg-[#0F1B2D] text-white">
        <div className="mx-auto max-w-5xl px-4 pb-8 pt-8 sm:pt-12">
          <h1 className="font-manrope text-3xl font-bold tracking-tight sm:text-4xl">Materials</h1>
          <p className="mt-2 max-w-2xl text-[#CFD8E3]">
            What products are made from, from plant-based to all oil and gas. Looking for a product? <Link href="/" className="font-semibold text-[#5EEAD4] hover:underline">Scan or search it</Link>.
          </p>
          <form action="/explore" method="get" className="mt-5 flex max-w-2xl gap-2">
            {type && <input type="hidden" name="type" value={type} />}
            <label htmlFor="mq" className="sr-only">Search materials</label>
            <input
              id="mq" type="search" name="q" defaultValue={q}
              placeholder="Nylon, hemp, PVC"
              className="min-w-0 flex-1 rounded-xl border-2 border-transparent bg-white px-4 py-3 text-base text-[#0F1B2D] placeholder-[#6B7280] outline-none focus:border-[#06B6D4]"
            />
            <button type="submit" className="rounded-xl bg-[#06B6D4] px-5 py-3 font-bold text-[#062A33] hover:bg-[#22D3EE]">Search</button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Link href={hrefFor({ q })} className={chip("")}>All</Link>
            {Object.entries(TYPES).map(([key, t]) => (
              <Link key={key} href={hrefFor({ q, type: key })} className={chip(key)}>
                <span className="h-2.5 w-2.5 rounded-full ring-2 ring-white/60" style={{ background: BAND_STYLE[key].dot }} />
                {t.label}
              </Link>
            ))}
          </div>
          <div className="mt-5 max-w-md">
            <div className="h-2 rounded-full" style={{ backgroundImage: SCALE }} />
            <div className="mt-1 flex justify-between text-xs font-medium text-[#CFD8E3]"><span>Plant-based</span><span>Mixed</span><span>All oil and gas</span></div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-8">
        <p className="mb-4 text-sm font-semibold text-[#4A5260]">
          {total.toLocaleString("en-US")} material{total === 1 ? "" : "s"}{q ? ` matching "${q}"` : ""}{type ? `, ${TYPES[type].label.toLowerCase()}` : ""}
        </p>

        {materials.length === 0 ? (
          <div className="rounded-2xl border border-[#E2DCCD] bg-white p-6 text-[#1F2328]">
            {q || type ? "No materials match that search. Try a shorter word, or clear the filter." : "No published materials available yet."}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map((material) => {
              const band = BAND_STYLE[bandKey(material.petroload)];
              const href = `/results/${encodeURIComponent(material.name)}?type=search&q=${encodeURIComponent(material.name)}`;
              return (
                <Link key={material.slug || material.name} href={href}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2DCCD] bg-white hover:border-[#0E7490] hover:shadow-md">
                  <div className={`flex items-center justify-between gap-3 px-4 py-2.5 ${band.solid} ${band.text}`}>
                    <span className="text-sm font-bold">{band.label}</span>
                    {material.petroload !== null && <span className="text-sm font-bold">{material.petroload}<span className="text-xs font-medium opacity-80"> of 100</span></span>}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#4A5260]">{material.category}</span>
                    <h2 className="mt-1 text-lg font-bold text-[#0F1B2D] group-hover:text-[#0E7490]">{material.name}</h2>
                    <p className="mt-1 line-clamp-3 text-sm leading-6 text-[#1F2328]">{material.summary}</p>
                    <div className="mt-auto pt-4">
                      {material.petroload !== null && <MiniScore score={material.petroload} />}
                      <span className="mt-3 inline-block text-sm font-bold text-[#0E7490]">See details</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {pages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
            {page > 1
              ? <Link href={hrefFor({ q, type, page: page - 1 })} className="rounded-xl border-2 border-[#0E7490] px-4 py-2 font-bold text-[#0E7490] hover:bg-[#ECFEFF]">Previous</Link>
              : <span className="px-4 py-2 text-[#888780]">Previous</span>}
            <span className="font-medium text-[#4A5260]">Page {page} of {pages}</span>
            {page < pages
              ? <Link href={hrefFor({ q, type, page: page + 1 })} className="rounded-xl border-2 border-[#0E7490] px-4 py-2 font-bold text-[#0E7490] hover:bg-[#ECFEFF]">Next</Link>
              : <span className="px-4 py-2 text-[#888780]">Next</span>}
          </nav>
        )}
        <p className="mt-8 text-xs text-[#4A5260]">The score shows how much of a material comes from oil and gas. It is not a safety rating.</p>
      </section>
      <LightFooter />
    </main>
  );
}
