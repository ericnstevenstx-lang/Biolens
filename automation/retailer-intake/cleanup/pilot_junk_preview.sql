-- READ-ONLY. Lists September Sam's Club / Office Depot pilot rows whose material text names no
-- material (feature lists, food ingredients, sizes) or is a safety warning, and the parser rows they produced.
-- The regex is the material word list from rules.py (text_problem, kind "materials"): keep in step.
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
select j.source, j.gtin, j.category_tag, j.product_name, left(j.old_text, 120) as old_text, j.source_url,
       (select count(*) from public.product_materials pm
         where pm.product_id = j.product_id and pm.source_type = j.source
           and pm.source_reference in ('composition_parser_v1', 'label_list_parser_v1')) as parser_rows
from junk j
order by j.source, j.category_tag, j.product_name;
