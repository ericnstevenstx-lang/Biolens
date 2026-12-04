// BioLens beta prototype: labeled fixtures.
// Every product, brand and retailer below is fictional and exists only to
// exercise the flow. Nothing here is a measurement. See BETA_PROTOTYPE.md
// for which live field each value would come from.

export type Source = "plant" | "fossil" | "regenerated" | "unknown";
export type Behavior = "breaks-down" | "sheds-persists" | "unknown";
export type EvidenceLevel = "label" | "maker" | "test" | "estimate" | "missing";

export interface Part {
  part: string;            // "Whole towel", "Pile (loops)", "Backing", "Fill"
  material: string | null; // null = not disclosed
  pct: number | null;      // null = not disclosed
  source: Source;
  behavior: Behavior;
  evidence: EvidenceLevel;
}

export interface Origin {
  grown: string | null;
  processed: string | null;
  assembled: string | null;
}

export interface Retailer {
  name: string;
  affiliated: boolean;     // true only for Sane Goods
  searchTerms: string;     // pre-store buying path: exact terms to search
  test?: boolean;          // TEST inventory, not saleable
}

export interface Product {
  id: string;
  fn: string;              // function key: same key = same job
  fnLabel: string;
  name: string;
  brand: string;
  variant: string;
  gtin: string | null;
  match: "exact" | "material";
  labelDate: string | null;
  labelLines: string[];    // what the physical or listing label says
  parts: Part[];
  disclosure: "full" | "partial" | "none";
  origin: Origin;
  finishing: string | null;   // null = not disclosed
  dimensions: string | null;
  serviceLifeYears: { value: number; basis: string } | null;
  price: number | null;
  unitsPerPack: number;
  retailer: Retailer;
  petroloadBand: "bio-based" | "bridge" | "synthetic" | "petrochemical" | null;
  sources: { claim: string; source: string; date: string; scope: string; level: EvidenceLevel }[];
}

export interface Verdict {
  fn: string;
  forId: string;           // the product the shopper started from
  winnerId: string | null; // null = no clear winner / no suitable replacement
  headline: string;
  tradeoff: string;
  rule: string;            // which ranking rule decided it
}

const T = (s: string) => `Search "${s}"`;

export const PRODUCTS: Product[] = [
  // ── Scenario 1: bath towels, the handoff's incomplete-disclosure case ──
  {
    id: "harbor-bath-towel",
    fn: "bath-towel-27x54", fnLabel: "Bath towel, about 27 x 54 in",
    name: "Everyday Bath Towel", brand: "Harbor Mills", variant: "27 x 54 in, Slate",
    gtin: "00810000000017", match: "exact", labelDate: "Oct 2026",
    labelLines: ["80% COTTON / 20% POLYESTER", "EXCLUSIVE OF DECORATION", "MADE IN INDIA", "MACHINE WASH WARM"],
    parts: [
      { part: "Whole towel", material: "Cotton", pct: 80, source: "plant", behavior: "breaks-down", evidence: "label" },
      { part: "Whole towel", material: "Polyester", pct: 20, source: "fossil", behavior: "sheds-persists", evidence: "label" },
    ],
    disclosure: "full",
    origin: { grown: null, processed: "India", assembled: "India" },
    finishing: null, dimensions: "27 x 54 in", serviceLifeYears: { value: 3, basis: "Category estimate for blended terry with weekly washing" },
    price: 12.99, unitsPerPack: 1,
    retailer: { name: "Northfield Home", affiliated: false, searchTerms: T("Harbor Mills Everyday Bath Towel 27x54") },
    petroloadBand: "bridge",
    sources: [
      { claim: "80% cotton, 20% polyester across the whole towel", source: "Sewn-in label (photo)", date: "Oct 2026", scope: "This SKU and color", level: "label" },
      { claim: "Made in India", source: "Sewn-in label (photo)", date: "Oct 2026", scope: "Assembly only", level: "label" },
      { claim: "About 3 years of service life", source: "BioLens category estimate", date: "Dec 2026", scope: "Blended terry towels", level: "estimate" },
    ],
  },
  {
    id: "cloudline-pile-towel",
    fn: "bath-towel-27x54", fnLabel: "Bath towel, about 27 x 54 in",
    name: "100% Cotton Pile Bath Towel", brand: "Cloudline", variant: "27 x 54 in, White",
    gtin: "00810000000024", match: "exact", labelDate: "Nov 2026",
    labelLines: ["100% COTTON PILE", "MADE IN PAKISTAN", "TUMBLE DRY LOW"],
    parts: [
      { part: "Pile (loops you touch)", material: "Cotton", pct: 100, source: "plant", behavior: "breaks-down", evidence: "label" },
      { part: "Backing (ground weave)", material: null, pct: null, source: "unknown", behavior: "unknown", evidence: "missing" },
    ],
    disclosure: "partial",
    origin: { grown: null, processed: null, assembled: "Pakistan" },
    finishing: null, dimensions: "27 x 54 in", serviceLifeYears: null,
    price: 14.99, unitsPerPack: 1,
    retailer: { name: "Aisle & Co.", affiliated: false, searchTerms: T("Cloudline 100% Cotton Pile Bath Towel") },
    petroloadBand: null,
    sources: [
      { claim: "Pile is 100% cotton", source: "Sewn-in label (photo)", date: "Nov 2026", scope: "Pile only", level: "label" },
      { claim: "Backing composition", source: "Not on label or listing", date: "Checked Dec 2026", scope: "Backing", level: "missing" },
      { claim: "Made in Pakistan", source: "Sewn-in label (photo)", date: "Nov 2026", scope: "Assembly only", level: "label" },
    ],
  },
  {
    id: "prairie-cotton-towel",
    fn: "bath-towel-27x54", fnLabel: "Bath towel, about 27 x 54 in",
    name: "All-Cotton Bath Towel", brand: "Prairie Thread", variant: "27 x 54 in, Natural",
    gtin: "00810000000031", match: "exact", labelDate: "Sep 2026",
    labelLines: ["100% COTTON (PILE AND GROUND)", "COTTON GROWN IN USA", "YARN SPUN IN USA", "WOVEN AND SEWN IN GUATEMALA"],
    parts: [
      { part: "Pile (loops)", material: "Cotton", pct: 100, source: "plant", behavior: "breaks-down", evidence: "label" },
      { part: "Backing (ground weave)", material: "Cotton", pct: 100, source: "plant", behavior: "breaks-down", evidence: "label" },
    ],
    disclosure: "full",
    origin: { grown: "Texas, USA", processed: "North Carolina, USA (yarn)", assembled: "Guatemala" },
    finishing: "No softener finish (maker statement)", dimensions: "27 x 54 in",
    serviceLifeYears: { value: 4, basis: "Maker care guide, weekly washing" },
    price: 17.49, unitsPerPack: 1,
    retailer: { name: "Westbrook Goods", affiliated: false, searchTerms: T("Prairie Thread All-Cotton Bath Towel 27x54") },
    petroloadBand: "bio-based",
    sources: [
      { claim: "100% cotton in pile and ground", source: "Sewn-in label (photo)", date: "Sep 2026", scope: "Whole towel", level: "label" },
      { claim: "Fiber grown in Texas, yarn spun in North Carolina", source: "Maker origin statement", date: "Sep 2026", scope: "Fiber and yarn", level: "maker" },
      { claim: "No softener finish", source: "Maker product page", date: "Sep 2026", scope: "Finishing", level: "maker" },
    ],
  },
  {
    id: "sanegoods-hemp-towel",
    fn: "bath-towel-27x54", fnLabel: "Bath towel, about 27 x 54 in",
    name: "Hemp-Cotton Bath Towel", brand: "Sane Goods", variant: "27 x 52 in, Oat",
    gtin: null, match: "exact", labelDate: null,
    labelLines: ["55% HEMP / 45% COTTON", "MADE IN PORTUGAL"],
    parts: [
      { part: "Whole towel", material: "Hemp", pct: 55, source: "plant", behavior: "breaks-down", evidence: "maker" },
      { part: "Whole towel", material: "Cotton", pct: 45, source: "plant", behavior: "breaks-down", evidence: "maker" },
    ],
    disclosure: "full",
    origin: { grown: "Romania (hemp)", processed: "Portugal", assembled: "Portugal" },
    finishing: null, dimensions: "27 x 52 in",
    serviceLifeYears: { value: 5, basis: "Supplier claim, not yet tested" },
    price: 26.0, unitsPerPack: 1,
    retailer: { name: "Sane Goods", affiliated: true, test: true, searchTerms: T("Sane Goods hemp cotton bath towel") },
    petroloadBand: "bio-based",
    sources: [
      { claim: "55% hemp, 45% cotton", source: "Supplier spec sheet", date: "Nov 2026", scope: "Whole towel", level: "maker" },
      { claim: "5-year service life", source: "Supplier claim", date: "Nov 2026", scope: "Durability", level: "maker" },
    ],
  },

  // ── Scenario 2: sheets, a price premium explained by service life ──
  {
    id: "restwell-microfiber-queen",
    fn: "sheet-set-queen", fnLabel: "Sheet set, queen",
    name: "Microfiber Sheet Set", brand: "Restwell", variant: "Queen, 4 pieces, Gray",
    gtin: "00810000000048", match: "exact", labelDate: "Aug 2026",
    labelLines: ["100% POLYESTER MICROFIBER", "MADE IN CHINA"],
    parts: [{ part: "All pieces", material: "Polyester microfiber", pct: 100, source: "fossil", behavior: "sheds-persists", evidence: "label" }],
    disclosure: "full",
    origin: { grown: null, processed: "China", assembled: "China" },
    finishing: "Brushed finish (listing)", dimensions: "Queen, 15 in pockets",
    serviceLifeYears: { value: 2, basis: "Category estimate for brushed microfiber" },
    price: 24.99, unitsPerPack: 1,
    retailer: { name: "Northfield Home", affiliated: false, searchTerms: T("Restwell Microfiber Sheet Set Queen") },
    petroloadBand: "petrochemical",
    sources: [
      { claim: "100% polyester microfiber", source: "Package label (photo)", date: "Aug 2026", scope: "All pieces", level: "label" },
      { claim: "About 2 years of service life", source: "BioLens category estimate", date: "Dec 2026", scope: "Brushed microfiber", level: "estimate" },
    ],
  },
  {
    id: "harvest-percale-queen",
    fn: "sheet-set-queen", fnLabel: "Sheet set, queen",
    name: "Cotton Percale Sheet Set", brand: "Harvest Percale", variant: "Queen, 4 pieces, White",
    gtin: "00810000000055", match: "exact", labelDate: "Oct 2026",
    labelLines: ["100% COTTON PERCALE", "COTTON GROWN IN USA", "WOVEN AND SEWN IN INDIA"],
    parts: [{ part: "All pieces", material: "Cotton", pct: 100, source: "plant", behavior: "breaks-down", evidence: "label" }],
    disclosure: "full",
    origin: { grown: "USA", processed: "India", assembled: "India" },
    finishing: "No wrinkle-resist finish (maker statement)", dimensions: "Queen, 15 in pockets",
    serviceLifeYears: { value: 5, basis: "Maker care guide" },
    price: 64.0, unitsPerPack: 1,
    retailer: { name: "Westbrook Goods", affiliated: false, searchTerms: T("Harvest Percale Cotton Sheet Set Queen") },
    petroloadBand: "bio-based",
    sources: [
      { claim: "100% cotton", source: "Package label (photo)", date: "Oct 2026", scope: "All pieces", level: "label" },
      { claim: "No wrinkle-resist finish", source: "Maker product page", date: "Oct 2026", scope: "Finishing", level: "maker" },
    ],
  },
  {
    id: "fieldflax-linen-queen",
    fn: "sheet-set-queen", fnLabel: "Sheet set, queen",
    name: "Stonewashed Linen Sheet Set", brand: "Field & Flax", variant: "Queen, 4 pieces, Sand",
    gtin: "00810000000062", match: "exact", labelDate: "Jul 2026",
    labelLines: ["100% LINEN (FLAX)", "FLAX GROWN IN FRANCE", "WOVEN AND SEWN IN LITHUANIA"],
    parts: [{ part: "All pieces", material: "Linen (flax)", pct: 100, source: "plant", behavior: "breaks-down", evidence: "label" }],
    disclosure: "full",
    origin: { grown: "France", processed: "Lithuania", assembled: "Lithuania" },
    finishing: "Stonewashed, no resin (maker statement)", dimensions: "Queen, 15 in pockets",
    serviceLifeYears: { value: 10, basis: "Maker care guide" },
    price: 139.0, unitsPerPack: 1,
    retailer: { name: "Linden Supply", affiliated: false, searchTerms: T("Field & Flax Stonewashed Linen Sheet Set Queen") },
    petroloadBand: "bio-based",
    sources: [
      { claim: "100% linen", source: "Package label (photo)", date: "Jul 2026", scope: "All pieces", level: "label" },
      { claim: "10-year service life", source: "Maker care guide", date: "Jul 2026", scope: "Durability", level: "maker" },
    ],
  },

  // ── Scenario 3: missing origin, and a regenerated (bridge) material ──
  {
    id: "lumen-bamboo-towel",
    fn: "bath-towel-27x54", fnLabel: "Bath towel, about 27 x 54 in",
    name: "Bamboo Bath Towel", brand: "Lumen", variant: "27 x 54 in, Mist",
    gtin: "00810000000079", match: "exact", labelDate: "Nov 2026",
    labelLines: ["70% RAYON FROM BAMBOO / 30% COTTON"],
    parts: [
      { part: "Whole towel", material: "Rayon (viscose) from bamboo", pct: 70, source: "regenerated", behavior: "breaks-down", evidence: "label" },
      { part: "Whole towel", material: "Cotton", pct: 30, source: "plant", behavior: "breaks-down", evidence: "label" },
    ],
    disclosure: "full",
    origin: { grown: null, processed: null, assembled: null },
    finishing: null, dimensions: "27 x 54 in", serviceLifeYears: null,
    price: 19.99, unitsPerPack: 1,
    retailer: { name: "Aisle & Co.", affiliated: false, searchTerms: T("Lumen Bamboo Bath Towel") },
    petroloadBand: "bridge",
    sources: [
      { claim: "70% rayon from bamboo, 30% cotton", source: "Hang tag (photo)", date: "Nov 2026", scope: "Whole towel", level: "label" },
      { claim: "Country of origin", source: "Not on tag or listing", date: "Checked Dec 2026", scope: "All stages", level: "missing" },
    ],
  },

  // ── Scenario 4: no suitable replacement ──
  {
    id: "calmweight-blanket",
    fn: "weighted-blanket-15lb", fnLabel: "Weighted blanket, 15 lb",
    name: "Weighted Blanket", brand: "CalmWeight", variant: "15 lb, 48 x 72 in",
    gtin: "00810000000086", match: "exact", labelDate: "Oct 2026",
    labelLines: ["SHELL: 100% POLYESTER", "FILL: GLASS BEADS, POLYESTER BATTING", "MADE IN CHINA"],
    parts: [
      { part: "Shell", material: "Polyester", pct: 100, source: "fossil", behavior: "sheds-persists", evidence: "label" },
      { part: "Fill", material: "Glass beads", pct: null, source: "unknown", behavior: "unknown", evidence: "label" },
      { part: "Fill", material: "Polyester batting", pct: null, source: "fossil", behavior: "sheds-persists", evidence: "label" },
    ],
    disclosure: "partial",
    origin: { grown: null, processed: "China", assembled: "China" },
    finishing: null, dimensions: "48 x 72 in, 15 lb", serviceLifeYears: null,
    price: 59.99, unitsPerPack: 1,
    retailer: { name: "Northfield Home", affiliated: false, searchTerms: T("CalmWeight Weighted Blanket 15 lb") },
    petroloadBand: "synthetic",
    sources: [
      { claim: "Polyester shell, glass bead and polyester fill", source: "Law label (photo)", date: "Oct 2026", scope: "Shell and fill", level: "label" },
      { claim: "Fill percentages", source: "Not on label", date: "Checked Dec 2026", scope: "Fill", level: "missing" },
    ],
  },
];

export const VERDICTS: Verdict[] = [
  {
    fn: "bath-towel-27x54", forId: "cloudline-pile-towel", winnerId: "prairie-cotton-towel",
    headline: "Prairie Thread discloses cotton in every part, for $2.50 more.",
    tradeoff: "Harbor Mills discloses its full blend (80% cotton, 20% polyester). Cloudline only discloses the loops you touch, so its backing could be anything. Prairie Thread is the only one documented as all cotton.",
    rule: "Full disclosure first, then lowest fossil share, then price per year of use.",
  },
  {
    fn: "bath-towel-27x54", forId: "harbor-bath-towel", winnerId: "prairie-cotton-towel",
    headline: "Prairie Thread drops the polyester for $4.50 more.",
    tradeoff: "Both are fully disclosed. Harbor Mills is 20% polyester, which sheds fibers in the wash. Prairie Thread is all cotton and rated for a year longer, so the cost per year is about the same.",
    rule: "Both fully disclosed, so lowest fossil share wins, then price per year of use.",
  },
  {
    fn: "bath-towel-27x54", forId: "lumen-bamboo-towel", winnerId: "prairie-cotton-towel",
    headline: "Prairie Thread documents where it was made. Lumen does not.",
    tradeoff: "Lumen has no fossil fiber, but 70% is rayon: bamboo pulp dissolved and re-spun with chemical processing. Neither the tag nor the listing says where. Prairie Thread costs $2.50 less and states every stage.",
    rule: "Equal on fossil share, so disclosure and origin decide.",
  },
  {
    fn: "sheet-set-queen", forId: "restwell-microfiber-queen", winnerId: "harvest-percale-queen",
    headline: "Cotton percale costs $39 more up front and about the same per year.",
    tradeoff: "Microfiber is all polyester and sheds in every wash. Cotton percale is rated for about 5 years instead of 2, so it costs $12.80 a year against $12.50. Linen lasts longest but costs the most per year.",
    rule: "Lowest fossil share, then price per year of use. Linen ranks second on cost per year.",
  },
  {
    fn: "weighted-blanket-15lb", forId: "calmweight-blanket", winnerId: null,
    headline: "No documented replacement does the same job yet.",
    tradeoff: "We could not find a 15 lb blanket with a disclosed, non-polyester shell and fill. Keeping the one you own is a reasonable choice. Asking the maker what is in the fill helps everyone who owns one.",
    rule: "No candidate with the same function and full disclosure.",
  },
];

export const MATERIAL_GUIDES: Record<string, { title: string; body: string; source: Source; behavior: Behavior }> = {
  polyester: { title: "Polyester", body: "A plastic made from oil and gas. Strong and cheap, and it sheds tiny fibers in every wash that do not break down.", source: "fossil", behavior: "sheds-persists" },
  cotton: { title: "Cotton", body: "A plant fiber. Breaks down at end of life. How it was grown and finished varies, so check the label for finishes.", source: "plant", behavior: "breaks-down" },
  linen: { title: "Linen (flax)", body: "A plant fiber from flax stalks. Very durable. Usually costs more up front and lasts longer.", source: "plant", behavior: "breaks-down" },
  hemp: { title: "Hemp", body: "A plant fiber from hemp stalks. Durable and often blended with cotton for softness.", source: "plant", behavior: "breaks-down" },
  bamboo: { title: "Bamboo rayon (viscose)", body: "Bamboo pulp dissolved with chemicals and re-spun into fiber. Plant source, chemical process. Not the same as bamboo linen.", source: "regenerated", behavior: "breaks-down" },
};

export const byId = (id: string) => PRODUCTS.find(p => p.id === id) || null;
export const sameJob = (p: Product) => PRODUCTS.filter(x => x.fn === p.fn && x.id !== p.id);
export const verdictFor = (id: string) => VERDICTS.find(v => v.forId === id) || null;

export function fossilShare(p: Product): number | null {
  // Share of the item documented as fossil. Null when any part or percentage
  // is undisclosed: a gap must never read as a clean result.
  if (p.parts.some(x => x.pct === null || x.evidence === "missing")) return null;
  // Parts that each sum to 100 (pile 100 / backing 100) count as equal components.
  const groups = new Set(p.parts.map(x => x.part));
  const componentCount = groups.size;
  let fossil = 0, total = 0;
  for (const x of p.parts) {
    const w = (x.pct || 0) / componentCount;
    total += w;
    if (x.source === "fossil") fossil += w;
  }
  return total ? Math.round((fossil / total) * 100) : null;
}

export function pricePerYear(p: Product): number | null {
  if (p.price === null || !p.serviceLifeYears) return null;
  return Math.round((p.price / p.serviceLifeYears.value) * 100) / 100;
}

export function search(q: string): { products: Product[]; guide: (typeof MATERIAL_GUIDES)[string] | null } {
  const s = q.trim().toLowerCase();
  if (!s) return { products: [], guide: null };
  const digits = s.replace(/\D/g, "");
  if (digits.length >= 8) {
    const hit = PRODUCTS.filter(p => p.gtin && p.gtin.endsWith(digits.slice(-12)));
    return { products: hit, guide: null };
  }
  const words = s.split(/\s+/).filter(w => w.length > 2);
  const products = PRODUCTS.filter(p => {
    const hay = `${p.brand} ${p.name} ${p.variant} ${p.fnLabel} ${p.parts.map(x => x.material).join(" ")}`.toLowerCase();
    return words.every(w => hay.includes(w.replace(/s$/, "")));
  });
  const guideKey = Object.keys(MATERIAL_GUIDES).find(k => s.includes(k));
  return { products, guide: guideKey ? MATERIAL_GUIDES[guideKey] : null };
}

// Illustrative community totals for My switches. Fixture, not measured.
export const COMMUNITY_FIXTURE = {
  period: "Fixture month",
  confirmedOrders: 214,
  returned: 9,
  selfReported: 388,
  byReason: [
    { reason: "Family health", n: 161 },
    { reason: "Made in the USA or region", n: 142 },
    { reason: "Lasts longer", n: 118 },
    { reason: "Full disclosure", n: 97 },
    { reason: "Less plastic", n: 93 },
    { reason: "Price stability", n: 51 },
  ],
};
