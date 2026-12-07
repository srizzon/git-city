-- Git City Wrapped ranking: each opened Wrapped keeps the contributions it showed, so
-- /wrapped/ranking orders devs by the same number their story counted.
-- Backfill: rows opened before this get their building's contributions_cy until they open again.

ALTER TABLE public.wrapped_opens
  ADD COLUMN IF NOT EXISTS contributions int;

UPDATE public.wrapped_opens w
SET contributions = d.contributions_cy
FROM public.developers d
WHERE w.contributions IS NULL
  AND d.github_login = w.login;

CREATE INDEX IF NOT EXISTS wrapped_opens_rank_idx
  ON public.wrapped_opens (year, contributions DESC NULLS LAST);

-- Same upsert as 195, now also storing the Wrapped's total.
CREATE OR REPLACE FUNCTION public.record_wrapped_open(p_login text, p_year int, p_avatar text, p_contributions int)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.wrapped_opens (login, year, avatar_url, contributions)
  VALUES (lower(p_login), p_year, p_avatar, p_contributions)
  ON CONFLICT (login) DO UPDATE
    SET opens = wrapped_opens.opens + 1,
        last_at = now(),
        avatar_url = COALESCE(EXCLUDED.avatar_url, wrapped_opens.avatar_url),
        contributions = COALESCE(EXCLUDED.contributions, wrapped_opens.contributions);
$$;

REVOKE ALL ON FUNCTION public.record_wrapped_open(text, int, text, int) FROM PUBLIC, anon, authenticated;
