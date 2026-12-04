import Link from "next/link";
import { notFound } from "next/navigation";
import { byId, PRODUCTS, sameJob, verdictFor, type Product } from "../../_lib/fixtures";
import { DisclosureBadge, FossilLine, PerYear, SourcePill, money } from "../../_components/ui";
import Decide from "./Decide";

export function generateStaticParams() {
  return PRODUCTS.map(p => ({ id: p.id }));
}

const nd = <span className="text-[#7A5200]">Not disclosed</span>;

const ROWS: { label: string; render: (p: Product) => React.ReactNode }[] = [
  { label: "Job", render: p => p.fnLabel },
  { label: "Size", render: p => p.dimensions ?? nd },
  { label: "Price", render: p => money(p.price) },
  { label: "Service life", render: p => p.serviceLifeYears ? <>{p.serviceLifeYears.value} yr <span className="block text-xs text-[#5B6270]">{p.serviceLifeYears.basis}</span></> : nd },
  { label: "Price per year", render: p => <PerYear p={p} /> },
  { label: "Made of", render: p => <div className="space-y-0.5">{p.parts.map((x, i) => <div key={i}>{x.material ?? nd}{x.pct !== null ? ` ${x.pct}%` : ""} <span className="text-xs text-[#5B6270]">{x.part.replace(/ \(.*\)/, "")}</span></div>)}</div> },
  { label: "Fossil fiber", render: p => <FossilLine p={p} /> },
  { label: "Source", render: p => <div className="flex flex-wrap gap-1">{Array.from(new Set(p.parts.map(x => x.source))).map(s => <SourcePill key={s} s={s} />)}</div> },
  { label: "After use", render: p => Array.from(new Set(p.parts.map(x => x.behavior))).map(b => b === "breaks-down" ? "Breaks down" : b === "sheds-persists" ? "Sheds and persists" : "Not disclosed").join(", ") },
  { label: "Finishing", render: p => p.finishing ?? nd },
  { label: "Grown", render: p => p.origin.grown ?? nd },
  { label: "Processed", render: p => p.origin.processed ?? nd },
  { label: "Made", render: p => p.origin.assembled ?? nd },
  { label: "Disclosure", render: p => <DisclosureBadge p={p} /> },
  { label: "Where to buy", render: p => <>{p.retailer.name}{p.retailer.affiliated && <span className="block text-xs text-[#5B6270]">Connected to BioLens{p.retailer.test ? ", test listing" : ""}</span>}</> },
];

export default async function ComparePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const start = byId(id);
  if (!start) notFound();
  const v = verdictFor(start.id);
  const winner = v?.winnerId ? byId(v.winnerId) : null;
  const rest = sameJob(start).filter(p => p.id !== winner?.id);
  const cols = [start, ...(winner ? [winner] : []), ...rest];
  const tag = (p: Product) => p.id === start.id ? "You started here" : p.id === winner?.id ? "Best documented" : null;

  return (
    <div className="space-y-6">
      <Link href={`/beta/p/${start.id}`} className="text-sm text-[#0E7490]">← {start.brand} {start.name}</Link>
      <div>
        <p className="text-sm text-[#5B6270]">Same job: {start.fnLabel}</p>
        <h1 className="font-manrope text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1B2D]">{v?.headline ?? "Compare what does the same job"}</h1>
        {v && <p className="mt-2 max-w-3xl text-[#4A5260]">{v.tradeoff}</p>}
        {v && <p className="mt-2 text-xs text-[#5B6270]">How this was ranked: {v.rule}</p>}
      </div>

      {cols.length === 1 && (
        <div className="rounded-lg border border-[#E8B64C] bg-[#FFF8E6] px-4 py-3 text-sm text-[#5C4300]">
          No other product that does this job is documented well enough to compare yet.
        </div>
      )}

      {/* Desktop: side by side */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E7E2D6] bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E7E2D6] align-top">
              <th className="w-36 p-3" />
              {cols.map(p => (
                <th key={p.id} className={`p-3 text-left font-normal ${p.id === winner?.id ? "bg-[#EEF7F9]" : ""}`}>
                  {tag(p) && <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.id === winner?.id ? "bg-[#0E7490] text-white" : "bg-[#EFEBE1] text-[#4A5260]"}`}>{tag(p)}</span>}
                  <Link href={`/beta/p/${p.id}`} className="block font-semibold text-[#0F1B2D] hover:text-[#0E7490]">{p.brand}</Link>
                  <span className="text-[#5B6270]">{p.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(r => (
              <tr key={r.label} className="border-b border-[#F1EDE4] align-top last:border-0">
                <th scope="row" className="p-3 text-left font-normal text-[#5B6270]">{r.label}</th>
                {cols.map(p => <td key={p.id} className={`p-3 ${p.id === winner?.id ? "bg-[#F6FBFC]" : ""}`}>{r.render(p)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: start item paired with each option, row by row */}
      <div className="md:hidden space-y-4">
        {cols.slice(1).map(p => (
          <div key={p.id} className={`rounded-xl border bg-white ${p.id === winner?.id ? "border-[#0E7490]" : "border-[#E7E2D6]"}`}>
            <div className="grid grid-cols-2 gap-2 border-b border-[#EFEBE1] p-3 text-sm">
              <div><span className="text-[11px] text-[#5B6270]">Yours</span><p className="font-semibold">{start.brand}</p></div>
              <div>
                <span className={`text-[11px] ${p.id === winner?.id ? "text-[#0E7490] font-semibold" : "text-[#5B6270]"}`}>{tag(p) ?? "Option"}</span>
                <Link href={`/beta/p/${p.id}`} className="block font-semibold text-[#0F1B2D]">{p.brand}</Link>
              </div>
            </div>
            {ROWS.filter(r => r.label !== "Job").map(r => (
              <div key={r.label} className="border-b border-[#F4F1EA] px-3 py-2 text-sm last:border-0">
                <p className="text-[11px] uppercase tracking-wider text-[#5B6270]">{r.label}</p>
                <div className="mt-0.5 grid grid-cols-2 gap-2"><div>{r.render(start)}</div><div>{r.render(p)}</div></div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <Decide startId={start.id} winnerId={winner?.id ?? null} />

      <p className="pt-4 text-sm text-[#5B6270]">
        Every switch like this is a vote for things made to last and made to be known.
        The idea behind BioLens is in <span className="italic">Evolution Mine: Genesis</span>.
      </p>
    </div>
  );
}
