-- WRITES TO THE DATABASE. Run only after the user has seen pilot_junk_preview.sql and said yes.
--
-- For September Sam's Club / Office Depot pilot rows whose material text names no material:
--   1. moves the text out of source_products_raw.ingredient_list_text into
--      disclosures.cleanup_2026_12 (kept, so this can be undone) and clears material_composition;
--   2. deletes the product_materials rows the two SQL parsers derived from that text, unless another
--      row from the same retailer still supplies good text for the same product.
-- Parsers and scoring functions are not changed; product_material_profile refreshes by trigger.
-- Same regex as pilot_junk_preview.sql and rules.py.
begin;

create temporary table junk on commit drop as
select r.id as raw_id, r.source, r.promoted_product_id as product_id, r.ingredient_list_text as old_text
from public.source_products_raw r
where r.source in ('samsclub', 'officedepot')
  and r.raw_payload ? 'batch_id'
  and coalesce(r.ingredient_list_text, '') <> ''
  and (r.ingredient_list_text !~* '(\d{1,3}\s*%|\y(polyester|polypropylene|nylon|acrylic|spandex|elastane|polyurethane|pvc|vinyl|plastic|microfiber|fleece|sherpa|polyethylene|hdpe|ldpe|abs|polycarbonate|silicone|eva|neoprene|tpu|tpr|melamine|foam|olefin|polyfill|rayon|viscose|modal|lyocell|tencel|recycled|rpet|post-consumer|cotton|organic|hemp|linen|flax|wool|merino|cashmere|alpaca|silk|bamboo|wood|maple|walnut|acacia|teak|beech|birch|cork|jute|sisal|seagrass|rattan|kapok|coir|glass|steel|iron|aluminum|ceramic|stoneware|porcelain|paper|cardboard|pulp|beeswax|rubber|latex|down|feather|leather|metal|brass|copper|zinc|tin|resin|wax|clay|stone|marble|granite|leatherette|polyolefin|acetate|cellulose|paperboard|fiberboard|mdf|plywood|particleboard|graphite|ink|fabric|canvas|denim|jersey|twill|velvet|satin|chenille|terry|microfibre|bpa|sugarcane|bagasse|pla|polylactic|polyactic|polystyrene|styrofoam|synthetic|nitrile|bioplastic|gold|silver|foamboard|plastarch)\y)'
       or (r.ingredient_list_text ~* '\y(if swallowed|keep out of reach|poison|warning|caution|harmful|first aid|choking hazard|do not (use|ingest|swallow))\y'
           and r.ingredient_list_text !~* '(\y(materials?|fabric|made (of|from)|composition|content|ingredients)\y|\d\s*%)'));

update public.source_products_raw r
set ingredient_list_text = null,
    disclosures = coalesce(r.disclosures, '{}'::jsonb)
      || jsonb_build_object('material_composition', null,
                            'cleanup_2026_12', jsonb_build_object(
                              'old_ingredient_list_text', j.old_text,
                              'old_material_composition', r.disclosures -> 'material_composition',
                              'reason', 'pilot text names no material',
                              'at', now())),
    updated_at = now()
from junk j
where r.id = j.raw_id;

delete from public.product_materials pm
using junk j
where pm.product_id = j.product_id
  and pm.source_type = j.source
  and pm.source_reference in ('composition_parser_v1', 'label_list_parser_v1')
  and not exists (
    select 1 from public.source_products_raw o
    where o.promoted_product_id = j.product_id and o.source = j.source
      and o.id not in (select raw_id from junk)
      and coalesce(o.ingredient_list_text, '') <> '');

select (select count(*) from junk) as raw_rows_cleared;

commit;

-- Undo for one row (or all, dropping the where): restore the saved text.
-- update public.source_products_raw
--   set ingredient_list_text = disclosures -> 'cleanup_2026_12' ->> 'old_ingredient_list_text',
--       disclosures = (disclosures - 'cleanup_2026_12')
--         || jsonb_build_object('material_composition', disclosures -> 'cleanup_2026_12' -> 'old_material_composition')
--   where disclosures ? 'cleanup_2026_12';
