import Link from "next/link";
import { byId, fossilShare } from "./_lib/fixtures";
import { Card, LabelCard, SourcePill } from "./_components/ui";

export default function BetaHome() {
  const ex = byId("cloudline-pile-towel")!;
  const better = byId("prairie-cotton-towel")!;
  return (
    <div className="space-y-12">
      <section className="max-w-2xl">
        <h1 className="font-manrope text-3xl sm:text-4xl font-bold tracking-tight text-[#0F1B2D]">
          See what it&apos;s made of. Compare what you could buy instead.
        </h1>
        <p className="mt-3 text-[#4A5260]">Start with towels and bedding. Search a product, paste a store link, or type the numbers under the barcode.</p>
        <form action="/beta/search" className="mt-6 flex flex-col sm:flex-row gap-2">
          <label htmlFor="q" className="sr-only">Product, barcode or link</label>
          <input
            id="q" name="q" autoComplete="off"
            placeholder="e.g. Cloudline bath towel, or 00810000000024"
            className="flex-1 rounded-lg border border-[#CFC8B8] bg-white px-4 py-3 text-base outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20"
          />
          <button className="rounded-lg bg-[#0E7490] px-5 py-3 font-semibold text-white hover:bg-[#0B5E75]">Search</button>
        </form>
        <Link href="/beta/search?scan=1" className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[#0E7490]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M11 8v8M15 8v8M18 8v8" /></svg>
          Scan a barcode
        </Link>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#5B6270]">Example (fictional products)</h2>
        <Card className="mt-3 p-5 sm:p-6">
          <div className="grid gap-6 md:grid-cols-[1fr_1.3fr]">
            <div>
              <p className="text-sm text-[#5B6270]">The label says</p>
              <div className="mt-2"><LabelCard p={ex} /></div>
            </div>
            <div className="space-y-3">
              <p className="text-lg font-semibold text-[#0F1B2D]">&quot;100% cotton&quot; only covers the loops you touch.</p>
              <p className="text-[#4A5260]">
                The backing it&apos;s woven into isn&apos;t on the label, so BioLens can&apos;t call this towel all cotton. A missing answer is not a clean result.
              </p>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-[#5B6270]">Pile</span><SourcePill s="plant" />
                <span className="ml-2 text-[#5B6270]">Backing</span><SourcePill s="unknown" />
              </div>
              <p className="text-sm text-[#4A5260]">
                {better.brand} says cotton in every part ({fossilShare(better)}% fossil fiber) for $2.50 more, at a different store.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link href={`/beta/p/${ex.id}`} className="rounded-lg bg-[#0E7490] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B5E75]">See the full result</Link>
                <Link href={`/beta/compare/${ex.id}`} className="rounded-lg border border-[#0E7490] px-4 py-2.5 text-sm font-semibold text-[#0E7490] hover:bg-[#E6F3F6]">Compare replacements</Link>
              </div>
            </div>
          </div>
        </Card>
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

      <section className="max-w-2xl text-sm text-[#4A5260] space-y-2">
        <h2 className="font-semibold text-[#0F1B2D]">How BioLens decides</h2>
        <p>We read the label and the maker&apos;s own statements, and say which is which. Where something isn&apos;t disclosed, we say so instead of guessing.</p>
        <p>Replacements must do the same job. They are ranked by how fully they disclose, then by how much fossil fiber they contain, then by price per year of use. A store connected to BioLens is ranked by the same rules and can lose.</p>
        <p>Every reason to switch counts the same here: family health, buying closer to home, things that last, knowing what you bought, less plastic, steadier prices.</p>
      </section>
    </div>
  );
}
