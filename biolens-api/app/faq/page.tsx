export const metadata = {
  title: "FAQ | BioLens",
  description: "Frequently asked questions about BioLens material intelligence.",
};

export default function FAQPage() {
  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100" style={{ fontFamily: "var(--font-manrope)" }}>
      {/* Nav Header */}
      <header className="sticky top-0 z-50 bg-[#070b12]/95 backdrop-blur border-b border-[#1e3a5f] h-12 flex items-center px-4 gap-6">
        <a href="/" className="text-cyan-400 font-bold text-sm" style={{ fontFamily: "var(--font-manrope)" }}>BioLens</a>
        <nav className="hidden sm:flex gap-4 ml-auto text-xs text-slate-400">
          <a href="/" className="hover:text-white transition-colors">Home</a>
          <a href="/explore" className="hover:text-white transition-colors">Explore Materials</a>
          <a href="/how-it-works" className="hover:text-white transition-colors">How It Works</a>
          <a href="/about" className="hover:text-white transition-colors">About</a>
        </nav>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-white mb-2">Frequently Asked Questions</h1>
        <p className="text-sm text-slate-400 mb-10">Everything you need to know about BioLens and how it works.</p>

        <div className="space-y-3">
          {/* Q1 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>What is BioLens?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              BioLens is a free material intelligence tool that reveals what everyday products are really made of and what that means for your health and economy. We analyze product materials, score their petroleum dependency, and assess health concerns across 14 categories so you can make informed decisions about the products you use.
            </div>
          </details>

          {/* Q2 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>How does the Petroload Index work?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              The Petroload Index scores products from 0 to 100 based on their petroleum dependency. A score of 0 means the product is fully bio-based, while a score of 100 means it is fully petrochemical. We analyze the primary materials in a product and their chemical composition to calculate this score. The index helps consumers understand how much of a product originates from fossil fuel feedstocks.
            </div>
          </details>

          {/* Q3 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>What do the health ratings mean?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              We assess materials across 14 health concern categories including endocrine disruption, carcinogenicity, microplastic shedding, and chemical exposure pathways. Ratings are derived from published research and regulatory databases, not marketing claims. Each concern category has a severity level and confidence score so you can see how strong the evidence is for each potential risk.
            </div>
          </details>

          {/* Q4 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>Is BioLens free?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              Yes. BioLens is free for consumers. We believe material transparency should be accessible to everyone. There are no paywalls, no premium tiers required for basic material intelligence, and no advertising.
            </div>
          </details>

          {/* Q5 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>Where does your data come from?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              Our material intelligence is built on published research, regulatory databases (EPA, ECHA, IARC), Open Food Facts, Open Beauty Facts, and proprietary material analysis. We index over 998 materials with 9,604 concern assessments. Our data is continuously updated as new research is published and new products are indexed.
            </div>
          </details>

          {/* Q6 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>Is this medical advice?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              No. BioLens provides material-level intelligence based on published research. It is not a medical assessment of any specific product&apos;s safety for any individual. Individual risk depends on factors like exposure duration, quantity, personal health conditions, and other variables that BioLens cannot evaluate. Consult qualified professionals for health decisions.
            </div>
          </details>

          {/* Q7 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>How do you make money?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              BioLens is currently funded independently. We have no brand sponsorships and no advertising. Alternatives may link to Sane Goods, a store in the same ecosystem, but no brand or store can pay to change a score. Future revenue may come from premium features, but core material transparency will always remain free.
            </div>
          </details>

          {/* Q8 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>Can I scan a barcode?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              Yes. BioLens supports barcode scanning to look up products directly. Enter a UPC or GTIN in the search bar, and BioLens will match it against our product database to retrieve material composition, Petroload Index, and health concern data for that product.
            </div>
          </details>

          {/* Q9 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>What is Sane Goods?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              Sane Goods is a store for everyday goods made from plants, opening in January 2027. When BioLens finds a petrochemical-heavy product, the alternatives panel can link to lower-petroleum options at Sane Goods. Sane Goods products are scored with the same BioLens method as every other product, and Sane Goods has no say over the scores.
            </div>
          </details>

          {/* Q10 */}
          <details className="group bg-[#0c1829] border border-[#1e3a5f] rounded-lg">
            <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-white flex items-center justify-between list-none">
              <span>How can I contribute?</span>
              <span className="text-cyan-400 text-lg transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="px-6 pb-5 text-sm text-slate-300 leading-relaxed border-t border-[#1e3a5f] pt-4">
              We welcome contributions from researchers, material scientists, and anyone passionate about material transparency. Contact us at{" "}
              <a href="mailto:eric@esandassociates.com" className="text-cyan-400 hover:underline">
                eric@esandassociates.com
              </a>{" "}
              if you would like to contribute material data, report inaccuracies, suggest products for indexing, or explore partnership opportunities with BioLens.
            </div>
          </details>
        </div>
      </main>

      {/* Footer */}
      <div className="border-t border-[#1a2d48] mt-12 pt-8 pb-10">
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="text-cyan-400 font-bold text-sm mb-2">BioLens</p>
            <p className="text-xs text-slate-500 leading-relaxed">See what your products are really made of. Understand materials, reduce petroleum dependency, make better choices.</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Navigate</p>
            <div className="space-y-1.5">
              <a href="/" className="block text-xs text-slate-500 hover:text-slate-300">Home</a>
              <a href="/explore" className="block text-xs text-slate-500 hover:text-slate-300">Explore Materials</a>
              <a href="/how-it-works" className="block text-xs text-slate-500 hover:text-slate-300">How It Works</a>
              <a href="/glossary" className="block text-xs text-slate-500 hover:text-slate-300">Glossary</a>
              <a href="/about" className="block text-xs text-slate-500 hover:text-slate-300">About</a>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">About</p>
            <p className="text-xs text-slate-500 leading-relaxed">BioLens is a free educational tool that helps consumers understand the materials in everyday products. No ads. No tracking. Scores are educational estimates.</p>
            <div className="flex gap-4 mt-3 text-xs text-slate-600">
              <a href="https://www.nowweevolve.com" target="_blank" rel="noopener" className="hover:text-slate-400">Now We Evolve</a>
              <a href="https://www.thebioeconomyfoundation.org" target="_blank" rel="noopener" className="hover:text-slate-400">Bioeconomy Foundation</a>
              <a href="https://sanegoods.com" target="_blank" rel="noopener" className="hover:text-slate-400">Sane Goods</a>
            </div>
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4 mt-8 pt-4 border-t border-[#1a2d48] flex justify-between text-xs text-slate-600">
          <span>2026 BioLens. Built for transparency.</span>
          <div className="flex gap-4">
            <a href="/privacy" className="hover:text-slate-400">Privacy</a>
            <a href="/terms" className="hover:text-slate-400">Terms</a>
          </div>
        </div>
      </div>
    </div>
  );
}
