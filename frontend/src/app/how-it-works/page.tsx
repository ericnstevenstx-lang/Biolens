import Link from "next/link";
import Nav from "@/components/Nav";
import LightFooter from "@/components/LightFooter";

const steps = [
  {
    number: 1,
    title: "Search a product",
    description:
      "Type any everyday product: a hoodie, toothbrush, rope, blanket, or cutting board.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
      </svg>
    ),
  },
  {
    number: 2,
    title: "Identify the material",
    description:
      "BioLens looks up the product and estimates its likely material composition from labels, listings, and material data.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714a2.25 2.25 0 0 0 .659 1.591L19 14.5M14.25 3.104c.251.023.501.05.75.082M19 14.5l-2.47 2.47a2.25 2.25 0 0 1-1.591.659H9.061a2.25 2.25 0 0 1-1.591-.659L5 14.5m14 0V5.846a2.25 2.25 0 0 0-1.883-2.22m-13.234 0A2.233 2.233 0 0 0 5 5.846V14.5" />
      </svg>
    ),
  },
  {
    number: 3,
    title: "Understand the classification",
    description:
      "See where the material falls on the 0 to 100 petroload scale (bio-based, bridge, synthetic, or petrochemical) and what that means.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6Z" />
      </svg>
    ),
  },
  {
    number: 4,
    title: "Discover alternatives",
    description:
      "BioLens shows you better material options so you can make more informed choices.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
      </svg>
    ),
  },
  {
    number: 5,
    title: "Assess health risks",
    description:
      "See endocrine disruption, carcinogenicity, microplastic shedding, and chemical exposure pathways for each material.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
      </svg>
    ),
  },
  {
    number: 6,
    title: "Understand economic impact",
    description:
      "Capital flow analysis shows tariff exposure, foreign supply chain leakage, and domestic production alternatives.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    ),
  },
  {
    number: 7,
    title: "Every answer stays on the record",
    description:
      "We read what a product's own label and listing say, match each material to what's documented about it, and score it using a published method. Each rating keeps its source and the date it was made. When something changes, such as a brand updating its fabric or new research on a material, we add a new version and keep the old one. Nothing gets quietly rewritten.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
      </svg>
    ),
  },
];

const layers = [
  { name: "Petroload", description: "A 0 to 100 index of petroleum-derived content. Lower is better." },
  { name: "Health", description: "Known concerns such as endocrine disruption, carcinogenicity, and microplastic shedding, from published research and regulatory databases." },
  { name: "Capital flow", description: "Tariff exposure, foreign supply chain leakage, and domestic production options." },
  { name: "Lifecycle", description: "Biodegradability and what happens to the material after use." },
  { name: "Origin", description: "Where the material and product are likely made." },
  { name: "Alternatives", description: "Lower-petroleum materials and products that do the same job." },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#0F1B2D]">
      <Nav />

      {/* Hero */}
      <section className="max-w-3xl mx-auto px-4 pt-16 pb-10 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
          How BioLens Works
        </h1>
        <p className="text-[#4A5260] text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
          Seven steps from search to a result you can check, and the six layers every result covers.
        </p>
      </section>

      {/* Steps */}
      <section className="max-w-3xl mx-auto px-4 pb-16">
        <div className="space-y-6">
          {steps.map((step) => (
            <div
              key={step.number}
              className="relative bg-white border border-[#E2DCCD] rounded-xl p-6 flex gap-5 items-start"
            >
              {/* Step Number */}
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-[#0E7490] font-bold text-sm">
                {step.number}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[#0E7490]">{step.icon}</span>
                  <h3 className="text-lg font-semibold text-[#0F1B2D]">
                    {step.title}
                  </h3>
                </div>
                <p className="text-[#4A5260] text-sm leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Divider between core steps and intelligence layers */}
        <div className="flex items-center gap-4 my-10">
          <div className="flex-1 h-px bg-[#E7E2D6]" />
          <span className="text-xs text-[#5B6270] uppercase tracking-widest">Intelligence Layers</span>
          <div className="flex-1 h-px bg-[#E7E2D6]" />
        </div>

        {/* Note about intelligence layers */}
        <p className="text-center text-[#4A5260] text-sm mb-6">
          Every result is organized into the same six intelligence layers shown on the home page.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
          {layers.map((l) => (
            <div key={l.name} className="bg-white border border-[#E2DCCD] rounded-lg p-4">
              <p className="text-sm font-semibold text-[#0E7490] mb-1">{l.name}</p>
              <p className="text-xs text-[#4A5260] leading-relaxed">{l.description}</p>
            </div>
          ))}
        </div>
        <p className="text-center text-[#5B6270] text-xs leading-relaxed max-w-2xl mx-auto">
          Petroload bands: bio-based 20 or less, bridge 21 to 50, synthetic 51 to 80, petrochemical above 80.
          Scores are educational estimates based on publicly available data and material chemistry.{" "}
          <Link href="/methodology" className="text-[#0E7490] underline underline-offset-2">How we score</Link>
        </p>
      </section>

      {/* CTA */}
      <section className="max-w-3xl mx-auto px-4 pb-20 text-center">
        <h2 className="text-2xl font-bold mb-3">Ready to try it?</h2>
        <p className="text-[#4A5260] text-sm mb-6">
          Search any product and see what it&apos;s really made of.
        </p>
        <Link
          href="/"
          className="inline-block px-8 py-3 bg-[#0E7490] hover:bg-[#0B5E75] text-white font-semibold text-sm rounded-lg transition-colors"
        >
          Try BioLens Now
        </Link>
      </section>

      <LightFooter />
    </div>
  );
}
