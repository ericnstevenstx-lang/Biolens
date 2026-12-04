import Link from "next/link";
import type { Behavior, EvidenceLevel, Part, Product, Source } from "../_lib/fixtures";
import { fossilShare, pricePerYear } from "../_lib/fixtures";

// Shared pieces for the beta screens. Colors: ink #0F1B2D, surface #FAF8F3,
// text #1F2328, action cyan #0E7490, amber only for incomplete evidence.

export const money = (n: number | null) => (n === null ? "Not listed" : `$${n.toFixed(2)}`);

const SOURCE: Record<Source, { label: string; cls: string }> = {
  plant: { label: "Plant", cls: "bg-[#E6F2EA] text-[#1E5B36]" },
  fossil: { label: "Fossil (oil and gas)", cls: "bg-[#EDEAF5] text-[#3F3470]" },
  regenerated: { label: "Plant, chemically processed", cls: "bg-[#E8F1F6] text-[#24506A]" },
  unknown: { label: "Not disclosed", cls: "bg-[#FFF1CC] text-[#7A5200]" },
};
const BEHAVIOR: Record<Behavior, string> = {
  "breaks-down": "Breaks down",
  "sheds-persists": "Sheds and persists",
  unknown: "Not disclosed",
};
const EVIDENCE: Record<EvidenceLevel, { label: string; cls: string }> = {
  label: { label: "On the label", cls: "border-[#C9D3DC] text-[#33414F]" },
  maker: { label: "Maker says", cls: "border-[#C9D3DC] text-[#33414F]" },
  test: { label: "Tested", cls: "border-[#9CC9B0] text-[#1E5B36]" },
  estimate: { label: "BioLens estimate", cls: "border-[#C9D3DC] text-[#5B6270] italic" },
  missing: { label: "Not disclosed", cls: "border-[#E8B64C] bg-[#FFF4D6] text-[#6B4E00]" },
};

export function Pill({ children, cls = "" }: { children: React.ReactNode; cls?: string }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}
export const SourcePill = ({ s }: { s: Source }) => <Pill cls={SOURCE[s].cls}>{SOURCE[s].label}</Pill>;
export const BehaviorText = ({ b }: { b: Behavior }) => (
  <span className={b === "unknown" ? "text-[#7A5200]" : "text-[#33414F]"}>{BEHAVIOR[b]}</span>
);
export const EvidenceChip = ({ e }: { e: EvidenceLevel }) => (
  <span className={`inline-flex rounded border px-1.5 py-0.5 text-[11px] ${EVIDENCE[e].cls}`}>{EVIDENCE[e].label}</span>
);

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-[#E7E2D6] bg-white ${className}`}>{children}</div>;
}

export function Button({ href, children, variant = "primary", onClick }: { href?: string; children: React.ReactNode; variant?: "primary" | "secondary"; onClick?: () => void }) {
  const cls = variant === "primary"
    ? "bg-[#0E7490] text-white hover:bg-[#0B5E75]"
    : "border border-[#0E7490] text-[#0E7490] hover:bg-[#E6F3F6]";
  const base = `inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition ${cls}`;
  return href ? <Link href={href} className={base}>{children}</Link> : <button onClick={onClick} className={base}>{children}</button>;
}

// The label as printed. Shown first so shoppers can match it to what they hold.
export function LabelCard({ p }: { p: Product }) {
  return (
    <div className="rounded-md border border-dashed border-[#B9B2A2] bg-[#FFFDF8] px-4 py-3 font-mono text-[13px] leading-6 text-[#2B2B2B]">
      {p.labelLines.map(l => <div key={l}>{l}</div>)}
      {p.labelDate && <div className="mt-1 font-inter text-[11px] text-[#7A7466]">Label checked {p.labelDate}</div>}
    </div>
  );
}

export function DisclosureBadge({ p }: { p: Product }) {
  if (p.disclosure === "full") return <Pill cls="bg-[#E6F2EA] text-[#1E5B36]">Fully disclosed</Pill>;
  if (p.disclosure === "partial") return <Pill cls="bg-[#FFF1CC] text-[#7A5200]">Partly disclosed</Pill>;
  return <Pill cls="bg-[#FFF1CC] text-[#7A5200]">Not disclosed</Pill>;
}

// Composition: one row per material, grouped by part. Source and behavior are
// two separate axes, never merged into a single score.
export function CompositionTable({ parts }: { parts: Part[] }) {
  return (
    <div className="divide-y divide-[#EFEBE1]">
      {parts.map((x, i) => (
        <div key={i} className={`grid grid-cols-1 sm:grid-cols-[1.1fr_1.4fr_1fr_1fr] gap-1 sm:gap-3 py-3 text-sm ${x.evidence === "missing" ? "bg-[#FFF8E6] -mx-3 px-3 rounded" : ""}`}>
          <div className="text-[#5B6270]">{x.part}</div>
          <div className="font-medium">
            {x.material ?? <span className="text-[#7A5200]">Not disclosed</span>}
            {x.pct !== null ? <span className="text-[#5B6270] font-normal"> · {x.pct}%</span> : x.material ? <span className="text-[#7A5200] font-normal"> · share not stated</span> : null}
          </div>
          <div><SourcePill s={x.source} /></div>
          <div className="flex items-center gap-2"><BehaviorText b={x.behavior} /> <EvidenceChip e={x.evidence} /></div>
        </div>
      ))}
    </div>
  );
}

export function FossilLine({ p }: { p: Product }) {
  const f = fossilShare(p);
  if (f === null) return <span className="text-[#7A5200]">Can&apos;t tell: part of it isn&apos;t disclosed</span>;
  return <span>{f === 0 ? "None documented" : `${f}% of the fiber`}</span>;
}

export function PerYear({ p }: { p: Product }) {
  const y = pricePerYear(p);
  if (y === null) return <span className="text-[#7A5200]">No service life on record</span>;
  return <span>{money(y)} a year <span className="text-[#5B6270]">over {p.serviceLifeYears!.value} yr</span></span>;
}

export function OriginLines({ p }: { p: Product }) {
  const row = (k: string, v: string | null) => (
    <div className="flex gap-2"><span className="w-24 shrink-0 text-[#5B6270]">{k}</span>{v ?? <span className="text-[#7A5200]">Not disclosed</span>}</div>
  );
  return <div className="space-y-1 text-sm">{row("Grown", p.origin.grown)}{row("Processed", p.origin.processed)}{row("Made", p.origin.assembled)}</div>;
}

export function AffiliatedNote({ p }: { p: Product }) {
  if (!p.retailer.affiliated) return null;
  return (
    <p className="text-xs text-[#5B6270]">
      Sold by Sane Goods, which is connected to BioLens. It is ranked by the same rules as everything else and can lose.
      {p.retailer.test && " Test listing: not for sale yet."}
    </p>
  );
}
