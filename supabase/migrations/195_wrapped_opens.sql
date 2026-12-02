-- Git City Wrapped: one row per dev whose Wrapped was opened in a browser.
-- Feeds the "N devs wrapped" counter and the latest faces on /wrapped.
-- No FK to developers: a Wrapped can be opened before (or without) a building.
-- Server only (admin client), so no policies.

CREATE TABLE IF NOT EXISTS public.wrapped_opens (
  login      text PRIMARY KEY,
  year       int NOT NULL,
  avatar_url text,
  opens      int NOT NULL DEFAULT 1,
  first_at   timestamptz NOT NULL DEFAULT now(),
  last_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wrapped_opens_first_idx ON public.wrapped_opens (first_at DESC);

ALTER TABLE public.wrapped_opens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wrapped_opens FROM anon, authenticated;

-- Upsert in one round trip; counts repeat opens.
CREATE OR REPLACE FUNCTION public.record_wrapped_open(p_login text, p_year int, p_avatar text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.wrapped_opens (login, year, avatar_url)
  VALUES (lower(p_login), p_year, p_avatar)
  ON CONFLICT (login) DO UPDATE
    SET opens = wrapped_opens.opens + 1,
        last_at = now(),
        avatar_url = COALESCE(EXCLUDED.avatar_url, wrapped_opens.avatar_url);
$$;

REVOKE ALL ON FUNCTION public.record_wrapped_open(text, int, text) FROM PUBLIC, anon, authenticated;
