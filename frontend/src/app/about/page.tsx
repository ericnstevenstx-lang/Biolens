import Link from "next/link";
import Nav from "@/components/Nav";
import LightFooter from "@/components/LightFooter";
import { getSiteStats, fmt } from "@/lib/stats";

// Re-read live database counts at most once a day.
export const revalidate = 86400;

const dimensions = [
  {
    name: "Petroload Index",
    description: "How petroleum-dependent is this product?",
  },
  {
    name: "Health Effects",
    description: "Endocrine disruption, carcinogenicity, microplastic exposure",
  },
  {
    name: "Capital Flow",
    description:
      "Where does your money actually go? Tariff exposure, foreign leakage",
  },
  {
    name: "Lifecycle Intelligence",
    description: "Recyclability, biodegradability, end-of-life pathway",
  },
  {
    name: "Origin Intelligence",
    description: "Where was this made? Supply chain transparency",
  },
  {
    name: "Material Alternatives",
    description: "Better options exist. We show you what they are.",
  },
];

const dataSources = [
  "Published research and regulatory databases (EPA, ECHA, IARC)",
  "Open Food Facts, Open Beauty Facts, and web-sourced product data",
  "Neo4j material relationship graph for alternative discovery",
];

const ecosystem = [
  {
    name: "Now We Evolve",
    tagline: "The movement",
    href: "https://www.nowweevolve.com",
  },
  {
    name: "Bioeconomy Foundation",
    tagline: "The research",
    href: "https://www.thebioeconomyfoundation.org",
  },
  {
    name: "American Fiber Group",
    tagline: "The industry",
    href: "https://www.americanfibergroup.com",
  },
  {
    name: "Sane Goods",
    tagline: "The store",
    href: "https://sanegoods.com",
  },
  {
    name: "Evolution Mine",
    tagline: "The book",
    href: "https://www.amazon.com/dp/B0G4RNJ5Y7",
  },
];

export default async function AboutPage() {
  const stats = await getSiteStats();
  const dataPoints = [
    { value: fmt(stats.materials), label: "materials classified by petroleum dependency" },
    { value: fmt(stats.concernAssessments), label: `health concern assessments across ${stats.concernCategories} categories` },
    { value: fmt(stats.sourcedProducts), label: "real products indexed from open databases and retailers" },
    { value: fmt(stats.tariffComparisons), label: "tariff comparisons for economic impact analysis" },
  ];
  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#0F1B2D]">
      <Nav />

      <main className="max-w-3xl mx-auto px-4 pt-16 pb-20">
        {/* Title */}
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-10 text-center">
          About BioLens
        </h1>

        {/* Mission */}
        <section className="mb-14">
          <h2 className="text-xl font-bold text-[#0E7490] mb-4">Our Mission</h2>
          <div className="space-y-4 text-[#4A5260] text-sm leading-relaxed">
            <p>
              BioLens exists to make the invisible visible. Every product you buy is made of materials, and those materials have consequences for your health, your economy, and your planet.
            </p>
            <p>
              We built BioLens to answer one simple question: <span className="text-[#0F1B2D] font-medium">What is this really made of?</span>
            </p>
            <p>
              We don&apos;t guess and we don&apos;t erase. Every answer BioLens gives is sourced, dated and kept, so you can trust it today and check it later.
            </p>
          </div>
        </section>

        {/* What We Do */}
        <section className="mb-14">
          <h2 className="text-xl font-bold text-[#0E7490] mb-4">What We Do</h2>
          <p className="text-[#4A5260] text-sm leading-relaxed mb-6">
            BioLens is a material intelligence engine. We analyze products across six intelligence layers:
          </p>
          <div className="space-y-3">
            {dimensions.map((dim, i) => (
              <div
                key={dim.name}
                className="bg-white border border-[#E2DCCD] rounded-lg p-4 flex gap-4 items-start"
              >
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-[#0E7490] font-bold text-xs">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#0F1B2D]">{dim.name}</p>
                  <p className="text-xs text-[#5B6270] mt-0.5">{dim.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Our Data */}
        <section className="mb-14">
          <h2 className="text-xl font-bold text-[#0E7490] mb-4">Our Data</h2>
          <p className="text-[#4A5260] text-sm leading-relaxed mb-6">
            BioLens intelligence is built on:
          </p>

          {/* Stats grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {dataPoints.map((dp) => (
              <div
                key={dp.value}
                className="bg-white border border-[#E2DCCD] rounded-lg p-5 text-center"
              >
                <p className="text-2xl font-bold text-[#0E7490]">{dp.value}</p>
                <p className="text-xs text-[#5B6270] mt-1 leading-snug">{dp.label}</p>
              </div>
            ))}
          </div>
          {stats.asOf && (
            <p className="text-xs text-[#6B7280] text-center -mt-2 mb-6">Live counts, updated {stats.asOf}</p>
          )}

          <ul className="space-y-2 text-sm text-[#4A5260]">
            {dataSources.map((src) => (
              <li key={src} className="flex items-start gap-2">
                <span className="text-[#0E7490] mt-0.5">&#8226;</span>
                <span>{src}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Independence */}
        <section className="mb-14">
          <h2 className="text-xl font-bold text-[#0E7490] mb-4">Independence</h2>
          <p className="text-[#4A5260] text-sm leading-relaxed">
            BioLens is not sponsored by any brand, retailer, or manufacturer. Alternatives may link to Sane Goods, a store in the same ecosystem, but no brand or store can pay to change a score. Our assessments are derived from published research, regulatory data, and material science, not marketing claims.
          </p>
        </section>

        {/* Part of the Ecosystem */}
        <section className="mb-8">
          <h2 className="text-xl font-bold text-[#0E7490] mb-4">Part of the Ecosystem</h2>
          <p className="text-[#4A5260] text-sm leading-relaxed mb-6">
            BioLens is part of a broader movement to shift the economy from petrochemical dependency to bio-based production.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {ecosystem.map((org) => (
              <a
                key={org.name}
                href={org.href}
                target="_blank"
                rel="noopener"
                className="bg-white border border-[#E2DCCD] rounded-lg p-5 hover:border-cyan-500/40 transition-colors group"
              >
                <p className="text-sm font-semibold text-[#0F1B2D] group-hover:text-[#0E7490] transition-colors">
                  {org.name}
                </p>
                <p className="text-xs text-[#5B6270] mt-1">{org.tagline}</p>
              </a>
            ))}
          </div>
        </section>
      </main>

      <LightFooter />
    </div>
  );
}
