"""Shared rules for the retailer intake kit.

Kept in step with the September sweeper (biolens-storefront/perplexity/retail_sweep.mjs and
load_inbound.mjs) so Genspark rows land in source_products_raw exactly like the Walmart rows did:
same 29-column CSV, same product_role / material_composition derivation, same external_product_id.
"""
import re

# Retailers this kit collects. prefix = first part of batch_id; source = source_products_raw.source
RETAILERS = {
    "samsclub": {
        "prefix": "SAM", "name": "Sam's Club", "domain": "samsclub.com",
        "tags": r"^(?!apparel|sports)",
        "pilot": ["home-bedding-sheets", "home-linen-rugs-mats", "kitchen-dining-serve-bowls-plates", "home-paper-goods-dining"],
    },
    "officedepot": {
        "prefix": "OFD", "name": "Office Depot", "domain": "officedepot.com",
        "tags": r"^(office|home-paper-goods|home-cleaning-laundry|home-storage-organization|kitchen-dining-storage|kitchen-dining-essentials)",
        "pilot": ["office-desk-notebooks-paper", "office-desk-pens-pencils", "home-paper-goods-cleaning", "home-storage-organization-bins-baskets"],
    },
    "bealls": {
        "prefix": "BEA", "name": "Bealls", "domain": "bealls.com",
        "tags": r"^(apparel|home-bedding|home-linen|home-decor|kitchen-dining|baby-kids|personal-care)",
        "pilot": ["apparel-men-s-tees", "apparel-women-s-tops", "home-bedding-throws-blankets", "home-linen-cooking"],
    },
}

CSV_HEADER = ["batch_id", "category_tag", "product_role", "product_name", "brand", "manufacturer", "gtin_upc",
              "model_or_sku", "product_url", "retailer_url", "image_url", "price_usd", "country_of_origin",
              "manufacturing_place", "size_text", "pack_count", "weight_value", "weight_unit", "weight_type",
              "material_text_verbatim", "material_composition", "disclosure_type", "recycled_content_pct",
              "certifications", "claims", "replaces_incumbent_of", "confidence", "notes", "retrieved_date"]

# ---- GTIN ----

def gtin_normalize(raw) -> str:
    """Digits only; restore a UPC-A that lost its leading zero (11 digits). Returns '' if not 12/13/14 digits."""
    g = re.sub(r"\D", "", str(raw or ""))
    if len(g) == 11:
        g = "0" + g
    return g if len(g) in (12, 13, 14) else ""


def gtin_check_ok(g: str) -> bool:
    """GS1 mod-10 check digit, same rule products.gtin is held to."""
    if not g or not g.isdigit() or len(g) not in (8, 12, 13, 14):
        return False
    body, check = g[:-1], int(g[-1])
    total = sum(int(d) * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(body)))
    return (10 - total % 10) % 10 == check

# ---- material / ingredient text ----

SYN = re.compile(r"\b(polyester|polypropylene|nylon|acrylic|spandex|elastane|polyurethane|pvc|vinyl|plastic|microfiber|fleece|sherpa|polyethylene|hdpe|ldpe|abs|polycarbonate|silicone|eva|neoprene|tpu|tpr|melamine|foam|olefin|polyfill)\b", re.I)
BRIDGE = re.compile(r"\b(rayon|viscose|modal|lyocell|tencel|recycled|rpet|post-consumer)\b", re.I)
NAT = re.compile(r"\b(cotton|organic|hemp|linen|flax|wool|merino|cashmere|alpaca|silk|bamboo|wood|maple|walnut|acacia|teak|beech|birch|cork|jute|sisal|seagrass|rattan|kapok|coir|glass|stainless steel|steel|cast iron|aluminum|ceramic|stoneware|porcelain|paper|cardboard|pulp|beeswax|natural rubber|latex|down|feather|leather)\b", re.I)
EXTRA_MATERIAL = re.compile(r"(\d{1,3}\s*%|\b(rubber|metal|iron|brass|copper|zinc|tin|resin|wax|clay|stone|marble|granite|leatherette|faux leather|polyolefin|acetate|cellulose|paperboard|fiberboard|mdf|plywood|particleboard|graphite|ink|fabric|canvas|denim|jersey|twill|velvet|satin|chenille|terry|microfibre|vegan leather|bpa|sugarcane|bagasse|pla|polylactic|polyactic|polystyrene|styrofoam|synthetic|nitrile|bioplastic|gold|silver|foamboard|plastarch)\b)", re.I)
# The same word list, as a Postgres regex, is in cleanup/*.sql: keep the two in step.
MATERIAL_LABEL = re.compile(r"\b(materials?|fabric|made (of|from)|composition|content|ingredients)\b|\d\s*%", re.I)
WARNING = re.compile(r"\b(if swallowed|keep out of reach|poison|warning|caution|harmful|first aid|choking hazard|do not (use|ingest|swallow))\b", re.I)


def text_problem(text: str, kind: str) -> str:
    """Return '' when the text reads like a material or ingredient statement, else a reason."""
    t = (text or "").strip()
    if not t:
        return "no material/ingredient text"
    has_material = bool(SYN.search(t) or BRIDGE.search(t) or NAT.search(t) or EXTRA_MATERIAL.search(t))
    items = [s for s in re.split(r"[,;]", t) if s.strip()]
    if kind == "ingredients":
        if len(items) < 3 and not has_material:
            return "ingredient text is not a list"
    elif not has_material:
        return "text names no material"
    # "If swallowed give a glass of water" names "glass": a warning only counts with a material label or a percentage
    if WARNING.search(t) and not MATERIAL_LABEL.search(t):
        return "text is a safety warning"
    return ""

# ---- derivations copied from retail_sweep.mjs ----

def product_role(mat: str, title: str) -> str:
    t = f"{mat} {title}"
    if mat:
        if BRIDGE.search(mat): return "bridge"
        if SYN.search(mat) and not NAT.search(mat): return "incumbent"
        if NAT.search(mat) and not SYN.search(mat): return "bio_alternative"
        if NAT.search(mat) and SYN.search(mat): return "bridge"
    if BRIDGE.search(t): return "bridge"
    if SYN.search(t) and not NAT.search(t): return "incumbent"
    if NAT.search(t) and not SYN.search(t): return "bio_alternative"
    return "unclassified"


def composition(txt: str) -> str:
    """Name:pct:role|... (or Name::role) exactly as retail_sweep.mjs builds material_composition."""
    if not txt:
        return ""
    txt = re.sub(r"^\s*(material|fabric|fabrication|composition|content|made (?:of|from))\s*:\s*", "", str(txt), flags=re.I)
    txt = re.sub(r"[:|]", " ", txt)
    parts = [(m.group(2).strip(), m.group(1)) for m in re.finditer(r"(\d{1,3})\s*%\s*([A-Za-z][A-Za-z\- ]{1,40}?)(?=,|;|/|\band\b|$|\d)", txt)]
    if parts:
        return "|".join(f"{n}:{p}:{'primary' if i == 0 else 'blend_component'}" for i, (n, p) in enumerate(parts))
    names = [re.sub(r"^\d+%?\s*", "", s).strip() for s in re.split(r",|;|/", txt)]
    names = [n for n in names if n and len(n) < 40]
    out = "|".join(f"{n}::{'primary' if i == 0 else 'secondary'}" for i, n in enumerate(names))
    # load_inbound.mjs drops a composition that is not Name:pct:role|..., so do the same here
    return out if re.fullmatch(r"[^:|]+(:[^:|]*){1,2}(\|[^:|]+(:[^:|]*){1,2})*", out) else ""

# ---- category check (load_inbound.mjs, extended to every department this kit collects) ----

OUT_OF_SCOPE = re.compile(r"\b(bakery|deli|grocery|frozen|snacks?|candy|produce|meat|seafood|pantry|beverages?|soda|coffee|pharmacy|vitamins?|supplements?|electronics|computers?|laptops?|televisions?|tv|appliances|automotive|tires?|sewing machines?|video games?|jewelry|watches|gift cards?|cakes?|mattress(?:es)? in a box|adjustable bases?)\b", re.I)
EXPECT = [
    (r"^home-bedding-sheets", r"sheet|pillowcase|bedding"), (r"^home-bedding-duvet", r"duvet|comforter|bedding"),
    (r"^home-bedding-pillows", r"pillow|bedding"), (r"^home-bedding-throws", r"blanket|throw|quilt|coverlet|bedding"),
    (r"^home-linen-cooking", r"kitchen|towel|apron|linen|dish ?cloth"), (r"^home-linen-curtains", r"curtain|drape|window|blind|shade"),
    (r"^home-linen-rugs", r"rug|mat|floor"), (r"^home-linen-table", r"table|napkin|placemat|linen"),
    (r"^home-paper-goods", r"paper|tissue|towel|napkin|plate|cup|disposable|household|cleaning"),
    (r"^home-cleaning-laundry", r"clean|laundry|dish|mop|broom|brush|sponge|detergent|soap|household|janitorial|breakroom"),
    (r"^home-storage", r"storage|organiz|basket|bin|closet|hanger|jar|canister|container|home"),
    (r"^home-decor", r"decor|frame|lamp|light|shelf|shelves|wall|vase|candle|home"),
    (r"^home-furniture", r"furniture|chair|table|desk|sofa|bed|dresser|cabinet|bench|stool"),
    (r"^home-environment", r"air|purif|filter|humidif|diffuser|fan"),
    (r"^kitchen-dining", r"kitchen|dining|cook|bakeware|tableware|dinnerware|drinkware|cutlery|utensil|food storage|lunch|plate|bowl|cup|breakroom"),
    (r"^personal-care", r"personal care|beauty|health|oral|hair|bath|body|feminine|razor|shav|skin"),
    (r"^baby-kids", r"baby|kids|toddler|nursery|toy|infant|children"),
    (r"^pets-", r"pet|dog|cat|animal|litter|aquarium|bird|fish"),
    (r"^office-", r"office|school|paper|notebook|pen|pencil|desk|stationery|writing|filing|binder"),
    (r"^apparel-", r"clothing|apparel|men|women|kids|boys|girls|socks|underwear|shirt|tee|top|intimates|hosiery|dress|pants|shorts"),
    (r"^sports-fitness", r"sports|fitness|yoga|exercise|outdoor|recreation|camping"),
    (r"^garden-outdoor", r"garden|outdoor|lawn|patio|plant|compost|planter"),
]


def category_check(category_tag: str, breadcrumb: str, product_name: str) -> str:
    """'ok' when the retailer's own breadcrumb fits the category searched; 'mismatch' or 'unknown' otherwise."""
    hay = f"{breadcrumb} {product_name}"
    if OUT_OF_SCOPE.search(hay) and not re.match(r"^(pets-|personal-care|food)", category_tag):
        return "mismatch"
    if not breadcrumb:
        return "unknown"
    for tag_re, exp in EXPECT:
        if re.match(tag_re, category_tag):
            return "ok" if re.search(exp, breadcrumb, re.I) else "mismatch"
    return "unknown"


def search_terms(c: dict) -> list:
    """Search phrases for one category (same derivation as retail_sweep.mjs terms())."""
    nouns = []
    for s in re.split(r",|;| and ", c["scope_in"]):
        s = re.sub(r"\(.*?\)", "", s.strip())
        s = re.sub(r"\b(for|sold as|only|when|with|if|in|of)\b.*$", "", s, flags=re.I).strip()
        if s and len(s) < 32 and len(s.split()) <= 3:
            nouns.append(s)
    nouns = nouns[:4]
    hay = c["tag"] + " " + c["scope_in"]
    if re.search(r"bedding|linen|apparel|sheet|towel|curtain|rug|sock|tee|underwear|blanket|pillow|duvet", hay, re.I):
        prefixes = ["", "organic cotton", "linen", "bamboo", "wool", "polyester"]
    elif re.search(r"paper-goods|cleaning|laundry|litter|diaper|feminine", c["tag"]):
        prefixes = ["", "bamboo", "recycled", "compostable"]
    else:
        prefixes = ["", "bamboo", "wood", "stainless steel", "glass", "plastic"]
    out = []
    for p in prefixes:
        for n in nouns:
            t = f"{p} {n}".strip()
            if t not in out:
                out.append(t)
    return out[:12]
