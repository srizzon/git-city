-- The Wrapped ranking only counts devs who opened their own Wrapped, not every login someone
-- else looked at (famous devs from the landing carousel got in that way). self_at is the first
-- time the visitor opened the login they typed as their own in that browser.
-- Backfill (approved 2026-12-07): rows from before this count as self-opened, except the
-- landing's famous devs, who join once they open theirs.

ALTER TABLE public.wrapped_opens
  ADD COLUMN IF NOT EXISTS self_at timestamptz;

UPDATE public.wrapped_opens
SET self_at = first_at
WHERE self_at IS NULL
  AND login NOT IN (
    'dhh','matz','shadcn','taylorotwell','antfu','mitchellh','theprimeagen','simonw','kentcdodds','t3dotgg',
    'jarred-sumner','ggerganov','tannerlinsley','rich-harris','geohot','mrdoob','wesbos','antirez','karpathy','bcherny',
    'akitaonrails','filipedeschamps','rafaballerini','diego3g','josevalim','maykbrito','lucasmontano','omariosouto','loiane','felipefialho'
  );

DROP INDEX IF EXISTS public.wrapped_opens_rank_idx;
CREATE INDEX IF NOT EXISTS wrapped_opens_rank_idx
  ON public.wrapped_opens (year, contributions DESC NULLS LAST)
  WHERE self_at IS NOT NULL;

-- Same upsert as 197, plus whether this open was the dev's own.
CREATE OR REPLACE FUNCTION public.record_wrapped_open(p_login text, p_year int, p_avatar text, p_contributions int, p_self boolean)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.wrapped_opens (login, year, avatar_url, contributions, self_at)
  VALUES (lower(p_login), p_year, p_avatar, p_contributions, CASE WHEN p_self THEN now() END)
  ON CONFLICT (login) DO UPDATE
    SET opens = wrapped_opens.opens + 1,
        last_at = now(),
        avatar_url = COALESCE(EXCLUDED.avatar_url, wrapped_opens.avatar_url),
        contributions = COALESCE(EXCLUDED.contributions, wrapped_opens.contributions),
        self_at = COALESCE(wrapped_opens.self_at, EXCLUDED.self_at);
$$;

REVOKE ALL ON FUNCTION public.record_wrapped_open(text, int, text, int, boolean) FROM PUBLIC, anon, authenticated;
