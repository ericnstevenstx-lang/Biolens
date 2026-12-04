"use client";
import { use, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";

// ─── Types ─────────────────────────────────────────────────────────────────────
interface Material { name: string; classification: "bio"|"bridge"|"synthetic"|"unknown"; percentage?: number; healthScore?: number; confidence?: string|number; notes?: string; role?: string; }
interface ExposurePathway { type: string; risk: "low"|"moderate"|"high"; notes?: string; }
interface HealthEffects { hazardSignal?: string; endocrineDisruption?: boolean|null; carcinogenicity?: boolean|null; leachateRisk?: boolean|null; exposurePathways?: ExposurePathway[]; chemicalFlags?: string[]; confidence?: string; evidenceAvailable?: boolean; notes?: string; }
interface LifecycleData { score: number; recyclable?: boolean|null; compostable?: boolean|null; landfillPersistenceYears?: number; microplasticRisk?: string; endOfLifePathway?: string; confidence?: string; }
interface Alternative { id: string; name: string; material?: string; petroloadImprovement: number; microplasticReduction?: number; lifecycleImprovement?: number; confidence?: string; }
interface CorporateData { brand?: string; brandOwner?: string; manufacturer?: string; distributor?: string; parentCompany?: string; confidence?: string; }
interface ImpactDelta { petroloadReduction?: number; microplasticReduction?: number; lifecycleImprovement?: number; estimatedJobsSupported?: number; confidence?: string; available?: boolean; }
interface OriginData { madeIn?: string; shipsFrom?: string; soldBy?: string; manufacturer?: string; importer?: string; disclosureLevel?: string; confidence?: string; flags?: string[]; }
interface CapitalFlowData { tariffDrainPct: number; domesticRetentionPct: number; foreignLeakagePct: number; section301Applies: boolean; feocDisqualified: boolean; uflpaRisk: boolean; babaEligible: boolean; tariffRatePct: number; originCountry: string|null; domesticAlternativeTariffPct: number|null; atPrice?: { price: number; tariffDrain: number; domesticRetention: number; foreignLeakage: number }; confidence: string; }
interface PoliticalActivity { companyName: string; totalContributions: number; republicanPct: number; democratPct: number; otherPct: number; cycle: number; pacName: string; topRecipients: { name: string; party: string; amount: number }[]; confidence: string; }
interface ProductData { id: string; name: string; brand?: string; imageUrl?: string; barcode?: string; category?: string; petroloadIndex: number|null; petroloadLabel?: string; materials?: Material[]; healthEffects?: HealthEffects; lifecycle?: LifecycleData; alternatives?: Alternative[]; corporate?: CorporateData; evidence?: { sources?: { title: string; type: string; year?: number; url?: string }[]; methodology?: string; lastUpdated?: string }; materialInsight?: { headline: string; body: string }; confidence?: string; impactDelta?: ImpactDelta; capitalFlow?: CapitalFlowData; politicalActivity?: PoliticalActivity; certifications?: string[]; price?: number; }
// petroloadIndex may be null: missing data must never read as a clean score.

// ─── Helpers ───────────────────────────────────────────────────────────────────
function safeStr(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") {
    const obj = v as Record<string, unknown>;
    return String(obj.code || obj.label || obj.name || obj.id || JSON.stringify(v));
  }
  return String(v);
}

const FONT = { fontFamily: "var(--font-manrope)" } as const;

const PETRO_LABELS = [
  { max:20, label:"bio-based", color:"#10b981" },
  { max:50, label:"bridge", color:"#f59e0b" },
  { max:80, label:"synthetic", color:"#f97316" },
  { max:100, label:"petrochemical", color:"#ef4444" },
];
function getPetroInfo(score: number) { return PETRO_LABELS.find(l => score <= l.max) || PETRO_LABELS[3]; }

const CLASS_META: Record<string, { label: string; color: string; blurb: string }> = {
  bio:       { label: "Bio-based",  color: "#10b981", blurb: "Plant, animal or mineral origin" },
  bridge:    { label: "Bridge",     color: "#f59e0b", blurb: "Natural feedstock, chemically processed" },
  synthetic: { label: "Synthetic",  color: "#f97316", blurb: "Made from petroleum or natural gas" },
  unknown:   { label: "Unclassified", color: "#64748b", blurb: "Not yet classified" },
};

const CONFIDENCE_HELP: Record<string, string> = {
  verified: "Confirmed against a primary source such as the label, the maker, or a regulator.",
  "regulatory-backed": "Backed by a regulatory filing or database.",
  "supplier-disclosed": "Disclosed by the supplier or manufacturer.",
  inferred: "Worked out from related data, such as the product's listed materials.",
  estimated: "A modeled estimate from typical products in this category. The exact formula may differ.",
  mixed: "Some parts are confirmed, others are estimated.",
  limited: "Very little data is available. Treat this as a rough guide.",
  unknown: "Source quality not recorded.",
};

function isUS(country?: string|null) {
  if (!country) return false;
  const s = country.trim().toLowerCase().replace(/^made in\s+/, "").replace(/[.\s]+$/, "");
  return ["us","usa","u.s.","u.s.a","united states","united states of america","the usa"].includes(s);
}

// Health data counts as assessed only when there is real detail behind it.
function healthHasDetail(h?: HealthEffects): boolean {
  if (!h) return false;
  const anyBool = [h.endocrineDisruption, h.carcinogenicity, h.leachateRisk].some(v => v !== null && v !== undefined);
  return anyBool || !!(h.exposurePathways && h.exposurePathways.length) || !!(h.chemicalFlags && h.chemicalFlags.length);
}

function lifecycleHasDetail(l?: LifecycleData): boolean {
  if (!l) return false;
  return l.score > 0 || (l.recyclable !== null && l.recyclable !== undefined) || (l.compostable !== null && l.compostable !== undefined)
    || !!l.landfillPersistenceYears || !!l.microplasticRisk || !!l.endOfLifePathway;
}

function isPackaging(m: Material) {
  const r = safeStr(m.role).toLowerCase();
  return r === "packaging" || r.startsWith("packaging");
}

// ─── Verdict ──────────────────────────────────────────────────────────────────
function buildVerdict(product: ProductData): string {
  const score = product.petroloadIndex;
  const h = product.healthEffects;
  const cf = product.capitalFlow;
  if (score === null) {
    return "BioLens hasn't scored this product yet because its materials aren't documented well enough. A missing score is not a clean result.";
  }
  const imported = !!(cf?.originCountry && !isUS(cf.originCountry));
  const parts: string[] = [];

  if (score > 70) parts.push(`About ${score}% of what goes into this product traces back to petroleum.`);
  else if (score >= 30) parts.push(`A mix of synthetic and transitional materials, scoring ${score} on the petroload index.`);
  else parts.push(`Mostly bio-based or low-synthetic materials, scoring ${score} on the petroload index.`);

  if (healthHasDetail(h) && h?.hazardSignal === "high" && h.chemicalFlags?.length) {
    parts.push(`Flagged for ${h.chemicalFlags.slice(0, 2).map(f => safeStr(f).replace(/ Concern$/i, "").toLowerCase()).join(" and ")} concerns.`);
  } else if (healthHasDetail(h) && h?.hazardSignal === "moderate") {
    parts.push("Some chemical exposure pathways are flagged for review.");
  }

  if (cf?.originCountry) {
    if (!imported) parts.push("Made in the U.S.");
    else if (cf.tariffRatePct > 0) parts.push(`Imported from ${cf.originCountry} at a ${cf.tariffRatePct.toFixed(1)}% tariff rate.`);
    else parts.push(`Made in ${cf.originCountry}.`);
  }
  return parts.join(" ");
}

// ─── Small components ─────────────────────────────────────────────────────────
function PetroGauge({ score, size = 180 }: { score: number; size?: number }) {
  const info = getPetroInfo(score);
  const color = info.color;
  const r = 80;
  const circumference = 2 * Math.PI * r * 0.75;
  const offset = circumference - (score / 100) * circumference;
  return (
    <svg width={size} height={size * 0.8} viewBox="0 14 200 160" role="img" aria-label={`Petroload index ${score} of 100, ${info.label}`}>
      <path d="M 30 170 A 80 80 0 1 1 170 170" fill="none" stroke="#1e293b" strokeWidth="14" strokeLinecap="round"/>
      <path d="M 30 170 A 80 80 0 1 1 170 170" fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={offset}
        style={{transition:"stroke-dashoffset 1s cubic-bezier(0.34,1.2,0.64,1)",filter:`drop-shadow(0 0 8px ${color}70)`}}/>
      <text x="100" y="112" textAnchor="middle" fontSize="52" fontWeight="800" fill={color} fontFamily="var(--font-manrope)" letterSpacing="-2">{score}</text>
      <text x="100" y="140" textAnchor="middle" fontSize="12" fontWeight="700" fill={color} fontFamily="var(--font-manrope)" letterSpacing="2.5">{info.label.toUpperCase()}</text>
    </svg>
  );
}

function ScaleLegend({ score }: { score: number }) {
  return (
    <div className="w-full">
      <div className="relative h-1.5 rounded-full overflow-hidden flex">
        <div className="h-full" style={{width:"20%",background:"#10b981"}}/>
        <div className="h-full" style={{width:"30%",background:"#f59e0b"}}/>
        <div className="h-full" style={{width:"30%",background:"#f97316"}}/>
        <div className="h-full" style={{width:"20%",background:"#ef4444"}}/>
      </div>
      <div className="relative h-3">
        <span className="absolute -top-0.5 w-0 h-0 border-x-[5px] border-x-transparent border-b-[6px] border-b-white -translate-x-1/2" style={{left:`${Math.min(100,Math.max(0,score))}%`}}/>
      </div>
      <div className="flex justify-between text-[10px] text-slate-500 -mt-1">
        <span>Bio-based</span><span>Bridge</span><span>Synthetic</span><span>Petrochemical</span>
      </div>
    </div>
  );
}

function Confidence({ level }: { level?: string }) {
  const s = safeStr(level);
  if (!s) return null;
  const cfg: Record<string, string> = {
    verified:"#10b981", inferred:"#3b82f6", estimated:"#f59e0b", "supplier-disclosed":"#06b6d4",
    "regulatory-backed":"#10b981", mixed:"#f59e0b", limited:"#64748b", unknown:"#64748b",
  };
  const key = s.toLowerCase();
  const c = cfg[key] || cfg.unknown;
  const help = CONFIDENCE_HELP[key] || CONFIDENCE_HELP.unknown;
  return (
    <span className="relative group/conf inline-flex">
      <span tabIndex={0} className="text-[11px] font-semibold px-2 py-0.5 rounded-full border cursor-help capitalize outline-none focus-visible:ring-1 focus-visible:ring-cyan-400" style={{color:c,background:c+"14",borderColor:c+"40"}}>
        {s.replace(/-/g," ")} <span aria-hidden className="opacity-70">ⓘ</span>
      </span>
      <span role="tooltip" className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1.5 w-56 z-20 rounded-lg border border-[#1e3a5f] bg-[#0a1520] p-2.5 text-[11px] leading-relaxed text-slate-300 normal-case font-normal opacity-0 group-hover/conf:opacity-100 group-focus-within/conf:opacity-100 transition-opacity shadow-xl">
        {help}
      </span>
    </span>
  );
}

function Tag({ children, tone = "amber" }: { children: React.ReactNode; tone?: "amber"|"red"|"cyan"|"emerald"|"slate" }) {
  const tones = {
    amber: "text-amber-400 bg-amber-400/10 border-amber-400/20",
    red: "text-red-400 bg-red-400/10 border-red-400/20",
    cyan: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
    emerald: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    slate: "text-slate-400 bg-slate-400/10 border-slate-400/20",
  };
  return <span className={`text-[11px] font-medium px-2 py-0.5 rounded border ${tones[tone]}`}>{children}</span>;
}

function RiskFlag({ flag }: { flag: unknown }) {
  const s = safeStr(flag);
  if (!s) return null;
  const crit = ["feoc","claim-mismatch","claim mismatch"].some(k => s.toLowerCase().includes(k));
  return <Tag tone={crit ? "red" : "amber"}>{s.replace(/[-_]/g," ")}</Tag>;
}

function Section({ title, aside, children, id }: { title: string; aside?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="bg-[#0c1829] border border-[#1e3a5f] rounded-2xl">
      <header className="px-5 py-3 border-b border-[#1a2d48] flex items-center justify-between gap-3">
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400" style={FONT}>{title}</h2>
        {aside}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Collapsible({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <details className="bg-[#0c1829] border border-[#1e3a5f] rounded-2xl group">
      <summary className="list-none px-5 py-3 cursor-pointer hover:bg-[#0e1d31] rounded-2xl transition-colors flex items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <span className="text-slate-500 text-xs transition-transform group-open:rotate-90" aria-hidden>▶</span>
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400" style={FONT}>{title}</span>
        </span>
        {aside}
      </summary>
      <div className="px-5 pb-5 pt-2 border-t border-[#1a2d48]">{children}</div>
    </details>
  );
}

function Row({ label, value, highlight }: { label: string; value?: string|null; highlight?: boolean }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-[#1a2d48] last:border-0">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider shrink-0">{label}</span>
      <span className={`text-sm text-right leading-snug ${highlight ? "text-white font-medium" : "text-slate-300"}`}>{value}</span>
    </div>
  );
}

function BoolBadge({ value, trueLabel="Yes", falseLabel="No", goodWhenTrue=false }: { value?: boolean|null; trueLabel?: string; falseLabel?: string; goodWhenTrue?: boolean }) {
  if (value === null || value === undefined) return <span className="text-xs text-slate-600">Unknown</span>;
  const good = goodWhenTrue ? value : !value;
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${good?"text-emerald-400 bg-emerald-400/10":"text-red-400 bg-red-400/10"}`}>{value ? trueLabel : falseLabel}</span>;
}

function SummaryTile({ label, value, sub, color, href }: { label: string; value: string; sub?: string; color: string; href?: string }) {
  const inner = (
    <>
      <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500" style={FONT}>{label}</p>
      <p className="text-lg font-bold mt-1.5 leading-tight" style={{color,...FONT}}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1 leading-snug">{sub}</p>}
    </>
  );
  const cls = "block p-4 rounded-2xl border bg-[#0c1829] transition-colors";
  return href
    ? <a href={href} className={`${cls} hover:bg-[#0e1d31]`} style={{borderColor:color+"35"}}>{inner}</a>
    : <div className={cls} style={{borderColor:color+"35"}}>{inner}</div>;
}

// ─── Main results content ─────────────────────────────────────────────────────
function ResultsContent({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const inputType = searchParams.get("type") || "search";
  const value = searchParams.get("value") || searchParams.get("q") || decodeURIComponent(id);

  const [product, setProduct] = useState<ProductData | null>(null);
  const [origin, setOrigin] = useState<OriginData | null>(null);
  const [flags, setFlags] = useState<string[]>([]);
  const [stage, setStage] = useState<"loading"|"ready"|"error">("loading");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    setStage("loading");
    setError("");
    setProduct(null);
    setOrigin(null);
    setFlags([]);

    fetch("/api/intake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inputType, value }),
    })
      .then(r => r.json())
      .then(data => {
        if (!data.success) { setError(data.error || "Analysis failed"); setStage("error"); return; }
        const p = data.product || {};
        if (typeof p.petroloadIndex !== "number" || !Number.isFinite(p.petroloadIndex)) p.petroloadIndex = null;
        setProduct(p);
        setOrigin(data.origin || null);
        const rawFlags = data.flags || [];
        setFlags(Array.isArray(rawFlags) ? rawFlags.map((f: unknown) => safeStr(f)).filter(Boolean) : []);
        setStage("ready");
      })
      .catch(err => {
        console.error("BioLens intake error:", err);
        setError("Connection error. Check your connection and try again.");
        setStage("error");
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (stage === "loading") return (
    <main className="min-h-screen bg-[#070b12] flex items-center justify-center">
      <div className="text-center space-y-5">
        <img src="/assets/Biolens Splash screen.png" alt="" width={200} height={300} className="mx-auto animate-pulse" style={{filter:"drop-shadow(0 0 20px rgba(6,182,212,0.3))"}}/>
        <div className="space-y-2" role="status">
          <p className="text-slate-300 text-sm font-semibold" style={FONT}>Analyzing materials...</p>
          <p className="text-slate-600 text-xs">Resolving origin · Scoring petroload · Ranking alternatives</p>
        </div>
      </div>
    </main>
  );

  if (stage === "error" || !product) return (
    <main className="min-h-screen bg-[#070b12] flex items-center justify-center px-4">
      <div className="text-center space-y-4 max-w-sm">
        <div className="w-14 h-14 rounded-2xl bg-red-400/10 border border-red-400/20 flex items-center justify-center mx-auto">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 2L2 19h20L12 2z" stroke="#ef4444" strokeWidth="1.5" strokeLinejoin="round"/><path d="M12 9v4M12 15v.5" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round"/></svg>
        </div>
        <p className="text-white font-bold">{error || "Analysis failed"}</p>
        <Link href="/" className="inline-block text-cyan-400 text-sm border border-cyan-400/30 px-4 py-2 rounded-xl hover:bg-cyan-400/10 transition-colors">← Try another product</Link>
      </div>
    </main>
  );

  // ── Derived data ────────────────────────────────────────────────────────
  const score = product.petroloadIndex;
  const scored = typeof score === "number";
  const petroInfo = scored ? getPetroInfo(score) : null;
  const petroColor = petroInfo ? petroInfo.color : "#64748b";
  const brand = safeStr(product.brand) || safeStr(product.corporate?.brand);

  const h = product.healthEffects;
  const healthAssessed = healthHasDetail(h);
  const hazard = healthAssessed ? (safeStr(h?.hazardSignal).toLowerCase() || "unknown") : "unknown";
  const hazardColor = ({low:"#10b981",moderate:"#f59e0b",high:"#ef4444"} as Record<string,string>)[hazard] || "#64748b";

  const cf = product.capitalFlow;
  const originCountry = cf?.originCountry || safeStr(origin?.madeIn) || "";
  const domestic = isUS(originCountry);
  const imported = !!originCountry && !domestic;
  // Trade-risk badges only mean something for imported goods.
  const tradeFlags = imported && cf ? [
    cf.section301Applies && "Section 301",
    cf.feocDisqualified && "FEOC Exposure Risk",
    cf.uflpaRisk && "UFLPA Risk",
  ].filter(Boolean) as string[] : [];

  const lc = product.lifecycle;
  const lifecycleKnown = lifecycleHasDetail(lc);

  const materials = product.materials || [];
  const contents = materials.filter(m => !isPackaging(m));
  const packaging = materials.filter(isPackaging);
  const groups = (["synthetic","bridge","bio","unknown"] as const)
    .map(k => ({ key: k, items: contents.filter(m => (m.classification || "unknown") === k) }))
    .filter(g => g.items.length);
  const withPct = contents.filter(m => typeof m.percentage === "number" && m.percentage > 0);
  const classCounts = groups.map(g => ({ ...CLASS_META[g.key], n: g.items.length }));

  const hasAlts = !!(product.alternatives && product.alternatives.length);
  const term = safeStr(product.category) || safeStr(product.name);
  const saneHref = `https://sanegoods.com/search?type=product&q=${encodeURIComponent(term)}&utm_source=biolens&utm_medium=referral&utm_campaign=alternatives`;
  const saneHeadline = hasAlts
    ? "Shop verified alternatives at Sane Goods"
    : scored && score <= 30
      ? "Already a low-petroleum choice. Find more like it."
      : "Find a lower-petroleum version";

  const headerFlags = flags.filter(f => {
    const s = f.toLowerCase();
    return !(domestic && (s.includes("feoc") || s.includes("uflpa") || s.includes("301")));
  });

  return (
    <main className="min-h-screen bg-[#070b12] text-slate-100">
      <Nav breadcrumb={product.name || value} />

      <div className="max-w-6xl mx-auto px-4 py-6 lg:py-8 grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">

        {/* ── LEFT: score card (sticky on desktop) ──────────────────────── */}
        <aside className="lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border p-5 bg-[#0c1829]" style={{borderColor:petroColor+"40",boxShadow:`0 0 0 1px ${petroColor}10, 0 20px 50px -30px ${petroColor}60`}}>
            {brand && <p className="text-slate-500 text-[11px] uppercase tracking-widest font-semibold truncate">{brand}</p>}
            <h1 className="text-white font-bold text-2xl leading-tight mt-0.5" style={FONT}>{safeStr(product.name)}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm">
              {product.category && <span className="text-slate-500">{safeStr(product.category)}</span>}
              {typeof product.price === "number" && product.price > 0 && <span className="text-emerald-400 font-semibold">${product.price.toFixed(2)}</span>}
            </div>

            <div className="flex flex-col items-center mt-4">
              {scored ? <PetroGauge score={score}/> : (
                <div className="w-[180px] h-[144px] rounded-full border-[14px] border-[#1e293b] border-b-transparent flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-extrabold text-slate-400" style={FONT}>Not scored</span>
                  <span className="text-[11px] text-slate-500 mt-1 px-3">Materials not documented</span>
                </div>
              )}
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500 -mt-1" style={FONT}>Petroload index</p>
            </div>
            {scored && <div className="mt-3"><ScaleLegend score={score}/></div>}

            <p className="mt-4 text-[15px] leading-relaxed text-slate-200" style={FONT}>{buildVerdict(product)}</p>

            <div className="flex flex-wrap items-center gap-1.5 mt-4">
              <Confidence level={safeStr(product.confidence)}/>
              {headerFlags.slice(0,3).map((f,i) => <RiskFlag key={i} flag={f}/>)}
              {product.certifications?.map((c, i) => <Tag key={`c${i}`} tone="cyan">{c}</Tag>)}
            </div>
          </div>

          <a href={saneHref} target="_blank" rel="noopener" className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-400/[0.07] border border-emerald-400/25 hover:bg-emerald-400/[0.12] transition-colors group">
            <span>
              <span className="block text-sm font-bold text-emerald-400" style={FONT}>{saneHeadline}</span>
              <span className="block text-xs text-slate-400 mt-0.5">Every Sane Goods product carries a BioLens record.</span>
            </span>
            <span className="shrink-0 px-3 py-1.5 bg-emerald-400 text-[#070b12] rounded-lg text-xs font-bold group-hover:bg-emerald-300 transition-colors" style={FONT}>Shop →</span>
          </a>

          <Link href="/" className="hidden lg:block text-center text-xs text-slate-500 hover:text-cyan-400 transition-colors">← Analyze another product</Link>
        </aside>

        {/* ── RIGHT: details ───────────────────────────────────────────── */}
        <div className="space-y-5 min-w-0">

          {/* Quick read */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SummaryTile
              label="Health"
              color={hazardColor}
              value={hazard === "unknown" ? "Not yet assessed" : `${hazard[0].toUpperCase()}${hazard.slice(1)} concern`}
              sub={healthAssessed
                ? (h?.chemicalFlags?.length ? `${h.chemicalFlags.length} chemical flag${h.chemicalFlags.length>1?"s":""}` : "No chemical flags")
                : "Toxicity screening in progress"}
              href={healthAssessed ? "#health" : undefined}
            />
            <SummaryTile
              label="Origin"
              color={!originCountry ? "#64748b" : domestic ? "#10b981" : tradeFlags.length ? "#ef4444" : "#f59e0b"}
              value={!originCountry ? "Not disclosed" : domestic ? "Made in USA" : originCountry}
              sub={!originCountry ? "Seller doesn't say where it's made"
                : domestic ? "No import tariff"
                : `${cf ? cf.tariffRatePct.toFixed(1) : "?"}% tariff${tradeFlags.length ? ` · ${tradeFlags.length} trade flag${tradeFlags.length>1?"s":""}` : ""}`}
              href={originCountry ? "#money" : undefined}
            />
            <SummaryTile
              label="End of life"
              color={!lifecycleKnown ? "#64748b" : lc!.compostable ? "#10b981" : lc!.recyclable ? "#f59e0b" : "#ef4444"}
              value={!lifecycleKnown ? "Not yet assessed"
                : lc!.compostable ? "Compostable"
                : lc!.recyclable ? "Recyclable"
                : lc!.endOfLifePathway ? safeStr(lc!.endOfLifePathway)
                : "Landfill"}
              sub={!lifecycleKnown ? "Lifecycle data coming soon"
                : lc!.landfillPersistenceYears ? `Persists ~${lc!.landfillPersistenceYears.toLocaleString()} yrs in landfill`
                : lc!.microplasticRisk ? `Microplastic risk: ${safeStr(lc!.microplasticRisk)}` : undefined}
              href={lifecycleKnown ? "#lifecycle" : undefined}
            />
          </div>

          {/* Certification vs reality */}
          {product.certifications && product.certifications.length > 0 && healthAssessed && hazard !== "low" && (
            <div className="p-4 rounded-2xl border border-amber-400/30 bg-amber-400/5 flex gap-3">
              <span className="text-lg shrink-0" aria-hidden>⚠</span>
              <div>
                <p className="text-sm font-bold text-amber-400" style={FONT}>Certification vs reality</p>
                <p className="text-xs text-slate-300 leading-relaxed mt-1">
                  This product carries {product.certifications.join(", ")}, but BioLens flagged {hazard} health concerns in its materials. Certifications usually test production chemistry; they don&apos;t cover microplastic shedding, petroleum dependency, or end-of-life impact.
                </p>
              </div>
            </div>
          )}

          {/* Alternatives (only when we have specific ones; the generic CTA lives in the score card) */}
          {hasAlts && (
            <Section title="Better alternatives" aside={<span className="text-[11px] text-slate-500">Ranked by petroload improvement</span>}>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {product.alternatives!.map((alt, i) => (
                  <div key={alt.id || i} className="p-3.5 bg-[#0a1520] border border-[#1a2d48] rounded-xl hover:border-emerald-400/30 transition-colors">
                    <p className="text-sm font-semibold text-white" style={FONT}>{safeStr(alt.name)}</p>
                    {alt.material && <p className="text-xs text-slate-500 mt-0.5">{safeStr(alt.material)}</p>}
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs mt-2.5">
                      {alt.petroloadImprovement > 0 && <span className="text-emerald-400 font-semibold">−{alt.petroloadImprovement} pts petroload</span>}
                      {!!alt.microplasticReduction && alt.microplasticReduction > 0 && <span className="text-cyan-400 font-semibold">−{alt.microplasticReduction}% microplastic</span>}
                      {!!alt.lifecycleImprovement && alt.lifecycleImprovement > 0 && <span className="text-blue-400 font-semibold">+{alt.lifecycleImprovement} lifecycle</span>}
                    </div>
                  </div>
                ))}
              </div>
              {product.impactDelta?.available && (
                <div className="mt-4 pt-4 border-t border-[#1a2d48] grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  {product.impactDelta.petroloadReduction !== undefined && <div><p className="text-lg font-black text-emerald-400" style={FONT}>−{product.impactDelta.petroloadReduction}</p><p className="text-[10px] text-slate-500">petroload pts</p></div>}
                  {product.impactDelta.microplasticReduction !== undefined && <div><p className="text-lg font-black text-emerald-400" style={FONT}>−{product.impactDelta.microplasticReduction}%</p><p className="text-[10px] text-slate-500">microplastic</p></div>}
                  {product.impactDelta.lifecycleImprovement !== undefined && <div><p className="text-lg font-black text-emerald-400" style={FONT}>+{product.impactDelta.lifecycleImprovement}</p><p className="text-[10px] text-slate-500">lifecycle pts</p></div>}
                  {product.impactDelta.estimatedJobsSupported !== undefined && <div><p className="text-lg font-black text-cyan-400" style={FONT}>{product.impactDelta.estimatedJobsSupported.toLocaleString()}</p><p className="text-[10px] text-slate-500">est. U.S. jobs</p></div>}
                </div>
              )}
            </Section>
          )}

          {/* What it's made of */}
          {materials.length > 0 && (
            <Section title="What it's made of" aside={<span className="text-[11px] text-slate-500">{contents.length} material{contents.length!==1?"s":""}{packaging.length ? ` + ${packaging.length} packaging` : ""}</span>}>
              {/* Composition bar: by declared % when we have it, otherwise by count per class */}
              <div className="mb-5">
                <div className="h-3 rounded-full overflow-hidden flex gap-px bg-[#1a2d48]">
                  {withPct.length
                    ? withPct.map((m, i) => {
                        const c = (CLASS_META[m.classification] || CLASS_META.unknown).color;
                        return <div key={i} className="h-full" style={{width:`${m.percentage}%`,background:c}} title={`${m.name}: ${m.percentage}%`}/>;
                      })
                    : classCounts.map(g => <div key={g.label} className="h-full" style={{flexGrow:g.n,background:g.color}} title={`${g.label}: ${g.n}`}/>)}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs">
                  {classCounts.map(g => (
                    <span key={g.label} className="flex items-center gap-1.5 text-slate-400">
                      <span className="w-2 h-2 rounded-full" style={{background:g.color}}/>{g.label} <span className="text-slate-600">· {g.n}</span>
                    </span>
                  ))}
                  {!withPct.length && <span className="text-slate-600">Share by ingredient count. Amounts not disclosed.</span>}
                </div>
              </div>

              <div className="space-y-5">
                {groups.map(g => {
                  const meta = CLASS_META[g.key];
                  return (
                    <div key={g.key}>
                      <div className="flex items-baseline gap-2 mb-2">
                        <p className="text-xs font-bold uppercase tracking-wider" style={{color:meta.color}}>{meta.label}</p>
                        <p className="text-[11px] text-slate-600">{meta.blurb}</p>
                      </div>
                      <ul className="divide-y divide-[#1a2d48] border border-[#1a2d48] rounded-xl bg-[#0a1520]">
                        {g.items.map((mat, i) => (
                          <li key={i} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                            <a href={`/materials/${encodeURIComponent(safeStr(mat.name))}`} className="text-sm font-medium text-white hover:text-cyan-400 transition-colors min-w-0 truncate" style={FONT}>
                              {safeStr(mat.name)} <span className="text-slate-600">→</span>
                            </a>
                            <span className="flex items-center gap-3 shrink-0 text-xs">
                              {typeof mat.percentage === "number" && mat.percentage > 0 && <span className="text-slate-300 font-semibold">{mat.percentage}%</span>}
                              {mat.healthScore !== undefined && mat.healthScore !== null && (
                                <span className="text-slate-500" title="Material health score, 100 = safest">
                                  Health <span className="font-semibold" style={{color:mat.healthScore>70?"#10b981":mat.healthScore>40?"#f59e0b":"#ef4444"}}>{mat.healthScore}</span>
                                </span>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}

                {packaging.length > 0 && (
                  <div>
                    <div className="flex items-baseline gap-2 mb-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Packaging</p>
                      <p className="text-[11px] text-slate-600">Container and wrap, not the product itself</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {packaging.map((m, i) => (
                        <a key={i} href={`/materials/${encodeURIComponent(safeStr(m.name))}`} className="text-xs px-2.5 py-1 rounded-lg border border-[#1a2d48] bg-[#0a1520] text-slate-300 hover:text-cyan-400 transition-colors">
                          {safeStr(m.name)}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {product.materialInsight && (
                <div className="mt-5 p-3 bg-cyan-400/5 border border-cyan-400/20 rounded-xl">
                  <p className="text-xs font-bold text-cyan-400 mb-1">{safeStr(product.materialInsight.headline)}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{safeStr(product.materialInsight.body)}</p>
                </div>
              )}
            </Section>
          )}

          {/* Health detail */}
          {h && (
            <Section id="health" title="Health effects" aside={healthAssessed ? <Confidence level={safeStr(h.confidence)}/> : undefined}>
              {!healthAssessed ? (
                <p className="text-sm text-slate-400 leading-relaxed">
                  Detailed toxicity screening (endocrine disruption, carcinogenicity, exposure pathways) isn&apos;t available for this product yet. BioLens is still building its chemical risk data.
                </p>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    {h.notes && <p className="text-sm text-slate-300 mb-3 leading-relaxed">{safeStr(h.notes)}</p>}
                    <div>
                      {[
                        {label:"Endocrine disruption", value:h.endocrineDisruption, t:"Flagged", f:"Not detected"},
                        {label:"Carcinogenicity", value:h.carcinogenicity, t:"Flagged", f:"Not detected"},
                        {label:"Leachate / chemical risk", value:h.leachateRisk, t:"Risk present", f:"Not detected"},
                      ].map(row => (
                        <div key={row.label} className="flex items-center justify-between py-2.5 border-b border-[#1a2d48] last:border-0">
                          <span className="text-sm text-slate-300">{row.label}</span>
                          <BoolBadge value={row.value} trueLabel={row.t} falseLabel={row.f}/>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-4">
                    {h.exposurePathways && h.exposurePathways.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Exposure pathways</p>
                        <div className="grid grid-cols-2 gap-2">
                          {h.exposurePathways.map((ep, i) => {
                            const rc = ep.risk==="high"?"#ef4444":ep.risk==="moderate"?"#f59e0b":"#10b981";
                            return (
                              <div key={i} className="p-2.5 bg-[#0a1520] border border-[#1a2d48] rounded-lg">
                                <p className="text-xs font-semibold text-slate-300 capitalize">{safeStr(ep.type)}</p>
                                <p className="text-xs font-bold capitalize mt-0.5" style={{color:rc}}>{safeStr(ep.risk)} risk</p>
                                {ep.notes && <p className="text-[11px] text-slate-500 mt-0.5">{safeStr(ep.notes)}</p>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {h.chemicalFlags && h.chemicalFlags.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Chemical flags</p>
                        <div className="flex flex-wrap gap-1.5">
                          {h.chemicalFlags.map((f, i) => <Tag key={i} tone="red">{safeStr(f)}</Tag>)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Section>
          )}

          {/* Lifecycle */}
          {lifecycleKnown && (
            <Section id="lifecycle" title="End of life" aside={<Confidence level={safeStr(lc!.confidence)}/>}>
              <div className="grid sm:grid-cols-2 gap-x-6">
                <div>
                  <div className="flex items-center justify-between py-2.5 border-b border-[#1a2d48]"><span className="text-sm text-slate-300">Recyclable</span><BoolBadge value={lc!.recyclable} trueLabel="Yes" falseLabel="No" goodWhenTrue/></div>
                  <div className="flex items-center justify-between py-2.5 border-b border-[#1a2d48] sm:border-0"><span className="text-sm text-slate-300">Compostable</span><BoolBadge value={lc!.compostable} trueLabel="Yes" falseLabel="No" goodWhenTrue/></div>
                </div>
                <div>
                  <Row label="Pathway" value={safeStr(lc!.endOfLifePathway) || null}/>
                  <Row label="Landfill persistence" value={lc!.landfillPersistenceYears ? `~${lc!.landfillPersistenceYears.toLocaleString()} years` : null}/>
                  <Row label="Microplastic risk" value={safeStr(lc!.microplasticRisk) || null}/>
                  {lc!.score > 0 && <Row label="Lifecycle score" value={`${lc!.score}/100`} highlight/>}
                </div>
              </div>
            </Section>
          )}

          {/* Money trail: origin + capital flow */}
          {(cf || origin) && (
            <Section id="money" title="Where your money goes" aside={cf ? <Confidence level={safeStr(cf.confidence)}/> : origin ? <Confidence level={safeStr(origin.confidence)}/> : undefined}>
              {!originCountry ? (
                <p className="text-sm text-slate-400 leading-relaxed">
                  The seller doesn&apos;t say where this product was made, so BioLens can&apos;t estimate tariff exposure or how much of your money stays in the U.S.
                </p>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-4">
                    {cf && (
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span>Stays in U.S. {cf.domesticRetentionPct.toFixed(0)}%</span>
                          <span>Leaves U.S. {cf.foreignLeakagePct.toFixed(0)}%</span>
                        </div>
                        <div className="h-3 rounded-full bg-[#1a2d48] overflow-hidden flex">
                          <div className="h-full bg-emerald-500" style={{width:`${cf.domesticRetentionPct}%`}}/>
                          <div className="h-full bg-red-500" style={{width:`${cf.foreignLeakagePct}%`}}/>
                        </div>
                      </div>
                    )}
                    {cf?.atPrice && imported && (
                      <div className="grid grid-cols-3 gap-2 text-center p-3 bg-[#0a1520] border border-[#1a2d48] rounded-xl">
                        <div><p className="text-base font-bold text-red-400">${cf.atPrice.tariffDrain.toFixed(2)}</p><p className="text-[10px] text-slate-500">Tariff</p></div>
                        <div><p className="text-base font-bold text-emerald-400">${cf.atPrice.domesticRetention.toFixed(2)}</p><p className="text-[10px] text-slate-500">Stays in U.S.</p></div>
                        <div><p className="text-base font-bold text-amber-400">${cf.atPrice.foreignLeakage.toFixed(2)}</p><p className="text-[10px] text-slate-500">Leaves U.S.</p></div>
                        <p className="col-span-3 text-[10px] text-slate-600">at ${cf.atPrice.price.toFixed(2)}</p>
                      </div>
                    )}
                    {(tradeFlags.length > 0 || (cf?.babaEligible && imported)) && (
                      <div className="flex flex-wrap gap-1.5">
                        {tradeFlags.map(f => <RiskFlag key={f} flag={f}/>)}
                        {cf?.babaEligible && <Tag tone="emerald">BABA eligible</Tag>}
                      </div>
                    )}
                    {tradeFlags.some(f => f.includes("FEOC")) && (
                      <p className="text-xs text-slate-400 leading-relaxed">
                        <span className="text-red-400 font-semibold">FEOC: </span>this product may involve entities identified as Foreign Entities of Concern under U.S. supply chain security guidelines.
                      </p>
                    )}
                  </div>
                  <div>
                    <Row label="Made in" value={originCountry} highlight/>
                    {imported && cf && <Row label="Tariff rate" value={`${cf.tariffRatePct.toFixed(1)}%`}/>}
                    {imported && cf?.domesticAlternativeTariffPct !== null && cf?.domesticAlternativeTariffPct !== undefined && <Row label="Domestic alt. tariff" value={`${cf.domesticAlternativeTariffPct.toFixed(1)}%`}/>}
                    <Row label="Ships from" value={safeStr(origin?.shipsFrom) || null}/>
                    <Row label="Sold by" value={safeStr(origin?.soldBy) || null}/>
                    <Row label="Manufacturer" value={safeStr(origin?.manufacturer) || null}/>
                    <Row label="Importer" value={safeStr(origin?.importer) || null}/>
                    <Row label="Disclosure" value={safeStr(origin?.disclosureLevel) || null}/>
                  </div>
                </div>
              )}
            </Section>
          )}

          {/* Political activity — collapsed */}
          {product.politicalActivity && (() => {
            const pa = product.politicalActivity;
            return (
              <Collapsible title="Corporate political activity" aside={<span className="text-xs text-slate-500">${pa.totalContributions.toLocaleString()} · {pa.cycle}</span>}>
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white" style={FONT}>{pa.companyName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{pa.pacName}</p>
                    </div>
                    <p className="text-[11px] text-slate-500 text-right">{pa.cycle} federal election cycle</p>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span>Republican {pa.republicanPct}%</span>
                      <span>Democrat {pa.democratPct}%</span>
                      {pa.otherPct > 0 && <span>Other {pa.otherPct}%</span>}
                    </div>
                    <div className="h-2.5 rounded-full bg-[#1a2d48] overflow-hidden flex">
                      <div className="h-full bg-red-500" style={{width:`${pa.republicanPct}%`}}/>
                      <div className="h-full bg-blue-500" style={{width:`${pa.democratPct}%`}}/>
                      {pa.otherPct > 0 && <div className="h-full bg-slate-500" style={{width:`${pa.otherPct}%`}}/>}
                    </div>
                  </div>
                  {pa.topRecipients.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Top recipients</p>
                      {pa.topRecipients.map((rc, i) => (
                        <div key={i} className="flex items-center justify-between py-2 border-b border-[#1a2d48] last:border-0">
                          <span className="flex items-center gap-2 text-xs text-slate-300">
                            <span className={`w-2 h-2 rounded-full ${rc.party === "REP" ? "bg-red-500" : rc.party === "DEM" ? "bg-blue-500" : "bg-slate-500"}`}/>{rc.name}
                          </span>
                          <span className="text-xs font-semibold text-slate-400">${rc.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-600">Source: FEC.gov public filings</span>
                    <Confidence level={pa.confidence}/>
                  </div>
                </div>
              </Collapsible>
            );
          })()}

          {/* Evidence — collapsed */}
          {product.evidence && (
            <Collapsible title="Evidence & methodology" aside={
              <span className="text-xs text-slate-500">
                {product.evidence.sources?.length || 0} source{product.evidence.sources?.length !== 1 ? "s" : ""}
                {product.evidence.lastUpdated ? ` · Updated ${product.evidence.lastUpdated}` : ""}
              </span>
            }>
              <div className="space-y-3">
                {product.evidence.sources?.map((s, i) => (
                  <div key={i} className="p-2.5 bg-[#0a1520] border border-[#1a2d48] rounded-lg flex items-start justify-between gap-2">
                    <div>
                      {s.url
                        ? <a href={s.url} target="_blank" rel="noopener" className="text-xs text-slate-300 hover:text-cyan-400">{safeStr(s.title)}</a>
                        : <p className="text-xs text-slate-300">{safeStr(s.title)}</p>}
                      {s.year && <p className="text-[11px] text-slate-600 mt-0.5">{s.year}</p>}
                    </div>
                    <Tag tone={s.type==="regulatory"?"emerald":s.type==="academic"?"cyan":"slate"}>{safeStr(s.type)}</Tag>
                  </div>
                ))}
                {product.evidence.methodology && <p className="text-xs text-slate-400 leading-relaxed">{product.evidence.methodology}</p>}
                <p className="text-[11px] text-slate-600">Scores are educational estimates. <Link href="/how-it-works" className="text-cyan-400/80 hover:text-cyan-400">How BioLens scores products →</Link></p>
              </div>
            </Collapsible>
          )}
        </div>
      </div>

      {/* Ecosystem footer */}
      <div className="max-w-6xl mx-auto px-4 border-t border-[#1a2d48] mt-6 pt-6 pb-10 text-center space-y-2">
        <p className="text-xs text-slate-500">Powered by <span className="text-cyan-400 font-semibold">BioLens</span> Material Intelligence</p>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <a href="https://www.nowweevolve.com" target="_blank" rel="noopener" className="hover:text-slate-400 transition-colors">Now We Evolve</a>
          <a href="https://www.thebioeconomyfoundation.org" target="_blank" rel="noopener" className="hover:text-slate-400 transition-colors">Bioeconomy Foundation</a>
          <a href="https://www.americanfibergroup.com" target="_blank" rel="noopener" className="hover:text-slate-400 transition-colors">American Fiber Group</a>
          <a href="https://sanegoods.com" target="_blank" rel="noopener" className="hover:text-slate-400 transition-colors">Sane Goods</a>
          <a href="https://www.amazon.com/dp/B0G4RNJ5Y7" target="_blank" rel="noopener" className="hover:text-slate-400 transition-colors">Evolution Mine</a>
        </div>
      </div>
    </main>
  );
}

export default function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-[#070b12] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto"/>
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </main>
    }>
      <ResultsContent id={id}/>
    </Suspense>
  );
}
