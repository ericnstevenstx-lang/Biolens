import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Beta prototype",
  robots: { index: false, follow: false },
};

export default function BetaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1F2328] font-inter">
      <header className="bg-[#0F1B2D] text-white">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center justify-between">
          <Link href="/beta" className="flex items-center gap-2 font-manrope font-bold tracking-tight">
            BioLens
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-200">Beta</span>
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/beta/search" className="hover:text-cyan-200">Search</Link>
            <Link href="/beta/switches" className="hover:text-cyan-200">My switches</Link>
          </nav>
        </div>
      </header>
      <div className="bg-[#FFF4D6] text-[#6B4E00] text-xs">
        <div className="mx-auto max-w-5xl px-4 py-1.5">
          Prototype with fictional towel and bedding examples. No product, brand or number on these pages is real.
        </div>
      </div>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">{children}</main>
      <footer className="border-t border-[#E7E2D6] mt-16">
        <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-[#5B6270] space-y-2">
          <p>BioLens is free. We do not track you. Anything you save stays in this browser unless you choose to share it.</p>
          <p>
            Why this exists: <span className="italic">Evolution Mine: Genesis</span> by Eric Stevens.{" "}
            <Link href="/about" className="text-[#0E7490] underline underline-offset-2">About BioLens</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
