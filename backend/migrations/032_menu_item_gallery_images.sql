-- Multi-image gallery for menu items (ordered; first is primary, mirrored in image_url)
ALTER TABLE public.menu_items
  ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] DEFAULT '{}';

COMMENT ON COLUMN public.menu_items.gallery_urls IS 'Ordered item images; index 0 is primary (also stored in image_url)';
COMMENT ON COLUMN public.menu_items.image_url IS 'Primary item image (gallery_urls[0]) for backward compatibility';

UPDATE public.menu_items
SET gallery_urls = ARRAY[image_url]
WHERE image_url IS NOT NULL
  AND image_url <> ''
  AND (gallery_urls IS NULL OR cardinality(gallery_urls) = 0);
