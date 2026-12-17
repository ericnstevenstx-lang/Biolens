import Link from "next/link";

// Footer for pages in the light (beta) design: home, explore, results.
export default function LightFooter() {
  return (
    <footer className="mt-10 border-t border-[#E7E2D6]">
      <div className="mx-auto max-w-5xl space-y-3 px-4 py-8 text-sm text-[#5B6270]">
        <p>BioLens for iPhone and Android: $19.99 a year or $2.99 a month after a 7-day free trial, with monthly database updates.</p>
        <p>No ads, and no brand or store can pay to change a score. We do not track you.</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/explore" className="hover:text-[#0E7490]">Materials</Link>
          <Link href="/how-it-works" className="hover:text-[#0E7490]">How it works</Link>
          <Link href="/methodology" className="hover:text-[#0E7490]">How we score</Link>
          <Link href="/about" className="hover:text-[#0E7490]">About</Link>
          <Link href="/faq" className="hover:text-[#0E7490]">FAQ</Link>
          <Link href="/privacy" className="hover:text-[#0E7490]">Privacy</Link>
          <Link href="/terms" className="hover:text-[#0E7490]">Terms</Link>
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <a href="https://www.nowweevolve.com" target="_blank" rel="noopener" className="hover:text-[#0E7490]">Now We Evolve</a>
          <a href="https://www.thebioeconomyfoundation.org" target="_blank" rel="noopener" className="hover:text-[#0E7490]">Bioeconomy Foundation</a>
          <a href="https://www.americanfibergroup.com" target="_blank" rel="noopener" className="hover:text-[#0E7490]">American Fiber Group</a>
          <a href="https://sanegoods.com" target="_blank" rel="noopener" className="hover:text-[#0E7490]">Sane Goods</a>
        </p>
        <p>Why this exists: <a href="https://www.amazon.com/dp/B0G4RNJ5Y7" target="_blank" rel="noopener" className="italic text-[#0E7490]">Evolution Mine: Genesis</a> by Eric Stevens.</p>
      </div>
    </footer>
  );
}
