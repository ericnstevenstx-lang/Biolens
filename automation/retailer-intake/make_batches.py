"""Write Genspark input briefs: one file per retailer and BioLens category.

Usage:
  python make_batches.py                       pilot categories for samsclub, officedepot, bealls
  python make_batches.py --retailer bealls     pilot categories for one retailer
  python make_batches.py --retailer samsclub --all     every category that retailer sells
  python make_batches.py --retailer officedepot --tags office-desk-accessories,home-paper-goods-bath
  python make_batches.py --count 40            products asked for per brief (default 25)

Writes input/<retailer>__<category_tag>.json. Existing files are left alone unless --force.
"""
import argparse
import json
import re
from pathlib import Path

from rules import RETAILERS, search_terms

HERE = Path(__file__).resolve().parent


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--retailer", choices=sorted(RETAILERS))
    ap.add_argument("--all", action="store_true", help="every category the retailer sells, not just the pilot set")
    ap.add_argument("--tags", help="comma-separated category tags")
    ap.add_argument("--count", type=int, default=25)
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()

    cats = {c["tag"]: c for c in json.loads((HERE / "categories.json").read_text(encoding="utf-8"))}
    out = HERE / "input"
    out.mkdir(exist_ok=True)
    written = 0
    for key in ([a.retailer] if a.retailer else list(RETAILERS)):
        r = RETAILERS[key]
        if a.tags:
            tags = [t.strip() for t in a.tags.split(",") if t.strip()]
        elif a.all:
            tags = [t for t in cats if re.search(r["tags"], t)]
        else:
            tags = r["pilot"]
        for tag in tags:
            if tag not in cats:
                print(f"unknown category tag: {tag}")
                continue
            c = cats[tag]
            path = out / f"{key}__{tag}.json"
            if path.exists() and not a.force:
                continue
            brief = {
                "retailer": key,
                "retailer_name": r["name"],
                "site": f"https://www.{r['domain']}/",
                "category_tag": tag,
                "category_name": c["name"],
                "scope_in": c["scope_in"],
                "scope_out": c.get("scope_out", ""),
                "search_terms": search_terms(c),
                "products_wanted": a.count,
            }
            path.write_text(json.dumps(brief, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
            written += 1
    print(f"{written} brief(s) written to input/")


if __name__ == "__main__":
    main()
