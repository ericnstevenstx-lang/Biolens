"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import LightFooter from "@/components/LightFooter";
import BarcodeScanner from "@/components/BarcodeScanner";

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
  const [scanning, setScanning] = useState(false);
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

  const onDetect = useCallback((code: string) => {
    setScanning(false);
    setQuery(code);
    go(code, "barcode");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      {scanning && <BarcodeScanner onDetect={onDetect} onClose={() => { setScanning(false); inputRef.current?.focus(); }} />}

      <section className="bg-[#0F1B2D] text-white">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:pb-14 sm:pt-14">
          <h1 className="max-w-2xl font-manrope text-3xl font-bold tracking-tight sm:text-5xl">
            See what it&apos;s made of. <span className="text-[#5EEAD4]">Compare what you could buy instead.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[#CFD8E3] sm:text-lg">Scan the barcode, search the product, or paste a store link.</p>

          <div className="mt-6 grid max-w-2xl gap-3">
            <button type="button" onClick={() => setScanning(true)}
              className="flex items-center justify-center gap-3 rounded-2xl bg-[#06B6D4] px-5 py-4 text-lg font-bold text-[#062A33] hover:bg-[#22D3EE] sm:justify-start">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M11 8v8M15 8v8M18 8v8" /></svg>
              Scan a barcode
            </button>

            <div className="relative">
              <form onSubmit={handleSubmit} className="flex gap-2">
                <label htmlFor="q" className="sr-only">Product, barcode or link</label>
                <input
                  id="q" ref={inputRef} value={query} autoComplete="off"
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                  onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                  placeholder="Search a product, material or store link"
                  className="min-w-0 flex-1 rounded-xl border-2 border-transparent bg-white px-4 py-3 text-base text-[#0F1B2D] placeholder-[#6B7280] outline-none focus:border-[#06B6D4]"
                />
                <button type="submit" disabled={loading}
                  className="rounded-xl border-2 border-[#06B6D4] px-4 py-3 font-semibold text-[#5EEAD4] hover:bg-[#06B6D4]/15">
                  {loading ? "Opening…" : "Go"}
                </button>
              </form>
              {kind !== "search" && query.trim() && <p className="mt-1.5 text-xs text-[#CFD8E3]">{kindLabel[kind]}</p>}

              {showDropdown && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-[3.4rem] z-40 overflow-hidden rounded-xl border border-[#E7E2D6] bg-white text-[#0F1B2D] shadow-lg">
                  <p className="px-4 pt-2 text-[11px] font-semibold uppercase tracking-wider text-[#4A5260]">Materials</p>
                  {suggestions.map((s, i) => (
                    <button key={s.label}
                      onMouseDown={() => { setQuery(s.label); go(s.label, "search"); }}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left ${i === activeIndex ? "bg-[#E7E2D6]" : "hover:bg-[#F1EFE8]"}`}>
                      <span className="text-sm font-medium">{s.label}</span>
                      {s.materialFamily && <span className="text-xs text-[#4A5260]">{s.materialFamily}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:py-12">
        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#4A5260]">Real example</h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-[#E2DCCD] bg-white">
            <div className="flex items-center gap-4 bg-[#A32D2D] p-5 text-white">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[6px] border-[#F09595] text-center text-[11px] font-bold leading-tight">Fill is<br />plastic</div>
              <div>
                <p className="text-xl font-bold">It looks like cotton. The inside is plastic.</p>
                <p className="text-sm text-[#FCDADA]">Charter Club quilt set, sold at Macy&apos;s</p>
              </div>
            </div>
            <div className="grid gap-6 p-5 md:grid-cols-[1fr_1.2fr]">
              <div className="space-y-3 text-sm">
                <p className="font-semibold text-[#0F1B2D]">What each part is made of</p>
                <div>
                  <div className="flex justify-between"><span className="text-[#1F2328]">Shell</span><span className="font-semibold text-[#0F6E56]">100% cotton</span></div>
                  <div className="mt-1 h-3 rounded-full bg-[#1D9E75]" />
                </div>
                <div>
                  <div className="flex justify-between"><span className="text-[#1F2328]">Fill</span><span className="font-semibold text-[#141414]">100% polyester</span></div>
                  <div className="mt-1 h-3 rounded-full bg-[#2B2B2B]" />
                </div>
                <p className="flex flex-wrap gap-3 pt-1 text-xs text-[#4A5260]">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#1D9E75]" />Plant or natural</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2B2B2B]" />Fossil (oil and gas)</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-[#BA7517] bg-[#FAEEDA]" />Not disclosed</span>
                </p>
              </div>
              <div className="space-y-3">
                <p className="text-[#1F2328]">
                  You touch the cotton shell, but the fill is polyester made from oil and gas. BioLens reads every part of the label, so a cotton cover can&apos;t stand in for the whole product.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/results/${EXAMPLE_GTIN}?type=barcode&q=${EXAMPLE_GTIN}`} className="rounded-xl bg-[#0E7490] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0B5E75]">See the full result</Link>
                  <Link href="/beta/compare/cloudline-pile-towel" className="rounded-xl border-2 border-[#0E7490] px-4 py-2 text-sm font-bold text-[#0E7490] hover:bg-[#ECFEFF]">See how comparisons work</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          {[
            ["What it's made of", "Every part, with what the label says and what it leaves out.", "bg-[#0F6E56]"],
            ["What to buy instead", "Products that do the same job, at any store, with the tradeoff in plain words.", "bg-[#0E7490]"],
            ["What it costs over time", "Price per year of use, so a longer-lasting item isn't judged by sticker price alone.", "bg-[#0F1B2D]"],
          ].map(([t, b, bar]) => (
            <div key={t} className="overflow-hidden rounded-2xl border border-[#E2DCCD] bg-white">
              <div className={`h-2 ${bar}`} />
              <div className="p-5">
                <p className="text-lg font-bold text-[#0F1B2D]">{t}</p>
                <p className="mt-1 text-sm text-[#1F2328]">{b}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="max-w-2xl space-y-2 text-[#1F2328]">
          <h2 className="text-lg font-bold text-[#0F1B2D]">How BioLens decides</h2>
          <p>We read the label, the store listing and the maker&apos;s own statements, and say which is which. Where something isn&apos;t disclosed, we say so instead of guessing.</p>
          <p>Replacements must do the same job. They are ranked by how fully they disclose, then by how much fossil fiber they contain, then by price per year of use. A store connected to BioLens is ranked by the same rules and can lose.</p>
          <p>Every reason to switch counts the same here: family health, buying closer to home, things that last, knowing what you bought, less plastic, steadier prices.</p>
          {stats && (
            <div className="grid grid-cols-3 gap-3 pt-4">
              {[[stats.sourcedProducts, "products"], [stats.materials, "materials"], [stats.concernAssessments, "health assessments"]].map(([n, l]) => (
                <div key={l as string} className="rounded-xl bg-[#F1EFE8] p-3">
                  <p className="text-xl font-bold text-[#0F1B2D]">{(n as number).toLocaleString("en-US")}</p>
                  <p className="text-xs font-medium text-[#4A5260]">{l}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
      <LightFooter />
    </main>
  );
}
