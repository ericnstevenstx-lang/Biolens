"""Check Genspark answers and turn them into loader CSVs for source_products_raw.

Reads every output/*.json, pairs it with the input file of the same name, and keeps a row only if:
  - its product_url is on the retailer's own site,
  - its GTIN/UPC is present and passes the GS1 check digit (recheck rows: equals the GTIN asked for),
  - its material or ingredient text reads like one (not a warning, dimensions or marketing),
  - the retailer's own breadcrumb fits the category it was searched under.

Writes
  out/csv/<retailer>-sweep_<category_tag>_<yyyymmdd>_01.csv   accepted rows, September 29-column schema
  out/rejects.csv                                             every dropped row with its reasons
and prints coverage per retailer. Re-running rebuilds everything from output/.

Usage:  python combine_output.py [--date YYYYMMDD]
"""
import argparse
import csv
import json
import re
from collections import defaultdict
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

from rules import (CSV_HEADER, RETAILERS, category_check, composition, gtin_check_ok, gtin_normalize,
                   product_role, text_problem)

HERE = Path(__file__).resolve().parent


def load_json(path: Path):
    text = path.read_text(encoding="utf-8-sig").strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text)  # tolerate fenced answers
    start, end = text.find("["), text.rfind("]")
    return json.loads(text[start:end + 1])


def s(v) -> str:
    return re.sub(r"\s+", " ", str(v if v is not None else "")).strip()


def num(v) -> str:
    m = re.search(r"\d+(?:\.\d+)?", str(v or "").replace(",", ""))
    return m.group(0) if m else ""


def on_site(url: str, domain: str) -> bool:
    try:
        u = urlparse(url)
    except ValueError:
        return False
    host = (u.hostname or "").lower()
    return u.scheme in ("http", "https") and (host == domain or host.endswith("." + domain)) and \
        not re.search(r"/(search|s)(/|$)|[?&](q|query|searchTerm|keyword)=", url)


def check_row(row: dict, req: dict) -> tuple[list, dict]:
    """Return (reasons, cleaned) for one Genspark row against what was asked (req)."""
    retailer = req["retailer"]
    r = RETAILERS[retailer]
    reasons = []
    if s(row.get("retailer")).lower() not in ("", retailer):
        reasons.append(f"retailer {row.get('retailer')!r} is not {retailer}")
    tag = req["category_tag"]
    name = s(row.get("product_name"))
    url = s(row.get("product_url"))
    if not name:
        reasons.append("no product name")
    if not on_site(url, r["domain"]):
        reasons.append("product_url is not a product page on " + r["domain"])
    g = gtin_normalize(row.get("gtin_upc"))
    if not s(row.get("gtin_upc")):
        reasons.append("no GTIN shown on page")
    elif not g or not gtin_check_ok(g):
        reasons.append(f"GTIN {row.get('gtin_upc')!r} fails the GS1 check digit")
    elif req.get("gtin") and g != req["gtin"]:
        reasons.append(f"GTIN {g} is not the one asked for ({req['gtin']})")
    kind = "ingredients" if s(row.get("text_kind")).lower().startswith("ingred") else "materials"
    mat = s(row.get("material_text_verbatim"))
    p = text_problem(mat, kind)
    if p:
        reasons.append(p)
    crumb = s(row.get("breadcrumb"))
    if row.get("in_category") is False:
        reasons.append("Genspark marked it outside the category")
    cc = category_check(tag, crumb, name)
    if cc != "ok":
        reasons.append(f"category check {cc} (breadcrumb {crumb!r})")
    return reasons, {"tag": tag, "name": name, "url": url, "gtin": g, "mat": mat, "kind": kind, "crumb": crumb}


def csv_row(row: dict, c: dict, retailer: str, batch_id: str, run_date: str) -> dict:
    r = RETAILERS[retailer]
    notes = [f"{r['name']} category: {c['crumb']}", "Genspark read of public product page"]
    if s(row.get("material_label")):
        notes.append("text from " + s(row.get("material_label")))
    if s(row.get("gtin_label")):
        notes.append("GTIN label " + s(row.get("gtin_label")))
    if s(row.get("notes")):
        notes.append(s(row.get("notes")).replace(";", ","))
    rd = s(row.get("retrieved_date"))
    return {
        "batch_id": batch_id, "category_tag": c["tag"], "product_role": product_role(c["mat"], c["name"]),
        "product_name": c["name"], "brand": s(row.get("brand")), "manufacturer": "", "gtin_upc": c["gtin"],
        "model_or_sku": f"{r['name']} item {s(row.get('retailer_item_id'))}".strip() if s(row.get("retailer_item_id")) else "",
        "product_url": c["url"], "retailer_url": "", "image_url": s(row.get("image_url")),
        "price_usd": num(row.get("price_usd")), "country_of_origin": s(row.get("country_of_origin")),
        "manufacturing_place": "", "size_text": s(row.get("size_text")), "pack_count": num(row.get("pack_count")).split(".")[0],
        "weight_value": "", "weight_unit": "", "weight_type": "",
        "material_text_verbatim": c["mat"],
        "material_composition": composition(c["mat"]) if c["kind"] == "materials" else "",
        "disclosure_type": "retailer_listing", "recycled_content_pct": num(row.get("recycled_content_pct")),
        "certifications": s(row.get("certifications")).replace(",", "|"), "claims": "", "replaces_incumbent_of": "",
        "confidence": "0.7", "notes": "; ".join(notes),
        "retrieved_date": rd if re.fullmatch(r"\d{4}-\d{2}-\d{2}", rd) else run_date,
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=date.today().strftime("%Y%m%d"), help="run date used in batch ids")
    a = ap.parse_args()
    run_date = f"{a.date[:4]}-{a.date[4:6]}-{a.date[6:]}"

    accepted = {}  # (retailer, tag, gtin) -> csv row
    rejects, blocked = [], []
    stats = defaultdict(lambda: defaultdict(int))
    for f in sorted((HERE / "output").glob("*.json")):
        inp = HERE / "input" / f.name
        if not inp.exists():
            print(f"skipped {f.name}: no input file with that name")
            continue
        brief = json.loads(inp.read_text(encoding="utf-8"))
        recheck = isinstance(brief, list)
        # recheck: the same GTIN can sit in the pilot under several categories; one answer serves each of them
        asked = defaultdict(list)
        for x in (brief if recheck else []):
            asked[gtin_normalize(x["gtin"])].append(x)
        try:
            rows = load_json(f)
        except Exception as e:  # noqa: BLE001
            print(f"skipped {f.name}: not valid JSON ({e})")
            continue
        for row in rows:
            if re.match(r"\s*blocked", s(row.get("notes")), re.I):
                blocked.append(f"{f.name}: {s(row.get('notes'))}")
                continue
            if recheck:
                # a recheck row must come back with a GTIN from the list; anything else is rejected
                g = gtin_normalize(row.get("gtin_upc"))
                reqs = [{**x, "gtin": g} for x in asked[g]] if g in asked else [{**brief[0], "gtin": "a GTIN from the recheck list"}]
            else:
                reqs = [brief]
            for req in reqs:
                retailer = req["retailer"]
                st = stats[retailer]
                st["returned"] += 1
                reasons, c = check_row(row, req)
                st["valid GTIN"] += int(bool(c["gtin"]) and gtin_check_ok(c["gtin"]))
                st["material text"] += int(not text_problem(c["mat"], c["kind"]))
                st["category ok"] += int(category_check(c["tag"], c["crumb"], c["name"]) == "ok")
                if reasons:
                    rejects.append({"file": f.name, "retailer": retailer, "category_tag": c["tag"], "gtin_upc": s(row.get("gtin_upc")),
                                    "product_name": c["name"], "product_url": c["url"], "reasons": " | ".join(reasons),
                                    "material_text_verbatim": c["mat"], "breadcrumb": c["crumb"]})
                    continue
                suffix = "RC" if recheck else "01"
                batch_id = f"{RETAILERS[retailer]['prefix']}-{a.date}-{c['tag']}-{suffix}"
                out = csv_row(row, c, retailer, batch_id, run_date)
                key = (retailer, c["tag"], c["gtin"])
                prev = accepted.get(key)
                if prev is None or len(out["material_text_verbatim"]) > len(prev["material_text_verbatim"]):
                    accepted[key] = out

    csv_dir = HERE / "out" / "csv"
    csv_dir.mkdir(parents=True, exist_ok=True)
    for old in csv_dir.glob("*.csv"):
        old.unlink()
    groups = defaultdict(list)
    for (retailer, tag, _), row in accepted.items():
        groups[(retailer, tag)].append(row)
        stats[retailer]["accepted"] += 1
    for (retailer, tag), rows in sorted(groups.items()):
        path = csv_dir / f"{retailer}-sweep_{tag}_{a.date}_01.csv"
        with path.open("w", newline="", encoding="utf-8") as fh:
            w = csv.DictWriter(fh, fieldnames=CSV_HEADER, quoting=csv.QUOTE_ALL)
            w.writeheader()
            w.writerows(rows)
    with (HERE / "out" / "rejects.csv").open("w", newline="", encoding="utf-8") as fh:
        fields = ["file", "retailer", "category_tag", "gtin_upc", "product_name", "product_url", "reasons", "material_text_verbatim", "breadcrumb"]
        w = csv.DictWriter(fh, fieldnames=fields)
        w.writeheader()
        w.writerows(rejects)

    cols = ["returned", "valid GTIN", "material text", "category ok", "accepted"]
    print(f"{'retailer':<12}" + "".join(f"{c:>15}" for c in cols))
    for retailer, st in sorted(stats.items()):
        print(f"{retailer:<12}" + "".join(f"{st[c]:>15}" for c in cols))
    print(f"{len(accepted)} rows in {len(groups)} CSV file(s) under out/csv, {len(rejects)} rejected (out/rejects.csv)")
    for b in blocked:
        print("BLOCKED:", b)


if __name__ == "__main__":
    main()
