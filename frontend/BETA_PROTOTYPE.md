# BioLens beta prototype (towels and bedding)

Route: `/beta` (noindex). Fixture-driven, no backend calls. Every product, brand, retailer and number is fictional and labeled as such on every page.

## Screens

| Screen | Route | What it proves |
|---|---|---|
| Home | `/beta` | One field (product, barcode numbers or link), Scan barcode, a worked towel example before any account |
| Match | `/beta/search?q=` | Exact match vs material guide vs no match (with label submission). Never guesses from a similar product |
| Result | `/beta/p/[id]` | Identity, one plain implication, disclosure status, replacements above the fold, expandable layers with source/date/scope next to each claim |
| Compare | `/beta/compare/[id]` | Same-job products only. Side by side on desktop, paired rows on mobile. Verdict headline, tradeoff and ranking rule |
| Decide | on Compare (`#decide`) | Where to buy (search terms, no affiliate link), Save, I bought it (+ optional reason), Ask the maker (prefilled, copy only), Keep what I own |
| My switches | `/beta/switches` | Local only (localStorage). Considered, self-reported, confirmed (demo), returned, kept, asked. Community panel labeled illustrative |

### Scenarios covered

1. **Incomplete disclosure**: Cloudline "100% cotton pile" with an undisclosed backing. Not scored, amber notice, Ask the maker.
2. **Full blend**: Harbor Mills 80/20 cotton/polyester. Scored, loses on fossil share.
3. **Affiliated product loses**: Sane Goods hemp towel (TEST listing) ranks below an outside, better-documented towel.
4. **Premium explained by service life**: microfiber vs percale vs linen sheets, price per year.
5. **Missing origin, chemically processed plant fiber**: Lumen bamboo rayon.
6. **No suitable replacement**: CalmWeight weighted blanket. Keep what you own is a first-class answer.

## Rules enforced in code

- Missing percentage or part = `null`; `fossilShare()` returns null and the UI says "Can't tell", never 0%.
- Composition (part by part) is shown separately from the material band; the band is not a safety rating.
- Source (plant / fossil / chemically processed plant / not disclosed) and behavior (breaks down / sheds and persists) are two axes.
- Health is split into hazard and exposure, each with an evidence chip.
- Evidence levels: On the label, Maker says, Tested, BioLens estimate, Not disclosed.
- Affiliated retailer carries a visible note and is ranked by the same rule.
- Confirmed and self-reported switches are never added into one number. Returns are counted.
- Switch reasons are shared, non-partisan: Family health, Made in the USA or region, Lasts longer, Full disclosure, Less plastic, Price stability. Every reason counts the same; reasons are never linked to identity.
- No em dashes in copy. Book appears only in the footer and after a completed comparison.

## Component to data map

| UI element | Fixture field | Live source today | Status |
|---|---|---|---|
| Name, brand, variant | `name`, `brand`, `variant` | `products.product_title`, `brand_id`, `manufacturer_name` | Exists; variant (size/color) not split out |
| Barcode | `gtin` | `products.gtin` / `upc` / `ean` | Exists |
| Price | `price` | `products.display_price` | Exists, no date or retailer attached |
| Label as printed | `labelLines`, `labelDate` | `product_materials.label_position`, `source_reference` | Partial: no raw label text stored |
| Part (pile, backing, fill) | `parts[].part` | none (`material_role` is unknown/primary/blend_component) | **Gap** |
| Material + percentage | `parts[].material`, `pct` | `product_materials.material_id`, `declared_percentage` / `percentage` | Exists |
| Source axis | `parts[].source` | `materials.plant_based_flag`, `petro_based_flag`, `transition_flag` | Derivable; needs a "regenerated" mapping |
| Behavior axis | `parts[].behavior` | `materials.biodegradability_score`, `microplastic_risk_score` | Derivable, thresholds to agree |
| Evidence level | `parts[].evidence`, `sources[].level` | `product_materials.evidence_type`, `verified_status`, `last_verified_date` | Exists; values need mapping to the 5 levels |
| Disclosure status | `disclosure` | none | **Gap** (compute from parts) |
| Origin grown / processed / made | `origin.*` | `products.country_of_origin` (single free-text field) | **Gap**: one field only, final assembly |
| Finishing | `finishing` | none | **Gap** |
| Dimensions | `dimensions` | `package_size` (inconsistent) | **Gap** for textiles |
| Service life + basis | `serviceLifeYears` | none | **Gap** |
| Same job | `fn`, `fnLabel` | `category_id` (too broad) | **Gap** |
| Retailer, affiliated, search terms | `retailer` | none | **Gap** |
| Verdict, tradeoff, rule | `VERDICTS` | none | **Gap** (rule engine) |
| Material band | `petroloadBand` | computed by `enrich.ts` (petroload) | Exists; must stay null when parts are missing |
| Switches | localStorage | none | Local only by design |
| Community totals | `COMMUNITY_FIXTURE` | none | **Gap**, opt-in only |

## Known vs inferred

- **Known (shown as fact)**: what the label or listing says, with date and scope; maker statements, labeled "Maker says".
- **Inferred (labeled BioLens estimate)**: service life from category averages; hazard and exposure notes; material band.
- **Never inferred**: composition of an undisclosed part, origin stages not stated, finishes not stated, a score when any part is missing.

## Backend gaps, in build order

1. `product_materials.component` (pile, ground, shell, fill, all) so partial labels can be represented.
2. Function key on products (`bath-towel-27x54`, `sheet-set-queen`) plus dimensions for textiles. Compare is impossible without it.
3. Origin by stage: `origin_grown`, `origin_processed`, `origin_assembled`, each with evidence.
4. Finishing claims (softener, wrinkle-resist resin, stain repellent) with evidence.
5. Service life with basis and evidence level.
6. Retailer listings: product, retailer, price, date checked, affiliated flag, search terms.
7. Ranking rule: full disclosure, then lowest fossil share, then price per year. Store the rule text with each verdict.
8. Label photo intake queue with human review before publish.
9. Disclosure requests log (optional, no personal data).
10. Opt-in community counts: confirmed (receipt forwarded by the user), self-reported, returned, reason. No tracking pixels or retailer callbacks.

The beta gate from the handoff still applies: 50 common SKUs, 40 exact matches, 30 same-function comparisons, and 8 of 10 uncoached shoppers naming the tradeoff and next action within a minute.

## Copy (exact strings)

- Promise: "See what it's made of. Compare what you could buy instead."
- Missing data: "A missing answer is not a clean result." / "Can't tell: part of it isn't disclosed" / "Not scored: materials not fully documented"
- Incomplete notice: "Part of this product isn't on the label or listing. We show what's missing instead of filling it in."
- No match: "We won't guess from a similar product, because a close match can have a different blend. Send the label and we'll add it."
- Affiliated: "Sold by Sane Goods, which is connected to BioLens. It is ranked by the same rules as everything else and can lose."
- Decide: "Every choice here is fine, including keeping what you have. Nothing is sent anywhere unless you send it."
- No replacement: "No documented replacement does the same job yet."
- Privacy: "BioLens is free. We do not track you. Anything you save stays in this browser unless you choose to share it."
- After comparison: "Every switch like this is a vote for things made to last and made to be known."
