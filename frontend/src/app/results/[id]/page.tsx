"use client";
import { use, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import LightFooter from "@/components/LightFooter";

// Results page in the beta design (see /beta and frontend/BETA_PROTOTYPE.md):
// warm light surface, ink identity, cyan actions, amber only for incomplete
// evidence. Missing data is never shown as a clean result.

// ─── Types ─────────────────────────────────────────────────────────────────────
type Klass = "bio" | "bridge" | "synthetic" | "unknown";
interface Material { name: string; classification: Klass; percentage?: number; healthScore?: number; confidence?: string | number; notes?: string; role?: string; oilBased?: boolean | null; unscored?: boolean; }
// Estimated dollars moved out of oil-based goods (linked store products only). Worked out by the API.
interface OilShift { isEstimate: true; label: string; usdMin: number; usdMax: number; currency: string; priceMin: number; priceMax: number; priceObservedAt: string | null; priceSource: string | null; ownOilPct: number; comparatorBasis: string; method: string; howWorkedOut: string; basis: string; }
interface PartMaterial { name: string; percentage: number | null; }
interface Part { component: string; label: string | null; disclosure: "disclosed" | "partial" | "missing"; evidenceType: string; shareNote: string | null; materials: PartMaterial[]; }
interface ExposurePathway { type: string; risk: "low" | "moderate" | "high"; notes?: string; }
interface HealthEffects { hazardSignal?: string; endocrineDisruption?: boolean | null; carcinogenicity?: boolean | null; leachateRisk?: boolean | null; exposurePathways?: ExposurePathway[]; chemicalFlags?: string[]; confidence?: string; evidenceAvailable?: boolean; notes?: string; }
interface LifecycleData { score: number; recyclable?: boolean | null; compostable?: boolean | null; landfillPersistenceYears?: number; microplasticRisk?: string; endOfLifePathway?: string; confidence?: string; }
interface Alternative { id: string; name: string; material?: string; petroloadImprovement: number; microplasticReduction?: number; lifecycleImprovement?: number; confidence?: string; }
interface CorporateData { brand?: string; brandOwner?: string; manufacturer?: string; distributor?: string; parentCompany?: string; confidence?: string; }
interface OriginData { madeIn?: string; shipsFrom?: string; soldBy?: string; manufacturer?: string; importer?: string; disclosureLevel?: string; confidence?: string; flags?: string[]; }
interface CapitalFlowData { tariffDrainPct: number; domesticRetentionPct: number; foreignLeakagePct: number; section301Applies: boolean; feocDisqualified: boolean; uflpaRisk: boolean; babaEligible: boolean; tariffRatePct: number; originCountry: string | null; domesticAlternativeTariffPct: number | null; atPrice?: { price: number; tariffDrain: number; domesticRetention: number; foreignLeakage: number }; confidence: string; }
interface PoliticalActivity { companyName: string; totalContributions: number; republicanPct: number; democratPct: number; otherPct: number; cycle: number; pacName: string; topRecipients: { name: string; party: string; amount: number }[]; confidence: string; }
interface ProductData { id: string; name: string; brand?: string; imageUrl?: string; barcode?: string; category?: string; petroloadIndex: number | null; petroloadLabel?: string; materials?: Material[]; parts?: Part[]; disclosure?: "full" | "partial" | "unsplit"; healthEffects?: HealthEffects; lifecycle?: LifecycleData; alternatives?: Alternative[]; corporate?: CorporateData; evidence?: { sources?: { title: string; type: string; year?: number; url?: string }[]; methodology?: string; lastUpdated?: string }; materialInsight?: { headline: string; body: string }; confidence?: string; capitalFlow?: CapitalFlowData; politicalActivity?: PoliticalActivity; certifications?: string[]; price?: number; oilShift?: OilShift; }

// ─── Helpers ───────────────────────────────────────────────────────────────────
function safeStr(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    return String(o.code || o.label || o.name || o.id || JSON.stringify(v));
  }
  return String(v);
}
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function isUS(country?: string | null) {
  if (!country) return false;
  const s = country.trim().toLowerCase().replace(/^made in\s+/, "").replace(/[.\s]+$/, "");
  return ["us", "usa", "u.s.", "u.s.a", "united states", "united states of america", "the usa"].includes(s);
}
// The API sends ISO codes ("CN") or free text ("Made in USA."). Show a name.
function countryName(raw: string): string {
  const s = raw.trim().replace(/^made in\s+/i, "").replace(/[.\s]+$/, "");
  if (/^[A-Za-z]{2}$/.test(s)) {
    try { return new Intl.DisplayNames(["en"], { type: "region" }).of(s.toUpperCase()) || s; } catch { return s; }
  }
  return s;
}
function healthHasDetail(h?: HealthEffects): boolean {
  if (!h) return false;
  const anyBool = [h.endocrineDisruption, h.carcinogenicity, h.leachateRisk].some(v => v !== null && v !== undefined);
  return anyBool || !!h.exposurePathways?.length || !!h.chemicalFlags?.length;
}
function lifecycleHasDetail(l?: LifecycleData): boolean {
  if (!l) return false;
  return l.score > 0 || (l.recyclable ?? null) !== null || (l.compostable ?? null) !== null
    || !!l.landfillPersistenceYears || !!l.microplasticRisk || !!l.endOfLifePathway;
}
const isPackaging = (m: Material) => safeStr(m.role).toLowerCase().startsWith("packaging");

// Source of a material, in plain words. Same palette as /beta.
const SOURCE: Record<Klass, { label: string; cls: string }> = {
  bio: { label: "Plant or natural", cls: "bg-[#0F6E56] text-white" },
  bridge: { label: "Natural, chemically processed", cls: "bg-[#B8441A] text-white" },
  synthetic: { label: "Fossil (oil and gas)", cls: "bg-[#2B2B2B] text-white" },
  unknown: { label: "Not classified", cls: "bg-[#D3D1C7] text-[#2C2C2A]" },
};
// Bar colors: one meaning each. Amber is kept for "not disclosed".
const BAR: Record<Klass, string> = { bio: "#1D9E75", bridge: "#D85A30", synthetic: "#2B2B2B", unknown: "#B4B2A9" };
// Dirtiness scale for the verdict: green (plant) to red (mostly fossil) to
// black (nearly all oil and gas). Missing info is gray with an amber dashed
// ring, so it never reads as a score.
const VERDICT: Record<string, { bg: string; ring: string; sub: string }> = {
  "bio-based": { bg: "bg-[#0F6E56]", ring: "border-[#5DCAA5]", sub: "text-[#C6F0E0]" },
  bridge: { bg: "bg-[#B8441A]", ring: "border-[#F5A27F]", sub: "text-[#FDE2D6]" },
  synthetic: { bg: "bg-[#A32D2D]", ring: "border-[#F09595]", sub: "text-[#FCDADA]" },
  petrochemical: { bg: "bg-[#141414]", ring: "border-[#E24B4A]", sub: "text-[#D3D1C7]" },
  incomplete: { bg: "bg-[#3D3A35]", ring: "border-dashed border-[#EF9F27]", sub: "text-[#FAC775]" },
  none: { bg: "bg-[#3D3A35]", ring: "border-[#888780]", sub: "text-[#D3D1C7]" },
};
const SCALE = "linear-gradient(90deg, #1D9E75 0%, #1D9E75 15%, #D85A30 40%, #C62828 65%, #141414 90%)";

// Score bar: fills to the score; the fill shows the part of the
// green-red-black scale the product has reached.
function ScoreBar({ score }: { score: number }) {
  const pct = Math.max(2, Math.min(100, score));
  return (
    <div>
      <div className="relative h-4 rounded-full bg-[#E7E2D6]" role="img" aria-label={`Score ${score} of 100 on a scale from plant-based to all oil and gas`}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundImage: SCALE, backgroundSize: `${10000 / pct}% 100%` }} />
        <div className="absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-[#0F1B2D] shadow" style={{ left: `${pct}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs font-medium text-[#4A5260]">
        <span>Plant-based</span><span>Mixed</span><span>All oil and gas</span>
      </div>
    </div>
  );
}

// One bar per part: segments by share, colored by source. Equal widths when
// shares aren't given (the row says so). Amber dashed when nothing is disclosed.
function PartBar({ items }: { items: { klass: Klass; pct: number | null }[] }) {
  if (!items.length) return <div className="h-3 rounded-full border-2 border-dashed border-[#BA7517] bg-[#FAEEDA]" aria-label="Not disclosed" />;
  const known = items.every(i => typeof i.pct === "number" && i.pct! > 0);
  const total = known ? items.reduce((a, i) => a + (i.pct || 0), 0) : items.length;
  return (
    <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-[#F1EFE8]">
      {items.map((i, k) => <div key={k} style={{ width: `${((known ? i.pct! : 1) / total) * 100}%`, background: BAR[i.klass] }} />)}
    </div>
  );
}
const BAND: Record<string, string> = {
  "bio-based": "Bio-based", bridge: "Bridge", synthetic: "Synthetic", petrochemical: "Petrochemical",
};
function bandFor(score: number) {
  return score <= 20 ? "bio-based" : score <= 50 ? "bridge" : score <= 80 ? "synthetic" : "petrochemical";
}
const EVIDENCE_LABEL: Record<string, string> = {
  retailer_listing: "Store listing", label_extracted: "On the label", brand_disclosed: "Maker says",
  manual_review: "Checked by a person", category_inference: "BioLens estimate", ai_candidate: "BioLens estimate", unknown: "Source not recorded",
};
const CONFIDENCE_LABEL: Record<string, string> = {
  verified: "Confirmed", "regulatory-backed": "Regulator data", "supplier-disclosed": "Maker says",
  inferred: "Worked out from materials", estimated: "BioLens estimate", mixed: "Mixed evidence", limited: "Very little data", unknown: "Source not recorded",
};

// Oil-based: scored as fossil, or marked oil-based on the material record.
const isOil = (m?: Material) => !!m && (m.classification === "synthetic" || m.oilBased === true);
// Source not known: not oil, no score that places it, and not marked as grown.
const isUnknownSource = (m?: Material) => !m || (!isOil(m) && m.classification === "unknown" && m.oilBased !== false);
// "Plastic" only when every oil-based material is scored as fossil; a material
// known only from its record (silicone, mineral oil) may not be a plastic.
const oilWords = (ms: Material[]) =>
  ms.length && ms.every(m => m.classification === "synthetic" && !m.unscored) ? "plastic made from oil and gas" : "made from oil and gas";
const share = (n: number) => (n > 0 && n < 1 ? "Less than 1%" : `About ${Math.min(100, Math.round(n))}%`);
const notYet = (ms: Material[]) => (ms.length === 1 ? `${ms[0].name} isn't classified yet` : `${ms.length} of the materials aren't classified yet`);

// One sentence a shopper can repeat. Built only from what we have. It never
// says "no oil" while a listed material is oil-based or its source is unknown.
function implication(p: ProductData, materials: Material[]): string {
  const missing = (p.parts || []).filter(x => x.disclosure !== "disclosed");
  if (p.disclosure === "partial" && missing.length) {
    const what = missing.map(x => (x.label || x.component).toLowerCase()).join(" and ");
    return `The listing leaves out what the ${what} is made of, so we can't say what this is fully made of.`;
  }
  if (!materials.length) return "We don't have this product's materials yet. A missing answer is not a clean result.";
  const oil = materials.filter(isOil);
  const unknown = materials.filter(isUnknownSource);
  const words = oilWords(oil);

  if (p.parts?.length) {
    const partWords = words === "made from oil and gas" ? "material made from oil and gas" : words;
    const find = (name: string) => materials.find(mm => mm.name === name);
    const partName = (x: Part) => (x.label || x.component).toLowerCase();
    const names = (xs: Part[]) => xs.map(partName).join(" and ");
    const oilParts = p.parts.filter(x => x.materials.some(m => isOil(find(m.name))));
    const unknownParts = p.parts.filter(x => !oilParts.includes(x) && x.materials.some(m => isUnknownSource(find(m.name))));
    const unknownLine = unknownParts.length
      ? `the material in the ${names(unknownParts)} isn't classified yet`
      : "";
    if (!oilParts.length) {
      if (unknownParts.length) return `No part is documented as made from oil and gas, but ${unknownLine}, so we can't say it's free of oil and gas.`;
      return "No part is documented as made from oil and gas.";
    }
    if (oilParts.length === p.parts.length) return `Every part contains ${partWords}.`;
    const verb = `contain${oilParts.length === 1 ? "s" : ""}`;
    if (unknownParts.length) return `The ${names(oilParts)} ${verb} ${partWords}, and ${unknownLine}.`;
    return `The ${names(oilParts)} ${verb} ${partWords}; the rest does not.`;
  }

  const withPct = materials.filter(m => typeof m.percentage === "number" && m.percentage! > 0);
  const total = withPct.reduce((a, m) => a + (m.percentage || 0), 0);
  // Amounts can be used only when they add up and every oil-based or
  // unclassified material has one.
  const amountsCover = total >= 95 && total <= 105 && [...oil, ...unknown].every(m => withPct.includes(m));
  if (amountsCover) {
    const oilPct = oil.reduce((a, m) => a + (m.percentage || 0), 0);
    const unkPct = unknown.reduce((a, m) => a + (m.percentage || 0), 0);
    if (!oil.length && !unknown.length) return "None of the listed materials is plastic made from oil and gas.";
    if (!oil.length) {
      const what = unknown.length === 1 ? `is ${unknown[0].name}, which isn't classified yet` : "is in materials that aren't classified yet";
      return `${share(unkPct)} of it ${what}, so we can't say it's free of oil and gas.`;
    }
    const rest = unknown.length ? ` ${share(unkPct)} more isn't classified yet.` : "";
    return `${share(oilPct)} of it is ${words}.${rest}`;
  }

  const amounts = !withPct.length
    ? " Amounts are not disclosed."
    : withPct.length < materials.length ? " Not every amount is disclosed." : " The listed amounts don't add up to 100%.";
  if (!oil.length && !unknown.length) return `None of the listed materials is made from oil and gas.${amounts}`;
  if (!oil.length) return `None of the listed materials is marked as made from oil and gas, but ${notYet(unknown)}, so we can't say it's free of oil and gas.${amounts}`;
  const n = oil.length;
  const rest = unknown.length ? ` ${notYet(unknown).replace(/^./, c => c.toUpperCase())}.` : "";
  return `${n} of ${materials.length} listed materials ${n === 1 ? "is" : "are"} made from oil and gas.${rest}${amounts}`;
}

// Estimated dollars moved out of oil-based goods. Shown only when the API
// sends a figure; never shown as zero.
function OilShiftCard({ o }: { o: OilShift }) {
  const when = o.priceObservedAt ? new Date(o.priceObservedAt) : null;
  const date = when && !isNaN(when.getTime()) ? when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;
  const amount = o.usdMin === o.usdMax ? `$${o.usdMin.toFixed(2)}` : `$${o.usdMin.toFixed(2)} to $${o.usdMax.toFixed(2)}`;
  return (
    <div className="rounded-2xl border-2 border-[#0F6E56] bg-[#E9F6F0] p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-[#0F6E56] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">Estimate</span>
        <p className="text-sm font-semibold text-[#0F4F3F]">Dollars moved out of oil-based goods</p>
      </div>
      <p className="mt-2 font-manrope text-4xl font-bold tracking-tight text-[#0F1B2D] sm:text-5xl">est. {amount}</p>
      <p className="mt-1 text-sm text-[#1F2328]">{o.howWorkedOut}</p>
      <p className="mt-2 text-xs text-[#4A5260]">
        {o.basis}{date ? ` Store price as of ${date}.` : ""} Method {o.method}.
      </p>
    </div>
  );
}

// ─── Small components ─────────────────────────────────────────────────────────
function Pill({ children, cls }: { children: React.ReactNode; cls: string }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}
function Chip({ children, warn = false }: { children: React.ReactNode; warn?: boolean }) {
  return <span className={`inline-flex rounded border px-1.5 py-0.5 text-[11px] ${warn ? "border-[#E8B64C] bg-[#FFF4D6] text-[#6B4E00]" : "border-[#C9D3DC] text-[#33414F]"}`}>{children}</span>;
}
function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-[#E7E2D6] bg-white ${className}`}>{children}</div>;
}
function Layer({ id, title, summary, open = false, children }: { id?: string; title: string; summary: React.ReactNode; open?: boolean; children: React.ReactNode }) {
  return (
    <details id={id} open={open} className="group rounded-xl border border-[#E7E2D6] bg-white scroll-mt-20">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0">
          <p className="font-semibold text-[#0F1B2D]">{title}</p>
          <div className="text-sm text-[#5B6270]">{summary}</div>
        </div>
        <span className="text-[#0E7490] transition group-open:rotate-180" aria-hidden>▾</span>
      </summary>
      <div className="border-t border-[#EFEBE1] px-4 py-4">{children}</div>
    </details>
  );
}
function Row({ k, v, warn }: { k: string; v: React.ReactNode; warn?: boolean }) {
  return (
    <div className="flex gap-3 py-1.5 text-sm">
      <span className="w-32 shrink-0 text-[#5B6270]">{k}</span>
      <span className={warn ? "text-[#7A5200]" : "text-[#1F2328]"}>{v}</span>
    </div>
  );
}
const YesNo = (v?: boolean | null) => (v === null || v === undefined ? "Not known" : v ? "Yes" : "No");

// ─── Main results content ─────────────────────────────────────────────────────
function ResultsContent({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const inputType = searchParams.get("type") || "search";
  const value = searchParams.get("value") || searchParams.get("q") || decodeURIComponent(id);

  const [product, setProduct] = useState<ProductData | null>(null);
  const [origin, setOrigin] = useState<OriginData | null>(null);
  const [flags, setFlags] = useState<string[]>([]);
  const [stage, setStage] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    setStage("loading"); setError(""); setProduct(null); setOrigin(null); setFlags([]);
    fetch("/api/intake", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inputType, value }) })
      .then(r => r.json())
      .then(data => {
        if (!data.success) { setError(data.error || "Analysis failed"); setStage("error"); return; }
        const p = data.product || {};
        if (typeof p.petroloadIndex !== "number" || !Number.isFinite(p.petroloadIndex)) p.petroloadIndex = null;
        setProduct(p);
        setOrigin(data.origin || null);
        const raw = Array.isArray(data.flags) ? data.flags : [];
        setFlags(raw.map((f: unknown) => safeStr(f)).filter(Boolean));
        setStage("ready");
      })
      .catch(err => { console.error("BioLens intake error:", err); setError("Connection error. Check your connection and try again."); setStage("error"); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (stage === "loading") return (
    <Shell>
      <div className="py-24 text-center" role="status">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-[#0E7490] border-t-transparent" />
        <p className="mt-4 font-semibold text-[#0F1B2D]">Reading the label…</p>
        <p className="text-sm text-[#5B6270]">Materials, origin, and what it means</p>
      </div>
    </Shell>
  );

  if (stage === "error" || !product) return (
    <Shell>
      <div className="mx-auto max-w-sm py-24 text-center space-y-4">
        <p className="text-lg font-semibold text-[#0F1B2D]">{error || "We couldn't read this product."}</p>
        <Link href="/" className="inline-block rounded-lg border border-[#0E7490] px-4 py-2 text-sm font-semibold text-[#0E7490] hover:bg-[#E6F3F6]">Try another product</Link>
      </div>
    </Shell>
  );

  // ── Derived data ────────────────────────────────────────────────────────
  const score = product.petroloadIndex;
  const scored = typeof score === "number";
  // Only claim a rating is sourced when the page can list the source.
  const sourceCount = product.evidence?.sources?.length ?? 0;
  const brand = safeStr(product.brand) || safeStr(product.corporate?.brand);
  const rawName = safeStr(product.name);
  const nameIsCode = !rawName || /^\d{8,14}$/.test(rawName);
  const title = nameIsCode ? (brand ? `${brand} product` : "Product") : rawName;
  const code = safeStr(product.barcode) || (nameIsCode ? rawName : "");

  const materials = product.materials || [];
  const contents = materials.filter(m => !isPackaging(m));
  const packaging = materials.filter(isPackaging);
  const parts = product.parts || [];
  const classOf = (name: string): Klass => materials.find(m => m.name === name)?.classification || "unknown";

  const h = product.healthEffects;
  const healthAssessed = healthHasDetail(h);
  const cf = product.capitalFlow;
  const originCountry = countryName(cf?.originCountry || safeStr(origin?.madeIn) || "");
  const domestic = isUS(originCountry);
  const imported = !!originCountry && !domestic;
  const tradeFlags = imported && cf ? [
    cf.section301Applies && "Section 301 tariff",
    cf.feocDisqualified && "Foreign entity of concern",
    cf.uflpaRisk && "Forced-labor import risk (UFLPA)",
  ].filter(Boolean) as string[] : [];
  const lc = product.lifecycle;
  const lifecycleKnown = lifecycleHasDetail(lc);

  const incomplete = product.disclosure === "partial" || !contents.length;
  const alts = product.alternatives || [];
  const term = safeStr(product.category) || (nameIsCode ? brand : rawName);
  const saneHref = `https://sanegoods.com/search?type=product&q=${encodeURIComponent(term)}&utm_source=biolens&utm_medium=referral&utm_campaign=alternatives`;
  const conf = safeStr(product.confidence).toLowerCase();
  const otherFlags = flags.filter(f => !/feoc|uflpa|301|origin_not_disclosed/i.test(f));

  return (
    <Shell breadcrumb={title}>
      <div className="space-y-6">
        <Link href="/" className="text-sm text-[#0E7490]">← Search</Link>

        <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
          {/* Identity, implication, status */}
          <section className="space-y-4">
            <div className="flex items-center gap-4">
              {product.imageUrl && /^https:\/\//.test(product.imageUrl) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.imageUrl} alt="" referrerPolicy="no-referrer" className="h-20 w-20 shrink-0 rounded-xl border border-[#E2DCCD] bg-white object-contain" onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
              )}
              <div className="min-w-0">
                {product.category && <p className="text-sm font-medium text-[#4A5260]">{safeStr(product.category)}</p>}
                <h1 className="font-manrope text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1B2D]">{title}</h1>
                <p className="text-sm text-[#4A5260]">
                  {[brand && !title.startsWith(brand) ? brand : "", typeof product.price === "number" && product.price > 0 ? `$${product.price.toFixed(2)}` : "", code].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
            {(() => {
              const v = VERDICT[incomplete ? "incomplete" : scored ? bandFor(score) : "none"];
              return (
                <div className={`flex items-center gap-4 rounded-2xl p-4 text-white sm:p-5 ${v.bg}`}>
                  <div className={`flex h-[4.5rem] w-[4.5rem] shrink-0 flex-col items-center justify-center rounded-full border-[6px] ${v.ring} text-center leading-tight`}>
                    {scored && !incomplete
                      ? <><span className="text-xl font-bold">{score}</span><span className="text-[10px]">of 100</span></>
                      : <span className="text-[11px] font-bold">{incomplete ? "Missing info" : "Not scored"}</span>}
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-bold leading-snug sm:text-xl">{implication(product, contents)}</p>
                    <p className={`mt-0.5 text-sm font-medium ${v.sub}`}>
                      {incomplete
                        ? (contents.length ? "Partly disclosed, so no band is given" : "Materials not on record")
                        : scored ? `Material band: ${BAND[bandFor(score)]}${product.disclosure === "full" ? " · every part disclosed" : ""}` : "Not scored"}
                    </p>
                  </div>
                </div>
              );
            })()}
            {product.oilShift && <OilShiftCard o={product.oilShift} />}
            {scored && !incomplete && <ScoreBar score={score} />}
            {scored && <p className="text-xs text-[#5B6270]">{sourceCount > 0 ? "Every BioLens rating is dated, sourced and kept on the record." : "Not yet sourced. This score is a BioLens estimate until its sources are reviewed."} <Link href="/methodology" className="text-[#0E7490] underline underline-offset-2">How we score</Link></p>}
            {conf && <div><Chip>{CONFIDENCE_LABEL[conf] || cap(conf)}</Chip></div>}
            {incomplete && (
              <div className="rounded-lg border border-[#E8B64C] bg-[#FFF8E6] px-4 py-3 text-sm text-[#5C4300]">
                <p className="font-semibold">Incomplete disclosure</p>
                <p className="mt-0.5">
                  {contents.length
                    ? "Part of this product isn't on the label or listing. We show what's missing instead of filling it in."
                    : "We don't have a material list for this product yet. We won't guess from similar products."}
                </p>
              </div>
            )}
            {product.certifications && product.certifications.length > 0 && (
              <p className="text-sm text-[#4A5260]">
                Claims on the listing: {product.certifications.join(", ")}. Certifications usually cover how something was made, not what the fibers do after use.
              </p>
            )}
          </section>

          {/* Replacements */}
          <aside>
            <Card className="p-4 space-y-3">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#5B6270]">Replacements</p>
              {alts.length ? (
                <ul className="space-y-2.5">
                  {alts.slice(0, 3).map((a, i) => (
                    <li key={a.id || i}>
                      <p className="font-semibold text-[#0F1B2D]">{safeStr(a.name)}</p>
                      <p className="text-sm text-[#5B6270]">
                        {[a.material && safeStr(a.material), a.petroloadImprovement > 0 && `${a.petroloadImprovement} points lower material band`].filter(Boolean).join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#4A5260]">
                  No side-by-side comparison for this product yet. We add them as we document products that do the same job.
                </p>
              )}
              <a href={saneHref} target="_blank" rel="noopener" className="flex w-full items-center justify-center rounded-lg border border-[#0E7490] px-4 py-2.5 text-sm font-semibold text-[#0E7490] hover:bg-[#E6F3F6]">
                Search Sane Goods
              </a>
              <p className="text-xs text-[#5B6270]">Sane Goods is connected to BioLens. It is ranked by the same rules and can lose to products sold elsewhere.</p>
              <Link href="/beta" className="block text-xs text-[#0E7490] underline underline-offset-2">See how comparisons work</Link>
            </Card>
          </aside>
        </div>

        {/* Layers */}
        <section className="space-y-3">
          <Layer id="materials" title="What it's made of" open
            summary={parts.length ? `${parts.length} parts` : contents.length ? `${contents.length} material${contents.length === 1 ? "" : "s"}${packaging.length ? ` plus ${packaging.length} packaging` : ""}` : <span className="text-[#7A5200]">Not on record</span>}>
            {parts.length > 0 ? (
              <div className="divide-y divide-[#EFEBE1]">
                {parts.map(pt => (
                  <div key={pt.component} className={`grid gap-1 py-3 sm:grid-cols-[10rem_1fr] sm:gap-4 text-sm ${pt.disclosure !== "disclosed" ? "bg-[#FFF8E6] -mx-3 px-3 rounded" : ""}`}>
                    <div className="font-medium text-[#1F2328]">{cap(safeStr(pt.label || pt.component.replace(/_/g, " ")))}</div>
                    <div className="space-y-1.5">
                      <PartBar items={pt.disclosure === "missing" ? [] : pt.materials.map(m => ({ klass: classOf(m.name), pct: m.percentage }))} />
                      {pt.materials.length ? pt.materials.map((m, i) => (
                        <div key={i} className="flex flex-wrap items-center gap-2">
                          <a href={`/materials/${encodeURIComponent(m.name)}`} className="font-medium text-[#0F1B2D] hover:text-[#0E7490]">{m.name}</a>
                          {m.percentage !== null && <span className="text-[#5B6270]">{Math.round(m.percentage)}%</span>}
                          <Pill cls={SOURCE[classOf(m.name)].cls}>{SOURCE[classOf(m.name)].label}</Pill>
                        </div>
                      )) : <span className="text-[#7A5200]">Not disclosed</span>}
                      <div className="flex flex-wrap items-center gap-2">
                        <Chip warn={pt.disclosure !== "disclosed"}>{pt.disclosure === "disclosed" ? EVIDENCE_LABEL[pt.evidenceType] || "Source not recorded" : "Not fully disclosed"}</Chip>
                        {pt.shareNote && <span className="text-xs text-[#5B6270]">{cap(pt.shareNote)}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : contents.length > 0 ? (
              <div className="divide-y divide-[#EFEBE1]">
                <div className="pb-3"><PartBar items={contents.map(m => ({ klass: m.classification || "unknown", pct: typeof m.percentage === "number" ? m.percentage : null }))} /></div>
                {contents.map((m, i) => (
                  <div key={i} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <a href={`/materials/${encodeURIComponent(safeStr(m.name))}`} className="font-medium text-[#0F1B2D] hover:text-[#0E7490]">{safeStr(m.name)}</a>
                    <span className="flex items-center gap-2">
                      {typeof m.percentage === "number" && m.percentage > 0 && <span className="text-[#5B6270]">{m.percentage}%</span>}
                      <Pill cls={SOURCE[m.classification || "unknown"].cls}>{(m.classification || "unknown") === "unknown" && m.oilBased === false ? "Grown, not yet scored" : SOURCE[m.classification || "unknown"].label}</Pill>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#4A5260]">No material list yet. If you have the product, the label photo is the fastest way to add it.</p>
            )}
            {packaging.length > 0 && (
              <p className="mt-3 text-sm text-[#5B6270]">Packaging (not the product itself): {packaging.map(m => safeStr(m.name)).join(", ")}</p>
            )}
            <p className="mt-3 text-xs text-[#5B6270]">The material band summarizes composition. It is not a safety rating, and it is withheld when any part is undisclosed.</p>
          </Layer>

          <Layer id="origin" title="Where it comes from"
            summary={originCountry ? (domestic ? "Made in the USA" : `Made in ${originCountry}`) : <span className="text-[#7A5200]">Not disclosed</span>}>
            {!originCountry ? (
              <p className="text-sm text-[#4A5260]">The seller doesn&apos;t say where this was made, so we can&apos;t show tariff exposure or how much of the price stays in the U.S.</p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <Row k="Made in" v={domestic ? "USA" : originCountry} />
                  {safeStr(origin?.shipsFrom) && <Row k="Ships from" v={safeStr(origin?.shipsFrom)} />}
                  {safeStr(origin?.soldBy) && <Row k="Sold by" v={safeStr(origin?.soldBy)} />}
                  {safeStr(origin?.manufacturer) && <Row k="Manufacturer" v={safeStr(origin?.manufacturer)} />}
                  {safeStr(origin?.importer) && <Row k="Importer" v={safeStr(origin?.importer)} />}
                  <p className="mt-2 text-xs text-[#5B6270]">&quot;Made in&quot; covers the last step only. Where the fiber was grown and processed is often somewhere else.</p>
                </div>
                {cf && imported && (
                  <div className="space-y-3 text-sm">
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-[#5B6270]">
                        <span>Stays in the U.S. {cf.domesticRetentionPct.toFixed(0)}%</span>
                        <span>Leaves the U.S. {cf.foreignLeakagePct.toFixed(0)}%</span>
                      </div>
                      <div className="flex h-2.5 overflow-hidden rounded-full bg-[#EFEBE1]">
                        <div className="h-full bg-[#0E7490]" style={{ width: `${cf.domesticRetentionPct}%` }} />
                      </div>
                    </div>
                    <Row k="Tariff rate" v={`${cf.tariffRatePct.toFixed(1)}%`} />
                    {cf.atPrice && <Row k={`At $${cf.atPrice.price.toFixed(2)}`} v={`$${cf.atPrice.tariffDrain.toFixed(2)} tariff, $${cf.atPrice.domesticRetention.toFixed(2)} stays, $${cf.atPrice.foreignLeakage.toFixed(2)} leaves`} />}
                    {tradeFlags.length > 0 && <div className="flex flex-wrap gap-1.5">{tradeFlags.map(f => <Chip key={f} warn>{f}</Chip>)}</div>}
                    <Chip>{CONFIDENCE_LABEL[safeStr(cf.confidence).toLowerCase()] || "BioLens estimate"}</Chip>
                  </div>
                )}
              </div>
            )}
          </Layer>

          <Layer id="health" title="Health: hazard and exposure"
            summary={healthAssessed ? `${h?.chemicalFlags?.length || 0} hazard flag${h?.chemicalFlags?.length === 1 ? "" : "s"}, ${h?.exposurePathways?.length || 0} exposure route${h?.exposurePathways?.length === 1 ? "" : "s"}` : "Not yet assessed"}>
            {!healthAssessed ? (
              <p className="text-sm text-[#4A5260]">We haven&apos;t assessed this product&apos;s chemistry yet. That is not the same as finding nothing.</p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 text-sm">
                <div>
                  <p className="font-medium text-[#0F1B2D]">Hazard: what the materials can do</p>
                  {h?.notes && <p className="mt-1 text-[#4A5260]">{safeStr(h.notes)}</p>}
                  <Row k="Hormone disruption" v={YesNo(h?.endocrineDisruption)} />
                  <Row k="Cancer concern" v={YesNo(h?.carcinogenicity)} />
                  <Row k="Leaching" v={YesNo(h?.leachateRisk)} />
                  {!!h?.chemicalFlags?.length && <div className="mt-2 flex flex-wrap gap-1.5">{h.chemicalFlags.map((f, i) => <Chip key={i}>{safeStr(f)}</Chip>)}</div>}
                </div>
                <div>
                  <p className="font-medium text-[#0F1B2D]">Exposure: whether it reaches you</p>
                  {h?.exposurePathways?.length ? h.exposurePathways.map((ep, i) => (
                    <Row key={i} k={cap(safeStr(ep.type))} v={<>{cap(safeStr(ep.risk))} {ep.notes && <span className="text-[#5B6270]">· {safeStr(ep.notes)}</span>}</>} />
                  )) : <p className="mt-1 text-[#7A5200]">Exposure routes not assessed</p>}
                  {h?.confidence && <div className="mt-2"><Chip>{CONFIDENCE_LABEL[safeStr(h.confidence).toLowerCase()] || cap(safeStr(h.confidence))}</Chip></div>}
                </div>
              </div>
            )}
          </Layer>

          <Layer id="lifecycle" title="After use"
            summary={!lifecycleKnown ? "Not yet assessed" : lc!.compostable ? "Compostable" : lc!.recyclable ? "Recyclable" : safeStr(lc!.endOfLifePathway) || "Landfill"}>
            {!lifecycleKnown ? (
              <p className="text-sm text-[#4A5260]">We haven&apos;t assessed what happens to this product after use yet.</p>
            ) : (
              <div className="grid gap-x-6 sm:grid-cols-2">
                <div>
                  <Row k="Recyclable" v={YesNo(lc!.recyclable)} />
                  <Row k="Compostable" v={YesNo(lc!.compostable)} />
                </div>
                <div>
                  {safeStr(lc!.endOfLifePathway) && <Row k="Usual path" v={safeStr(lc!.endOfLifePathway)} />}
                  {!!lc!.landfillPersistenceYears && <Row k="In landfill" v={`About ${lc!.landfillPersistenceYears.toLocaleString()} years`} />}
                  {safeStr(lc!.microplasticRisk) && <Row k="Sheds microplastics" v={cap(safeStr(lc!.microplasticRisk))} />}
                </div>
              </div>
            )}
          </Layer>

          {product.politicalActivity && (() => {
            const pa = product.politicalActivity;
            return (
              <Layer id="political" title="Company political giving" summary={`${pa.companyName}, ${pa.cycle} cycle`}>
                <div className="space-y-3 text-sm">
                  <p className="text-[#4A5260]">{pa.pacName}: ${pa.totalContributions.toLocaleString()} in federal contributions. Shown for transparency, not as a reason to buy or avoid.</p>
                  <Row k="Republican" v={`${pa.republicanPct}%`} />
                  <Row k="Democrat" v={`${pa.democratPct}%`} />
                  {pa.otherPct > 0 && <Row k="Other" v={`${pa.otherPct}%`} />}
                  <p className="text-xs text-[#5B6270]">Source: FEC public filings.</p>
                </div>
              </Layer>
            );
          })()}

          <Layer id="sources" title="Sources"
            summary={sourceCount > 0 ? `${sourceCount} source${sourceCount === 1 ? "" : "s"}${product.evidence?.lastUpdated ? `, updated ${product.evidence.lastUpdated}` : ""}` : "Not yet sourced"}>
            {sourceCount === 0 && <p className="text-sm text-[#4A5260]">No reviewed source is attached to this result yet. We will list each source here once it has been checked.</p>}
            <ul className="space-y-2 text-sm">
              {product.evidence?.sources?.map((s, i) => (
                <li key={i} className="flex flex-wrap items-start justify-between gap-2">
                  <span>
                    {s.url ? <a href={s.url} target="_blank" rel="noopener" className="font-medium text-[#0E7490] underline underline-offset-2">{safeStr(s.title)}</a> : <span className="font-medium">{safeStr(s.title)}</span>}
                    {s.year && <span className="text-[#5B6270]"> · {s.year}</span>}
                  </span>
                  <Chip>{cap(safeStr(s.type))}</Chip>
                </li>
              ))}
            </ul>
            {product.evidence?.methodology && <p className="mt-3 text-sm text-[#4A5260]">{product.evidence.methodology}</p>}
            {otherFlags.length > 0 && <p className="mt-3 text-xs text-[#5B6270]">Flags: {otherFlags.map(f => f.replace(/[-_]/g, " ").toLowerCase()).join(", ")}</p>}
            <p className="mt-3 text-xs text-[#5B6270]">Scores are educational estimates, made with a published method. {sourceCount > 0 ? "Each one keeps its source and date, and past versions are never overwritten." : "Past versions are never overwritten."} <Link href="/methodology" className="text-[#0E7490] underline underline-offset-2">How we score</Link></p>
          </Layer>
        </section>
      </div>
    </Shell>
  );
}

function Shell({ children, breadcrumb }: { children: React.ReactNode; breadcrumb?: string }) {
  return (
    <main className="min-h-screen bg-[#FAF8F3] text-[#1F2328]">
      <Nav breadcrumb={breadcrumb} />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">{children}</div>
      <LightFooter />
    </main>
  );
}

export default function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<Shell><div className="py-24 text-center text-sm text-[#5B6270]">Loading…</div></Shell>}>
      <ResultsContent id={id} />
    </Suspense>
  );
}
