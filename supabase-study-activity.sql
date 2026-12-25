begin;

create schema if not exists recall_lab_private;
revoke all on schema recall_lab_private from public, anon, authenticated;

create table if not exists recall_lab_private.study_activity (
  user_id uuid primary key references auth.users (id) on delete cascade,
  studied_at timestamptz not null
);

alter table recall_lab_private.study_activity enable row level security;
revoke all on recall_lab_private.study_activity from public, anon, authenticated;

create index if not exists recall_lab_study_activity_studied_at_idx
  on recall_lab_private.study_activity (studied_at);

create or replace function public.recall_lab_record_study()
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into recall_lab_private.study_activity as activity (user_id, studied_at)
  select account.user_id, pg_catalog.statement_timestamp()
  from (select auth.uid() as user_id) as account
  where account.user_id is not null
  on conflict (user_id) do update
    set studied_at = excluded.studied_at
    where activity.studied_at <= excluded.studied_at - interval '30 seconds';
$$;

create or replace function public.recall_lab_studying_count()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.count(*)
  from recall_lab_private.study_activity
  where studied_at >= pg_catalog.statement_timestamp() - interval '1 hour';
$$;

revoke all on function public.recall_lab_record_study() from public, anon, authenticated, service_role;
grant execute on function public.recall_lab_record_study() to authenticated;
revoke all on function public.recall_lab_studying_count() from public, anon, authenticated, service_role;
grant execute on function public.recall_lab_studying_count() to anon, authenticated;

commit;
