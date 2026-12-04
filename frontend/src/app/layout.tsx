import type { Metadata, Viewport } from "next";
import { Manrope, Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", weight: ["400","500","600","700","800"], display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", weight: ["400","500","600"], display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", weight: ["400","500","600","700"], style: ["normal","italic"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "BioLens - Material Intelligence", template: "%s | BioLens" },
  description: "Reveal the hidden petrochemical, origin, and lifecycle systems behind everyday products.",
  openGraph: {
    title: "BioLens - Material Intelligence",
    description: "See what products are really made of. Analyze materials, health risks, tariff exposure, and lifecycle impact.",
    images: [{ url: "/assets/biolens light.png", width: 1400, height: 930, alt: "BioLens Material Intelligence" }],
    siteName: "BioLens",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BioLens - Material Intelligence",
    description: "See what products are really made of.",
    images: ["/assets/biolens light.png"],
  },
};

export const viewport: Viewport = { themeColor: "#0F1B2D" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} ${inter.variable} ${playfair.variable}`}>
      <body className="font-inter antialiased bg-[#FAF8F3] text-[#1F2328]">
        {children}
      </body>
    </html>
  );
}
