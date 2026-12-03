"""Split the JSON array from export_recheck.sql into Genspark recheck inputs.

Save the query's single value (a JSON array) to a file, then:
  python cleanup/split_recheck.py recheck.json
Writes input/recheck-<retailer>-NNN.json, 25 products each, replacing earlier recheck files.
Rows whose GTIN fails the GS1 check digit are left out (they could never be matched again).
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(KIT))
from rules import gtin_check_ok, gtin_normalize  # noqa: E402

SIZE = 25


def main() -> None:
    items = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8-sig"))
    inp = KIT / "input"
    inp.mkdir(exist_ok=True)
    for old in inp.glob("recheck-*.json"):
        old.unlink()
    by = defaultdict(list)
    dropped = 0
    for it in items:
        if gtin_check_ok(gtin_normalize(it["gtin"])):
            by[it["retailer"]].append(it)
        else:
            dropped += 1
    for retailer, rows in sorted(by.items()):
        for i in range(0, len(rows), SIZE):
            path = inp / f"recheck-{retailer}-{i // SIZE + 1:03d}.json"
            path.write_text(json.dumps(rows[i:i + SIZE], indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"{retailer}: {len(rows)} products -> {-(-len(rows) // SIZE)} recheck file(s)")
    if dropped:
        print(f"{dropped} row(s) left out: GTIN fails the check digit")


if __name__ == "__main__":
    main()
