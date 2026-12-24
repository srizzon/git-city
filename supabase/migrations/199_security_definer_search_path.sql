-- 199: Pin search_path on every SECURITY DEFINER function (issue #179)
--
-- A SECURITY DEFINER function runs with its creator's privileges. Without a
-- pinned search_path, unqualified names inside it resolve against the
-- caller's mutable search_path, so a caller who can create objects in a
-- schema earlier in that path can shadow tables/functions the definer
-- function meant to use (classic privilege-escalation vector; flagged by
-- the Supabase security advisor as "function_search_path_mutable").
--
-- Audit of the migration chain up to 198: 57 SECURITY DEFINER functions
-- are live. 55 already pin search_path to public (073/133 and their own
-- CREATE statements), find_auth_user_by_github_login(text) pins it to ''
-- with fully-qualified references (134) and is left untouched, and
-- count_ad_countries(text) (078) had no pinned search_path at all.
--
-- This migration pins all of them except the '' one to
-- "public, pg_temp": public first so existing unqualified references keep
-- resolving exactly as today, pg_temp last so a caller's temporary
-- objects can never shadow public ones (when pg_temp is not listed at
-- all, Postgres searches it first for relations). No function body,
-- signature, grant or return type changes.

BEGIN;

ALTER FUNCTION public.add_town_floors(uuid, jsonb) SET search_path = public, pg_temp;
ALTER FUNCTION public.arcade_buy_item(bigint, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.assign_city_lot(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.assign_new_dev_rank(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.brasil_ad_click(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.brasil_heist_knock(date, integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.brasil_project_visit(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.brasil_project_vote(bigint, bigint, boolean, boolean) SET search_path = public, pg_temp;
ALTER FUNCTION public.capture_daily_snapshot(date) SET search_path = public, pg_temp;
ALTER FUNCTION public.complete_event_wrap(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.count_ad_countries(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.credit_event_damage(uuid, bigint, bigint, int, text, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.credit_pixels(bigint, bigint, text, text, text, text, text, inet, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.deactivate_expired_ads() SET search_path = public, pg_temp;
ALTER FUNCTION public.debit_pixels(bigint, bigint, text, text, text, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.delete_developer_account(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.distribute_event_rewards(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.earn_pixels(bigint, text, text, text, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.event_damage_log_prune(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.event_dau_lift(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.event_funnel(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.event_retention_split(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.event_tier_distribution(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.fill_city_lots_for(bigint[]) SET search_path = public, pg_temp;
ALTER FUNCTION public.finish_city_lots_seed(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.game_events_prune(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_ad_daily_stats(date, date, text[]) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_ad_stats(date, date, text[]) SET search_path = public, pg_temp;
ALTER FUNCTION public.get_auth_users_without_developer() SET search_path = public, pg_temp;
ALTER FUNCTION public.grant_emblem(bigint, text, text, jsonb, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.grant_event_reward(uuid, bigint, text, text, text, int, text, int) SET search_path = public, pg_temp;
ALTER FUNCTION public.grant_league_reward(bigint, uuid, date, int, int, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.heartbeat_visitor(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.increment_hired_count(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.increment_job_counter(uuid, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.increment_kudos_count(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.increment_referral_count(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.increment_visit_count(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.log_game_event(text, bigint, uuid, jsonb) SET search_path = public, pg_temp;
ALTER FUNCTION public.log_game_events_batch(jsonb) SET search_path = public, pg_temp;
ALTER FUNCTION public.play_day_points(date, date) SET search_path = public, pg_temp;
ALTER FUNCTION public.pvp_credit_kill(bigint, bigint, integer, boolean, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.pvp_kill_log_prune(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.rank_event_standings(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.rebuild_emblem_grants(bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.recalculate_ranks() SET search_path = public, pg_temp;
ALTER FUNCTION public.record_wrapped_open(text, int, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.record_wrapped_open(text, int, text, int) SET search_path = public, pg_temp;
ALTER FUNCTION public.record_wrapped_open(text, int, text, int, boolean) SET search_path = public, pg_temp;
ALTER FUNCTION public.refresh_sky_ad_stats() SET search_path = public, pg_temp;
ALTER FUNCTION public.register_event_participation(uuid, bigint) SET search_path = public, pg_temp;
ALTER FUNCTION public.release_event_rewards(uuid) SET search_path = public, pg_temp;
ALTER FUNCTION public.reset_city_lots_seed(text) SET search_path = public, pg_temp;
ALTER FUNCTION public.seed_city_lots(text, jsonb) SET search_path = public, pg_temp;
ALTER FUNCTION public.spend_pixels(bigint, text, text, bigint, boolean, inet, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.upsert_arcade_visit(uuid, uuid) SET search_path = public, pg_temp;

COMMIT;
