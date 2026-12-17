import Link from "next/link";
import Nav from "@/components/Nav";
import LightFooter from "@/components/LightFooter";

export const metadata = {
  title: "How we score",
  description:
    "How BioLens reads a product's materials, scores them, and keeps every rating sourced, dated and on the record.",
};

const METHOD_VERSION = "1.1";
const METHOD_DATE = "16 December 2026";

const bands = [
  { label: "Bio-based", range: "0 to 20", note: "Made from plants or other renewable biological sources." },
  { label: "Bridge", range: "21 to 50", note: "Mixed or transitional materials." },
  { label: "Synthetic", range: "51 to 80", note: "Mostly made from oil and gas." },
  { label: "Petrochemical", range: "81 to 100", note: "Almost entirely made from oil and gas." },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="text-xl font-bold text-[#0E7490] mb-3">{title}</h2>
      <div className="space-y-3 text-sm text-[#1F2328] leading-relaxed">{children}</div>
    </section>
  );
}

export default function MethodologyPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#0F1B2D]" style={{ fontFamily: "var(--font-manrope)" }}>
      <Nav />

      <main className="max-w-3xl mx-auto px-4 py-12">
        <p className="text-xs uppercase tracking-widest text-[#5B6270] mb-2">
          Method version {METHOD_VERSION} · effective {METHOD_DATE}
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">How we score</h1>
        <p className="text-[#4A5260] text-base leading-relaxed mb-12">
          BioLens tells you what a product is made of and how much of it comes from oil and gas. Here is exactly how we
          get there, and how we keep every answer on the record.
        </p>

        <Section title="1. What we record">
          <p>For each product we record:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <span className="font-medium">What it is:</span> its name, brand, barcode where one exists, and the
              retailer page we found it on.
            </li>
            <li>
              <span className="font-medium">What it says it&apos;s made of:</span> the materials on its own label or
              listing, with any percentages given, and where that information came from.
            </li>
            <li>
              <span className="font-medium">What&apos;s known about each material:</span> whether it comes from oil and
              gas or from plants, and its scores.
            </li>
          </ul>
          <p>
            We don&apos;t lab-test products. We report what a product&apos;s own disclosures say and what is documented
            about each material.
          </p>
        </Section>

        <Section title="2. Reading what it's made of">
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <span className="font-medium">Stated percentages</span> (&quot;60% cotton, 40% polyester&quot;) are used
              as given. Items with several parts, such as a shell, fill and lining, are combined so they add up to 100%.
            </li>
            <li>
              <span className="font-medium">Lists without percentages</span> are matched to materials by name,
              ingredient name and known aliases, keeping each one&apos;s place on the label.
            </li>
            <li>
              <span className="font-medium">Missing percentages</span> are estimated from label order: the first-listed
              material gets the largest share. These are marked as estimates, not verified.
            </li>
            <li>
              If we can&apos;t match enough of a label, we don&apos;t score the product. It shows as &quot;not
              disclosed&quot; or &quot;not yet assessed&quot; instead.
            </li>
          </ul>
        </Section>

        <Section title="3. The Petroload Index">
          <p>
            Each material gets a score from 0 to 100 for how much of its makeup and processing depends on petroleum.
            Lower is better.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 not-prose">
            {bands.map((b) => (
              <div key={b.label} className="bg-white border border-[#E2DCCD] rounded-lg p-4">
                <p className="text-sm font-semibold text-[#0F1B2D]">
                  {b.label} <span className="font-normal text-[#5B6270]">· {b.range}</span>
                </p>
                <p className="text-xs text-[#4A5260] mt-1">{b.note}</p>
              </div>
            ))}
          </div>
          <p>
            Biodegradability, toxicity and microplastic scores are used where a documented assessment exists. Where
            none exists, the field stays empty and shows as &quot;not yet assessed&quot;. We don&apos;t fill gaps with
            guesses.
          </p>
        </Section>

        <Section title="4. Product scores">
          <p>
            A product&apos;s score is the average of its materials&apos; scores, weighted by each material&apos;s share
            of the product (stated, or estimated as above). A product&apos;s scores are recalculated whenever its
            materials change, and we record when.
          </p>
        </Section>

        <Section title="5. Our record">
          <p>
            BioLens keeps a permanent, dated history of every product, material and rating. Each entry names its source
            and the version of this method used to make it. Past versions are never overwritten or deleted, and each
            day&apos;s record is sealed so any later change would show.
          </p>
          <p>
            When we improve this method, we publish a new version with its own date and keep the earlier ones. This is
            version {METHOD_VERSION}, effective {METHOD_DATE}.
          </p>
        </Section>

        <Section title="6. Known limits">
          <ul className="list-disc pl-5 space-y-1.5">
            <li>Scores reflect what was disclosed on the date recorded. Undisclosed materials, coatings and processing chemicals may be missing.</li>
            <li>Estimated shares are estimates, and are labeled that way.</li>
            <li>Some materials don&apos;t have biodegradability, toxicity or microplastic assessments yet.</li>
            <li>BioLens is educational information, not medical advice.</li>
          </ul>
        </Section>

        <section className="bg-white border border-[#E2DCCD] rounded-xl p-6">
          <h2 className="text-sm font-bold text-[#1F2328] uppercase tracking-wider mb-2">
            For researchers and legal professionals
          </h2>
          <p className="text-sm text-[#4A5260] leading-relaxed">
            Dated records, sources and method documents are available on request. Contact{" "}
            <a href="mailto:eric@esandassociates.com" className="text-[#0E7490] hover:underline">
              eric@esandassociates.com
            </a>
            .
          </p>
        </section>

        <p className="mt-10 text-center text-sm">
          <Link href="/how-it-works" className="text-[#0E7490] underline underline-offset-2">
            How BioLens works
          </Link>
          <span className="text-[#5B6270]"> · </span>
          <Link href="/faq" className="text-[#0E7490] underline underline-offset-2">
            FAQ
          </Link>
        </p>
      </main>

      <LightFooter />
    </div>
  );
}
