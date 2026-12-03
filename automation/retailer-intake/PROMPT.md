# Genspark prompt: new retailer products

Paste everything between the lines into Genspark, then attach ONE file from `input\`
(for example `input\samsclub__home-bedding-sheets.json` or `input\recheck-samsclub-001.json`).
Save Genspark's answer as a `.json` file in `output\` with the same file name.

---

You are collecting product label data for a materials database. The attached JSON file is one of two kinds.

**A. A category brief** (a single JSON object with `retailer`, `site`, `category_tag`, `scope_in`,
`scope_out`, `search_terms` and `products_wanted`). Find up to `products_wanted` different products
on that retailer's own website (`site`) that belong to the category described by `scope_in` and NOT
by `scope_out`. Use the site the way a shopper would: its own search box (start with
`search_terms`) or its category menus. Prefer products whose page shows both a UPC and what the
product is made of.

**B. A recheck list** (a JSON array of products, each with `gtin`, `retailer`, `category_tag`,
`product_url` and `product_name`). For each product, open `product_url` and read it again.
Keep `gtin` and `category_tag` exactly as given.

## Rules, for both kinds

1. Only read ordinary public product pages on the retailer's own website. Do not use apps, APIs,
   cached copies, other retailers, marketplaces, UPC lookup sites or search-engine snippets.
2. If the site shows a robot check, CAPTCHA, "press and hold", "access denied" or a sign-in wall,
   stop. Do not try to get past it and do not retry from another route. Return what you have so far
   and put `"blocked: <what you saw>"` in `notes` on an extra object with empty fields.
3. The UPC/GTIN must be printed on that product's own page (for example in Specifications,
   "UPC", "GTIN", "Item UPC"). Copy the digits exactly, keeping leading zeros. Never take it from
   another product on the page (recommended items, "customers also bought"), never compute it, and
   never look it up elsewhere. If the page does not show one, leave `gtin_upc` empty.
4. `material_text_verbatim`: copy exactly what the page says the product is made of, with its
   labels, for example `Material: 100% Cotton` or `Shell: 60% cotton, 40% polyester; Fill: polyester`.
   For cleaning, paper or personal-care products that list ingredients, copy the full ingredient
   list instead and set `text_kind` to `"ingredients"`. Do not copy care instructions, warnings,
   dimensions, marketing claims or features. Do not summarise, translate or fill in from similar
   products. If the page does not say, leave it empty.
5. `breadcrumb`: copy the category path the page shows (for example
   `Home > Bedding > Sheets & Pillowcases`). If the product does not belong to the category asked
   for, leave it out of a brief answer; in a recheck answer keep it and set `in_category` to false.
6. Leave any field empty rather than guess. Empty is always better than wrong.

Return ONLY a JSON array, one object per product, with exactly these keys:

```json
[
  {
    "retailer": "samsclub",
    "category_tag": "home-bedding-sheets",
    "in_category": true,
    "product_name": "as shown on the page",
    "brand": "",
    "gtin_upc": "",
    "gtin_label": "the label printed next to it, e.g. UPC",
    "retailer_item_id": "the site's own item / SKU number",
    "product_url": "https://www.samsclub.com/ip/...",
    "image_url": "",
    "price_usd": "",
    "breadcrumb": "",
    "material_text_verbatim": "",
    "text_kind": "materials",
    "material_label": "where on the page the text was, e.g. Specifications > Material",
    "country_of_origin": "",
    "size_text": "",
    "pack_count": "",
    "certifications": "",
    "recycled_content_pct": "",
    "retrieved_date": "YYYY-MM-DD",
    "notes": ""
  }
]
```

---

## Checklist

- One input file per Genspark run. If Genspark stops partway, save what it returned and run that
  file again later; duplicates are fine.
- If an answer says `blocked`, stop running that retailer and tell Claude. Do not switch tools to
  get around it.
- When some output files are in `output\`, run `python combine_output.py`. It checks every row and
  prints a coverage table (valid GTIN, material text, category match) per retailer.
- Accepted rows land in `out\csv\`, rejected rows with reasons in `out\rejects.csv`.
- Then tell Claude. Claude runs `build_sql.py` and loads the rows into `source_products_raw` only
  after you say yes.
