"""Turn out/csv/*.csv into idempotent SQL that stages rows into public.source_products_raw.

Same statement load_inbound.mjs wrote for the September sweeps: source = retailer code,
external_product_id = <category_tag>:<gtin>, ON CONFLICT (source, external_product_id) DO UPDATE
(never touches promoted_product_id). Staging only: nothing is promoted to products here.

Writes sql/00_registry_sources.sql (adds Bealls if missing) and sql/<csv-name>[.partNN].sql.
It does NOT run anything. Claude runs the files only after the user approves the load.

Usage:  python build_sql.py [--chunk 150]
"""
import argparse
import csv
import json
from pathlib import Path

from rules import RETAILERS

HERE = Path(__file__).resolve().parent
SOURCE_BY_PREFIX = {v["prefix"]: k for k, v in RETAILERS.items()}

INSERT_HEAD = """insert into public.source_products_raw
  (registry_source_id, source, external_product_id, barcode, gtin, upc,
   product_name, brand, category, subcategory,
   quantity, size_text, ingredient_list_text,
   country_of_origin, manufacturing_places, labels_claims,
   source_url, source_updated_at,
   disclosures, raw_payload)
values
"""
INSERT_TAIL = """
on conflict (source, external_product_id) do update set
  barcode = excluded.barcode, gtin = excluded.gtin, upc = excluded.upc,
  product_name = excluded.product_name, brand = excluded.brand, category = excluded.category, subcategory = excluded.subcategory,
  quantity = excluded.quantity, size_text = excluded.size_text, ingredient_list_text = excluded.ingredient_list_text,
  country_of_origin = excluded.country_of_origin, manufacturing_places = excluded.manufacturing_places, labels_claims = excluded.labels_claims,
  source_url = excluded.source_url, source_updated_at = excluded.source_updated_at,
  disclosures = excluded.disclosures, raw_payload = excluded.raw_payload, updated_at = now();
"""

REGISTRY_SQL = """-- Registry rows the intake kit needs. Safe to run more than once.
insert into public.registry_sources (code, name, source_type, access_mode, base_reference, requires_api_key)
values ('bealls', 'Bealls.com product pages', 'retailer_listing', 'manual', 'https://www.bealls.com', false)
on conflict do nothing;
"""


def lit(v) -> str:
    return "NULL" if v is None or v == "" else "'" + str(v).replace("'", "''") + "'"


def arr(items) -> str:
    a = [s.strip() for s in items if s and s.strip()]
    return "ARRAY[" + ",".join(lit(s) for s in a) + "]::text[]" if a else "NULL"


def jsonb(obj) -> str:
    return lit(json.dumps(obj, ensure_ascii=False)) + "::jsonb"


def number(v):
    try:
        if str(v).strip() == "":
            return None
        f = float(str(v).replace(",", ""))
        return int(f) if f.is_integer() else f
    except ValueError:
        return None


def row_sql(r: dict) -> str:
    source = SOURCE_BY_PREFIX[r["batch_id"][:3]]
    g = "".join(ch for ch in r["gtin_upc"] if ch.isdigit())
    upc = g if len(g) == 12 else g[1:] if len(g) == 13 and g.startswith("0") else ""
    certs = [c.strip() for c in r["certifications"].split("|") if c.strip()]
    claims = certs + [c.strip() for c in r["claims"].split("|") if c.strip()]
    crumb = r["notes"].split(";")[0].split("category:", 1)[-1].strip() if "category:" in r["notes"] else None
    disclosures = {
        "batch_id": r["batch_id"], "category_tag": r["category_tag"], "product_role": r["product_role"] or None,
        "replaces_incumbent_of": r["replaces_incumbent_of"] or None, "material_composition": r["material_composition"] or None,
        "disclosure_type": r["disclosure_type"] or None, "confidence": number(r["confidence"]),
        "recycled_content_pct": number(r["recycled_content_pct"]), "weight_value": number(r["weight_value"]),
        "weight_unit": r["weight_unit"] or None, "weight_type": r["weight_type"] or None, "size_text": r["size_text"] or None,
        "pack_count": number(r["pack_count"]), "price_usd": number(r["price_usd"]), "image_url": r["image_url"] or None,
        "retailer_url": r["retailer_url"] or None, "model_or_sku": r["model_or_sku"] or None,
        "manufacturer": r["manufacturer"] or None, "certifications": certs, "notes": r["notes"] or None,
        "retrieved_date": r["retrieved_date"] or None,
        # combine_output.py only keeps rows whose breadcrumb passed the category check
        "retailer_category": crumb, "category_check": "ok", "collector": "genspark_retailer_intake",
    }
    return f"""(
  (select id from registry_sources where code={lit(source)}),
  {lit(source)}, {lit(r['category_tag'] + ':' + g)}, {lit(g)}, {lit(g)}, {lit(upc)},
  {lit(r['product_name'])}, {lit(r['brand'])}, {lit(r['category_tag'])}, {lit(r['product_role'])},
  {lit(r['pack_count'])}, {lit(r['size_text'])}, {lit(r['material_text_verbatim'])},
  {arr([r['country_of_origin']])}, {arr([r['manufacturing_place']])}, {arr(claims)},
  {lit(r['product_url'])}, {lit(r['retrieved_date'] + 'T00:00:00Z') + '::timestamptz' if r['retrieved_date'] else 'NULL'},
  {jsonb(disclosures)}, {jsonb(r)}
)"""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--chunk", type=int, default=150)
    a = ap.parse_args()
    sql_dir = HERE / "sql"
    sql_dir.mkdir(exist_ok=True)
    for old in sql_dir.glob("*.sql"):
        old.unlink()
    (sql_dir / "00_registry_sources.sql").write_text(REGISTRY_SQL, encoding="utf-8")
    total = 0
    for f in sorted((HERE / "out" / "csv").glob("*.csv")):
        with f.open(encoding="utf-8", newline="") as fh:
            rows = list(csv.DictReader(fh))
        parts = [rows[i:i + a.chunk] for i in range(0, len(rows), a.chunk)]
        for n, part in enumerate(parts, 1):
            name = f.stem + (f".part{n:02d}" if len(parts) > 1 else "") + ".sql"
            (sql_dir / name).write_text(INSERT_HEAD + ",\n".join(row_sql(r) for r in part) + INSERT_TAIL, encoding="utf-8")
        total += len(rows)
        print(f"{f.name}: {len(rows)} rows")
    print(f"{total} rows -> sql/ (not run). Ask the user before running them.")


if __name__ == "__main__":
    main()
