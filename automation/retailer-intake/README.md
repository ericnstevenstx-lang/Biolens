# Retailer intake kit (Genspark)

Adds products from new retailers to `source_products_raw`, in the same 29-column CSV schema and with
the same upsert key the September Walmart / REI / Dillard's sweeps used, but collected by Genspark
reading public product pages, one category at a time. First wave: **Sam's Club, Office Depot, Bealls**.

What a row needs to get in:

| Check | Rule |
|---|---|
| Page | an ordinary product page on the retailer's own domain (not search, not another site) |
| GTIN/UPC | printed on that page, and passes the GS1 check digit |
| Material / ingredients | verbatim text that names a material or is an ingredient list (not features, care, sizes or warnings) |
| Category | the retailer's own breadcrumb fits the BioLens category it was searched under |

Anything missing is left empty and the row goes to `out/rejects.csv` with its reasons, never guessed.
Genspark is told to stop at any robot check or sign-in wall and say `blocked`; nobody works around it.

## Files

| File | What it does |
|---|---|
| `PROMPT.md` | the prompt to paste into Genspark (handles both kinds of input) |
| `make_batches.py` | writes `input/<retailer>__<category>.json` briefs; pilot set by default |
| `input/` | briefs (12 pilot categories, 25 products each) and `recheck-*.json` lists |
| `output/` | save each Genspark answer here, same file name as its input |
| `combine_output.py` | checks every answer, prints coverage per retailer, writes `out/csv/*.csv` + `out/rejects.csv` |
| `build_sql.py` | turns `out/csv` into staging SQL in `sql/` (does not run it) |
| `rules.py` | the shared checks: GTIN, material text, category, product_role, material_composition |
| `categories.json` | BioLens categories (tag, scope in/out), copied from the September sweeper |
| `cleanup/` | fixes the junk material text in the September Sam's Club / Office Depot pilot rows |

## Run it

```powershell
cd automation\retailer-intake
python make_batches.py                    # already done for the pilot; add --retailer X --all to widen
```

1. For each file in `input\`, open a Genspark chat, paste `PROMPT.md` (between the lines), attach the
   file, and save the answer to `output\` under the same name.
2. `python combine_output.py` and read the coverage table. If a retailer has low GTIN or material
   coverage, stop there and tell Claude before running more of its briefs.
3. Tell Claude. Claude runs `python build_sql.py`, shows you the counts, and only after you say yes runs
   `sql/00_registry_sources.sql` (adds a `bealls` registry row) and the `sql/*.sql` files against
   Supabase. Staging only: promotion to `products` and scoring are separate steps you approve.

Upsert key: `(source, external_product_id)` with `external_product_id = <category_tag>:<gtin>`, so
re-running a category updates its rows instead of duplicating them, and a recheck answer replaces
the pilot row's text.

## Cleanup of the September pilot rows

The September sweeps put non-material text into `ingredient_list_text` for some pilot rows (feature
lists, food ingredients, "If swallowed give a glass of water"). As of 2026-12-03 the preview finds
**174 Sam's Club and 43 Office Depot rows**; their text produced **8 `product_materials` rows**.

1. `cleanup/pilot_junk_preview.sql`: read-only list of those rows.
2. `cleanup/pilot_junk_apply.sql`: **writes**; run only after the user approves. Moves the text to
   `disclosures.cleanup_2026_12` (undo statement at the bottom of the file), clears it, and deletes
   the parser rows it produced. Parsers and scoring functions are untouched.
3. `cleanup/export_recheck.sql` + `cleanup/split_recheck.py`: the same rows (minus food, jewelry and
   electronics) as `input/recheck-<retailer>-NNN.json`, so Genspark can read those pages again. The
   current files hold 163 Sam's Club and 34 Office Depot products.

## Adding a retailer

Add it to `RETAILERS` in `rules.py` (prefix, domain, which BioLens departments it sells, pilot
categories) and a `registry_sources` row in `build_sql.py`. Good fits show a UPC/GTIN and a structured
material or fabric-content field on the product page. Sites that show only their own SKU (Menards,
Harbor Freight often do) produce rows that cannot match a barcode scan, and the kit rejects them.
