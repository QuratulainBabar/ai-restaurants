-- Multi-image gallery for deals (ordered; first is primary, mirrored in image_url)
ALTER TABLE public.deals
  ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] DEFAULT '{}';

COMMENT ON COLUMN public.deals.gallery_urls IS 'Ordered deal images; index 0 is primary (also stored in image_url)';
COMMENT ON COLUMN public.deals.image_url IS 'Primary deal image (gallery_urls[0]) for backward compatibility';

-- Backfill gallery from existing primary image when gallery is empty
UPDATE public.deals
SET gallery_urls = ARRAY[image_url]
WHERE image_url IS NOT NULL
  AND image_url <> ''
  AND (gallery_urls IS NULL OR cardinality(gallery_urls) = 0);
