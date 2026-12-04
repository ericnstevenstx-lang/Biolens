import Link from "next/link";
import { search } from "../_lib/fixtures";
import { Card, DisclosureBadge, SourcePill } from "../_components/ui";
import LabelSubmit from "./LabelSubmit";

export default async function MatchPage({ searchParams }: { searchParams: Promise<{ q?: string; scan?: string }> }) {
  const { q = "", scan } = await searchParams;
  const { products, guide } = search(q);

  return (
    <div className="space-y-6">
      <form action="/beta/search" className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="q" className="sr-only">Product, barcode or link</label>
        <input id="q" name="q" defaultValue={q} autoComplete="off" placeholder="Product, barcode numbers or store link"
          className="flex-1 rounded-lg border border-[#CFC8B8] bg-white px-4 py-3 outline-none focus:border-[#0E7490] focus:ring-2 focus:ring-[#0E7490]/20" />
        <button className="rounded-lg bg-[#0E7490] px-5 py-3 font-semibold text-white">Search</button>
      </form>

      {scan && (
        <Card className="p-4 text-sm text-[#4A5260]">
          Camera scanning comes with the phone app. For now, type the numbers printed under the barcode. Try <Link className="text-[#0E7490] underline" href="/beta/search?q=00810000000017">00810000000017</Link>.
        </Card>
      )}

      {q && products.length > 0 && (
        <section>
          <h1 className="text-sm font-semibold uppercase tracking-wider text-[#5B6270]">
            {products.length === 1 ? "Exact match" : `${products.length} exact matches`}
          </h1>
          <p className="mt-1 text-sm text-[#5B6270]">Check the size and color against what you&apos;re holding.</p>
          <div className="mt-3 grid gap-3">
            {products.map(p => (
              <Link key={p.id} href={`/beta/p/${p.id}`} className="block">
                <Card className="p-4 hover:border-[#0E7490] transition">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0F1B2D]">{p.brand} {p.name}</p>
                      <p className="text-sm text-[#5B6270]">{p.variant}{p.gtin ? ` · ${p.gtin}` : ""}</p>
                    </div>
                    <DisclosureBadge p={p} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Array.from(new Set(p.parts.map(x => x.source))).map(s => <SourcePill key={s} s={s} />)}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {q && guide && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#5B6270]">Material guide</h2>
          <p className="mt-1 text-sm text-[#5B6270]">This explains the material in general. It is not a result for any one product.</p>
          <Card className="mt-3 p-4">
            <div className="flex items-center gap-2"><p className="font-semibold text-[#0F1B2D]">{guide.title}</p><SourcePill s={guide.source} /></div>
            <p className="mt-1 text-sm text-[#4A5260]">{guide.body}</p>
          </Card>
        </section>
      )}

      {q && products.length === 0 && (
        <section className="space-y-3">
          <h1 className="text-lg font-semibold text-[#0F1B2D]">We don&apos;t have &quot;{q}&quot; yet.</h1>
          <p className="text-sm text-[#4A5260]">
            We won&apos;t guess from a similar product, because a close match can have a different blend. Send the label and we&apos;ll add it.
          </p>
          <LabelSubmit q={q} />
        </section>
      )}

      {!q && !scan && (
        <p className="text-sm text-[#5B6270]">
          Try <Link className="text-[#0E7490] underline" href="/beta/search?q=bath+towel">bath towel</Link>,{" "}
          <Link className="text-[#0E7490] underline" href="/beta/search?q=sheet+set">sheet set</Link> or{" "}
          <Link className="text-[#0E7490] underline" href="/beta/search?q=polyester">polyester</Link>.
        </p>
      )}
    </div>
  );
}
