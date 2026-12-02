-- Resident number: the order in which developers first logged in and claimed
-- their building (#1 = the first). Stored, so it never shifts when an account
-- is deleted or claimed_at is written again.

ALTER TABLE public.developers
  ADD COLUMN IF NOT EXISTS resident_no int UNIQUE;

CREATE SEQUENCE IF NOT EXISTS public.developers_resident_no_seq;

-- Backfill every claimed developer in claim order (ties broken by id).
WITH ordered AS (
  SELECT id, row_number() OVER (ORDER BY claimed_at, id) AS n
  FROM public.developers
  WHERE claimed AND resident_no IS NULL
)
UPDATE public.developers d
SET resident_no = o.n
FROM ordered o
WHERE d.id = o.id;

SELECT setval(
  'public.developers_resident_no_seq',
  GREATEST((SELECT coalesce(max(resident_no), 0) FROM public.developers), 1),
  (SELECT max(resident_no) IS NOT NULL FROM public.developers)
);

-- New claims take the next number; a number, once given, is kept.
CREATE OR REPLACE FUNCTION public.assign_resident_no()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.claimed AND NEW.resident_no IS NULL THEN
    NEW.resident_no := nextval('public.developers_resident_no_seq');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS developers_resident_no ON public.developers;
CREATE TRIGGER developers_resident_no
  BEFORE INSERT OR UPDATE OF claimed ON public.developers
  FOR EACH ROW EXECUTE FUNCTION public.assign_resident_no();
