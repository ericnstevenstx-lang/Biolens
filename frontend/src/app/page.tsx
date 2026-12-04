"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import LightFooter from "@/components/LightFooter";

// Home in the beta design: one field, a real worked example, then how
// BioLens decides. See /beta and frontend/BETA_PROTOTYPE.md.

interface Suggestion { label: string; materialFamily: string | null; petroloadScore: number | null; alternativesCount: number; }
type InputType = "search" | "barcode" | "amazon" | "url";

// One field takes anything; the type is worked out from what was typed.
function detectType(v: string): InputType {
  const s = v.trim();
  if (/^\d[\d\s-]{6,}\d$/.test(s) && s.replace(/\D/g, "").length >= 8) return "barcode";
  if (/^(https?:\/\/)?(www\.)?(amazon\.[a-z.]+|amzn\.(to|com))\//i.test(s)) return "amazon";
  if (/^https?:\/\//i.test(s)) return "url";
  return "search";
}

// Real product used as the worked example (Macy's listing, parsed per part).
const EXAMPLE_GTIN = "194138201702";

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [scanHint, setScanHint] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [stats, setStats] = useState<{ materials: number; concernAssessments: number; sourcedProducts: number; tariffComparisons: number } | null>(null);
  const kind = detectType(query);

  useEffect(() => {
    fetch("/api/stats").then(r => r.json()).then(setStats).catch(() => setStats(null));
  }, []);

  useEffect(() => {
    if (kind !== "search" || query.trim().length < 2) { setSuggestions([]); setShowDropdown(false); return; }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(query.trim())}`);
        const data: Suggestion[] = await res.json();
        setSuggestions(data); setShowDropdown(data.length > 0); setActiveIndex(-1);
      } catch { setSuggestions([]); setShowDropdown(false); }
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, kind]);

  function go(q: string, type: InputType = detectType(q)) {
    setShowDropdown(false);
    setLoading(true);
    const value = type === "barcode" ? q.replace(/\D/g, "") : q.trim();
    const encoded = encodeURIComponent(value);
    router.push(`/results/${encoded}?type=${type}&q=${encoded}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) go(query);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!showDropdown || suggestions.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveIndex(i => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveIndex(i => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && activeIndex >= 0) { e.preventDefault(); const s = suggestions[activeIndex]; setQuery(s.label); go(s.label, "search"); }
    else if (e.key === "Escape") setShowDropdown(false);
  }

  const kindLabel: Record<InputType, string> = {
    search: "", barcode: "Looking up a barcode", amazon: "Reading an Amazon listing", url: "Reading a store page",
  };

  return (
    <main className="min-h-screen bg-[#FAF8F3] text-[#1F2328]">
      <Nav />
      <div className="mx-auto max-w-5xl space-y-12 px-4 py-8 sm:py-14">
        <section className="max-w-2xl">
          <h1 className="font-manrope text-3xl font-bold tracking-tight text-[#0F1B2D] sm:text-4xl">
            See what it&apos;s made of. Compare what you could buy instead.
          </h1>
          <p className="mt-3 text-[#4A5260]">Search a product, paste a store link, or type the numbers under the barcode.</p>

          <div className="relative mt-6">
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="q" className="sr-only">Product, barcode or link</label>
              <input
                id="q" ref={inputRef} value={query} autoComplete="off" autoFocus
                inputMode={scanHint ? "numeric" : "text"}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                placeholder={scanHint ? "Numbers under the barcode, e.g. 194138201702" : "e.g. Arc'teryx hoody, polyester, or a store link"}
                className="flex-1 rounded-lg border border-[#CFC8B8] bg-white px-4 py-3 text-base outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
              />
              <button type="submit" disabled={loading || !query.trim()}
                className="rounded-lg bg-[#0E7490] px-5 py-3 font-semibold text-white hover:bg-[#0B5E75] disabled:opacity-50">
                {loading ? "Opening…" : "Search"}
              </button>
            </form>
            {kind !== "search" && query.trim() && <p className="mt-1.5 text-xs text-[#5B6270]">{kindLabel[kind]}</p>}

            {showDropdown && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[3.25rem] z-40 overflow-hidden rounded-lg border border-[#E7E2D6] bg-white shadow-lg sm:right-28">
                <p className="px-4 pt-2 text-[11px] uppercase tracking-wider text-[#5B6270]">Materials</p>
                {suggestions.map((s, i) => (
                  <button key={s.label}
                    onMouseDown={() => { setQuery(s.label); go(s.label, "search"); }}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left ${i === activeIndex ? "bg-[#E6F3F6]" : "hover:bg-[#F6F4EE]"}`}>
                    <span className="text-sm text-[#0F1B2D]">{s.label}</span>
                    {s.materialFamily && <span className="text-xs text-[#5B6270]">{s.materialFamily}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button type="button" onClick={() => { setScanHint(true); setQuery(""); inputRef.current?.focus(); }}
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#0E7490]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M11 8v8M15 8v8M18 8v8" /></svg>
            Scan a barcode
          </button>
          {scanHint && <p className="mt-1 text-xs text-[#5B6270]">Camera scanning comes with the phone app. For now, type the numbers printed under the barcode.</p>}
        </section>

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#5B6270]">Example</h2>
          <div className="mt-3 rounded-xl border border-[#E7E2D6] bg-white p-5 sm:p-6">
            <div className="grid gap-6 md:grid-cols-[1fr_1.3fr]">
              <div>
                <p className="text-sm text-[#5B6270]">The store listing says</p>
                <div className="mt-2 rounded-md border border-dashed border-[#B9B2A2] bg-[#FFFDF8] px-4 py-3 font-mono text-[13px] leading-6 text-[#2B2B2B]">
                  <div>SHELL: 100% COTTON</div>
                  <div>FILL: 100% POLYESTER</div>
                  <div className="mt-1 font-inter text-[11px] text-[#7A7466]">Charter Club quilt set, sold at Macy&apos;s</div>
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-lg font-semibold text-[#0F1B2D]">It looks like cotton. The inside is plastic.</p>
                <p className="text-[#4A5260]">
                  You touch the cotton shell, but the fill is polyester made from oil and gas. BioLens reads every part of the label, so a cotton cover can&apos;t stand in for the whole product.
                </p>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-[#5B6270]">Shell</span><span className="rounded-full bg-[#E6F2EA] px-2 py-0.5 text-xs font-medium text-[#1E5B36]">Plant or natural</span>
                  <span className="ml-2 text-[#5B6270]">Fill</span><span className="rounded-full bg-[#EDEAF5] px-2 py-0.5 text-xs font-medium text-[#3F3470]">Fossil (oil and gas)</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link href={`/results/${EXAMPLE_GTIN}?type=barcode&q=${EXAMPLE_GTIN}`} className="rounded-lg bg-[#0E7490] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5E75]">See the full result</Link>
                  <Link href="/beta/compare/cloudline-pile-towel" className="rounded-lg border border-[#0E7490] px-4 py-2.5 text-sm font-semibold text-[#0E7490] hover:bg-[#E6F3F6]">See how comparisons work</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {[
            ["What it's made of", "Every part, with what the label actually says and what it leaves out."],
            ["What to buy instead", "Products that do the same job, at any store, with the tradeoff in plain words."],
            ["What it costs over time", "Price per year of use, so a longer-lasting item isn't judged by sticker price alone."],
          ].map(([t, b]) => (
            <div key={t} className="rounded-xl border border-[#E7E2D6] bg-white/60 p-4">
              <p className="font-semibold text-[#0F1B2D]">{t}</p>
              <p className="mt-1 text-sm text-[#4A5260]">{b}</p>
            </div>
          ))}
        </section>

        <section className="max-w-2xl space-y-2 text-sm text-[#4A5260]">
          <h2 className="font-semibold text-[#0F1B2D]">How BioLens decides</h2>
          <p>We read the label, the store listing and the maker&apos;s own statements, and say which is which. Where something isn&apos;t disclosed, we say so instead of guessing.</p>
          <p>Replacements must do the same job. They are ranked by how fully they disclose, then by how much fossil fiber they contain, then by price per year of use. A store connected to BioLens is ranked by the same rules and can lose.</p>
          <p>Every reason to switch counts the same here: family health, buying closer to home, things that last, knowing what you bought, less plastic, steadier prices.</p>
          {stats && (
            <p className="pt-2 text-xs text-[#5B6270]">
              {[
                `${stats.sourcedProducts.toLocaleString("en-US")} products`,
                `${stats.materials.toLocaleString("en-US")} materials`,
                `${stats.concernAssessments.toLocaleString("en-US")} health assessments`,
              ].join(" · ")}
            </p>
          )}
        </section>
      </div>
      <LightFooter />
    </main>
  );
}
