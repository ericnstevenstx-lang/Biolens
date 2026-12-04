import Link from "next/link";
import { notFound } from "next/navigation";
import { byId, fossilShare, PRODUCTS, sameJob, verdictFor, type Product } from "../../_lib/fixtures";
import {
  AffiliatedNote, Card, CompositionTable, DisclosureBadge, EvidenceChip, FossilLine, LabelCard, OriginLines, PerYear, money,
} from "../../_components/ui";

export function generateStaticParams() {
  return PRODUCTS.map(p => ({ id: p.id }));
}

// One sentence a shopper can repeat. Built only from disclosed fields.
function implication(p: Product): string {
  const missing = p.parts.filter(x => x.evidence === "missing" || x.pct === null);
  if (missing.length) {
    const what = Array.from(new Set(missing.map(x => x.part.toLowerCase().replace(/ \(.*\)/, "")))).join(" and ");
    return `The label leaves out the ${what}, so we can't say what this is fully made of.`;
  }
  const f = fossilShare(p)!;
  const regen = p.parts.find(x => x.source === "regenerated");
  if (f > 0) return `${f}% of the fiber is plastic made from oil and gas, which sheds in every wash.`;
  if (regen) return `No plastic fiber, but ${regen.pct}% is plant pulp turned into fiber with chemical processing.`;
  return "Every part is a documented plant fiber.";
}

function healthNotes(p: Product) {
  const notes: { hazard: string; exposure: string; level: "estimate" | "missing" | "maker" }[] = [];
  if (p.parts.some(x => x.source === "fossil")) {
    notes.push({
      hazard: "Polyester sheds small plastic fibers that do not break down.",
      exposure: "Mostly into wash water and household dust. Skin contact with the fabric itself is not the main route. Effects on people are still being studied.",
      level: "estimate",
    });
  }
  if (p.parts.some(x => x.source === "regenerated")) {
    notes.push({
      hazard: "Rayon is made with solvents such as carbon disulfide.",
      exposure: "The main exposure is to factory workers and nearby water, not to the person using the towel.",
      level: "estimate",
    });
  }
  notes.push(p.finishing
    ? { hazard: `Finishing: ${p.finishing}.`, exposure: "Finishes sit on the surface you touch, so they matter more than the fiber for skin contact.", level: "maker" }
    : { hazard: "Finishes (softeners, wrinkle or stain resins) are not disclosed.", exposure: "These sit on the surface you touch. We can't tell if any were used.", level: "missing" });
  return notes;
}

function Layer({ title, summary, children, open = false }: { title: string; summary: React.ReactNode; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-xl border border-[#E7E2D6] bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5">
        <div>
          <p className="font-semibold text-[#0F1B2D]">{title}</p>
          <p className="text-sm text-[#5B6270]">{summary}</p>
        </div>
        <span className="text-[#0E7490] transition group-open:rotate-180" aria-hidden>▾</span>
      </summary>
      <div className="border-t border-[#EFEBE1] px-4 py-4">{children}</div>
    </details>
  );
}

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = byId(id);
  if (!p) notFound();
  const v = verdictFor(p.id);
  const winner = v?.winnerId ? byId(v.winnerId) : null;
  const options = sameJob(p).length;
  const incomplete = p.disclosure !== "full" || Object.values(p.origin).every(o => o === null);

  return (
    <div className="space-y-6">
      <Link href="/beta/search" className="text-sm text-[#0E7490]">← Search</Link>

      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <section className="space-y-4">
          <div>
            <p className="text-sm text-[#5B6270]">{p.fnLabel}</p>
            <h1 className="font-manrope text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1B2D]">{p.brand} {p.name}</h1>
            <p className="text-sm text-[#5B6270]">{p.variant} · {money(p.price)} at {p.retailer.name}{p.gtin ? ` · ${p.gtin}` : ""}</p>
          </div>
          <p className="text-lg leading-snug text-[#1F2328]">{implication(p)}</p>
          <div className="flex flex-wrap items-center gap-2">
            <DisclosureBadge p={p} />
            {p.petroloadBand
              ? <span className="text-sm text-[#5B6270]">Material band: <span className="font-medium text-[#1F2328] capitalize">{p.petroloadBand.replace("-", " ")}</span></span>
              : <span className="text-sm text-[#7A5200]">Not scored: materials not fully documented</span>}
          </div>
          {incomplete && (
            <div className="rounded-lg border border-[#E8B64C] bg-[#FFF8E6] px-4 py-3 text-sm text-[#5C4300]">
              <p className="font-semibold">Incomplete disclosure</p>
              <p className="mt-0.5">
                {p.disclosure !== "full"
                  ? "Part of this product isn't on the label or listing. We show what's missing instead of filling it in."
                  : "Where this was grown and made isn't on the tag or listing."}{" "}
                <Link href={`/beta/compare/${p.id}#decide`} className="font-medium underline">Ask the maker</Link>
              </p>
            </div>
          )}
          <AffiliatedNote p={p} />
        </section>

        <aside>
          <Card className="p-4 space-y-3">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#5B6270]">Replacements</p>
            {winner ? (
              <>
                <p className="font-semibold text-[#0F1B2D]">{v!.headline}</p>
                <p className="text-sm text-[#5B6270]">{winner.brand} {winner.name} · {money(winner.price)} at {winner.retailer.name}</p>
              </>
            ) : v ? (
              <p className="font-semibold text-[#0F1B2D]">{v.headline}</p>
            ) : (
              <p className="text-sm text-[#4A5260]">This is the best-documented option we have for this job. {options} other{options === 1 ? "" : "s"} compared.</p>
            )}
            <Link href={`/beta/compare/${p.id}`} className="flex w-full items-center justify-center rounded-lg bg-[#0E7490] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5E75]">
              Compare {options + 1} that do the same job
            </Link>
          </Card>
        </aside>
      </div>

      <section className="space-y-3">
        <Layer title="What it's made of" open summary={<>Fossil fiber: <FossilLine p={p} /></>}>
          <div className="grid gap-5 md:grid-cols-[1fr_2fr]">
            <div><p className="mb-2 text-sm text-[#5B6270]">The label says</p><LabelCard p={p} /></div>
            <div>
              <p className="mb-1 text-sm text-[#5B6270]">What that means, part by part</p>
              <CompositionTable parts={p.parts} />
              <p className="mt-3 text-xs text-[#5B6270]">Source (where the fiber comes from) and behavior (what happens to it after use) are shown separately on purpose. The material band is a summary of composition, not a safety rating.</p>
            </div>
          </div>
        </Layer>

        <Layer title="Where it comes from" summary={p.origin.assembled ? `Made in ${p.origin.assembled}` : "Not disclosed"}>
          <OriginLines p={p} />
          <p className="mt-3 text-xs text-[#5B6270]">Grown, processed and made are often three different countries. A &quot;Made in&quot; label covers only the last step.</p>
        </Layer>

        <Layer title="Health: hazard and exposure" summary="What a material can do, and whether it reaches you">
          <div className="space-y-4">
            {healthNotes(p).map((n, i) => (
              <div key={i} className="grid gap-1 sm:grid-cols-[1fr_1fr_auto] sm:gap-4 text-sm">
                <div><span className="text-[#5B6270]">Hazard: </span>{n.hazard}</div>
                <div><span className="text-[#5B6270]">Exposure: </span>{n.exposure}</div>
                <div><EvidenceChip e={n.level} /></div>
              </div>
            ))}
          </div>
        </Layer>

        <Layer title="Cost over time" summary={<PerYear p={p} />}>
          <div className="text-sm space-y-1">
            <p>Price: {money(p.price)}</p>
            <p>Service life: {p.serviceLifeYears ? `${p.serviceLifeYears.value} years (${p.serviceLifeYears.basis})` : <span className="text-[#7A5200]">No basis on record, so no per-year cost</span>}</p>
          </div>
        </Layer>

        <Layer title="Sources" summary={`${p.sources.length} claims, each with where it came from`}>
          <ul className="space-y-3 text-sm">
            {p.sources.map((s, i) => (
              <li key={i} className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{s.claim}</p>
                  <p className="text-[#5B6270]">{s.source} · {s.date} · Covers: {s.scope}</p>
                </div>
                <EvidenceChip e={s.level} />
              </li>
            ))}
          </ul>
        </Layer>
      </section>
    </div>
  );
}
