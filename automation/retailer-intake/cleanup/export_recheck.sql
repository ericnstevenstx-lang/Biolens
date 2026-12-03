-- READ-ONLY. Same rows as pilot_junk_preview.sql, minus out-of-scope departments (food, jewelry,
-- electronics...), as one JSON array for input/recheck-<retailer>-NNN.json (see README).
with junk as (
  select r.id as raw_id, r.source, r.gtin, r.category as category_tag, r.product_name, r.source_url,
         r.promoted_product_id as product_id, r.ingredient_list_text as old_text
  from public.source_products_raw r
  where r.source in ('samsclub', 'officedepot')
    and r.raw_payload ? 'batch_id'
    and coalesce(r.ingredient_list_text, '') <> ''
    and (r.ingredient_list_text !~* '(\d{1,3}\s*%|\y(polyester|polypropylene|nylon|acrylic|spandex|elastane|polyurethane|pvc|vinyl|plastic|microfiber|fleece|sherpa|polyethylene|hdpe|ldpe|abs|polycarbonate|silicone|eva|neoprene|tpu|tpr|melamine|foam|olefin|polyfill|rayon|viscose|modal|lyocell|tencel|recycled|rpet|post-consumer|cotton|organic|hemp|linen|flax|wool|merino|cashmere|alpaca|silk|bamboo|wood|maple|walnut|acacia|teak|beech|birch|cork|jute|sisal|seagrass|rattan|kapok|coir|glass|steel|iron|aluminum|ceramic|stoneware|porcelain|paper|cardboard|pulp|beeswax|rubber|latex|down|feather|leather|metal|brass|copper|zinc|tin|resin|wax|clay|stone|marble|granite|leatherette|polyolefin|acetate|cellulose|paperboard|fiberboard|mdf|plywood|particleboard|graphite|ink|fabric|canvas|denim|jersey|twill|velvet|satin|chenille|terry|microfibre|bpa|sugarcane|bagasse|pla|polylactic|polyactic|polystyrene|styrofoam|synthetic|nitrile|bioplastic|gold|silver|foamboard|plastarch)\y)'
       or (r.ingredient_list_text ~* '\y(if swallowed|keep out of reach|poison|warning|caution|harmful|first aid|choking hazard|do not (use|ingest|swallow))\y'
           and r.ingredient_list_text !~* '(\y(materials?|fabric|made (of|from)|composition|content|ingredients)\y|\d\s*%)'))
)
select json_agg(json_build_object('gtin', gtin, 'retailer', source, 'category_tag', category_tag,
                                  'product_url', source_url, 'product_name', product_name)
                order by source, category_tag, gtin)::text as recheck
from junk j
where gtin is not null
  and coalesce((select raw_payload ->> 'notes' from public.source_products_raw where id = j.raw_id), '') || ' ' || product_name
      !~* '\y(bakery|deli|grocery|frozen|snacks?|candy|produce|meat|seafood|pantry|beverages?|coffee|pharmacy|vitamins?|supplements?|electronics|jewelry|watches|gift cards?)\y';
