-- 012: a "finish by" date per book. Additive and safe to re-run.
-- Insights uses it to show how many words a day the writer needs to finish on time.
alter table public.projects add column if not exists deadline date;
