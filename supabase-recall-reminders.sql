begin;

create extension if not exists supabase_vault with schema vault;
create schema if not exists recall_lab_private;
revoke all on schema recall_lab_private from public, anon, authenticated;

create table if not exists recall_lab_private.push_keys (
  singleton boolean primary key default true check (singleton),
  public_key text not null,
  private_key text not null
);

create table if not exists recall_lab_private.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_secret text not null,
  notified_keys text[] not null default '{}',
  next_attempt_at timestamptz not null default '-infinity',
  lease uuid,
  failures integer not null default 0
);

alter table recall_lab_private.push_keys enable row level security;
alter table recall_lab_private.push_subscriptions enable row level security;
revoke all on recall_lab_private.push_keys, recall_lab_private.push_subscriptions
  from public, anon, authenticated, service_role;

create index if not exists recall_lab_push_user_idx
  on recall_lab_private.push_subscriptions (user_id);

create or replace function public.recall_lab_push_public_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select public_key
  from recall_lab_private.push_keys
  where singleton and (select auth.uid()) is not null;
$$;

create or replace function public.recall_lab_push_subscribe(
  p_endpoint text, p_p256dh text, p_auth text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  account uuid := auth.uid();
begin
  if account is null or p_endpoint is null or p_p256dh is null or p_auth is null
    or octet_length(p_endpoint) > 1650
    or p_endpoint !~ '^https://(fcm[.]googleapis[.]com|([a-z0-9-]+[.])*push[.]services[.]mozilla[.]com|([a-z0-9-]+[.])+push[.]apple[.]com|([a-z0-9-]+[.])+notify[.]windows[.]com)/[^[:space:]#]+$'
    or p_p256dh !~ '^B[A-Za-z0-9_-]{86}$'
    or p_auth !~ '^[A-Za-z0-9_-]{22}$'
    or not exists (select 1 from recall_lab_private.push_keys)
  then
    return false;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(account::text, 493007));

  if exists (
    select 1 from recall_lab_private.push_subscriptions
    where user_id = account and endpoint = p_endpoint and p256dh = p_p256dh and auth_secret = p_auth
  ) then
    return true;
  end if;

  if (
    select count(*) from recall_lab_private.push_subscriptions
    where user_id = account and endpoint <> p_endpoint
  ) >= 8 then
    return false;
  end if;

  insert into recall_lab_private.push_subscriptions as subscription (user_id, endpoint, p256dh, auth_secret)
  values (account, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set
    p256dh = excluded.p256dh,
    auth_secret = excluded.auth_secret,
    notified_keys = '{}',
    next_attempt_at = '-infinity',
    lease = null,
    failures = 0
  where subscription.user_id = account;

  return found;
end;
$$;

create or replace function public.recall_lab_push_enabled(p_endpoint text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from recall_lab_private.push_subscriptions
    where user_id = (select auth.uid()) and endpoint = p_endpoint
  );
$$;

create or replace function public.recall_lab_push_unsubscribe(p_endpoint text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from recall_lab_private.push_subscriptions
  where user_id = (select auth.uid()) and endpoint = p_endpoint;
  return found;
end;
$$;

create or replace function recall_lab_private.push_due_keys(p_snapshot jsonb, p_now bigint)
returns text[]
language sql
immutable
set search_path = ''
as $$
  with saved_reviews as (
    select key as title,
      case when jsonb_typeof(value -> 'due') = 'number' and (value ->> 'due') ~ '^[0-9]{1,16}$'
        then (value ->> 'due')::bigint
      end as due
    from jsonb_each(p_snapshot -> 'reviews')
    where char_length(key) between 1 and 200
  ), attempts as (
    select attempt ->> 'title' as title, attempt ->> 'id' as id, attempt ->> 'outcome' as outcome,
      case when jsonb_typeof(attempt -> 'at') = 'number' and (attempt ->> 'at') ~ '^[0-9]{1,16}$'
        then (attempt ->> 'at')::bigint
      end as attempted_at
    from jsonb_array_elements(p_snapshot -> 'attempts') as entry(attempt)
    where jsonb_typeof(attempt -> 'title') = 'string'
      and char_length(attempt ->> 'title') between 1 and 200
      and jsonb_typeof(attempt -> 'id') = 'string'
      and char_length(attempt ->> 'id') between 1 and 128
      and attempt ->> 'outcome' in ('stuck', 'hinted', 'solo')
  ), latest_attempts as (
    select distinct on (title) title, attempted_at, outcome
    from attempts
    where attempted_at between 0 and 8640000000000000
    order by title, attempted_at desc, id collate "C" desc
  ), schedules as (
    select title, due
    from saved_reviews
    where due between 0 and 8640000000000000
    union all
    select attempt.title,
      least(8640000000000000, attempted_at + case outcome
        when 'stuck' then 86400000
        when 'hinted' then 259200000
        when 'solo' then 604800000
      end)
    from latest_attempts as attempt
    where not exists (
      select 1 from saved_reviews as review
      where review.title = attempt.title and review.due between 0 and 8640000000000000
    )
  )
  select coalesce(array_agg(jsonb_build_array(title, due)::text order by due, title), '{}'::text[])
  from (
    select title, due
    from schedules
    where due <= p_now
    order by due, title
    limit 200
  ) as due_reviews;
$$;

create or replace function public.recall_lab_push_claim(
  p_cron_key text, p_public_key text, p_private_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  clock_at timestamptz := statement_timestamp();
  clock_ms bigint := floor(extract(epoch from clock_at) * 1000);
  claims jsonb;
begin
  if p_cron_key is null or p_cron_key !~ '^[0-9a-f]{64}$' or not exists (
    select 1 from vault.decrypted_secrets
    where name = 'recall_lab_push_cron_key' and decrypted_secret = p_cron_key
  ) then
    return null;
  end if;

  if not exists (select 1 from recall_lab_private.push_keys) then
    insert into recall_lab_private.push_keys (public_key, private_key)
    values (p_public_key, p_private_key)
    on conflict (singleton) do nothing;
  end if;

  with candidates as (
    select subscription.id, due.keys
    from recall_lab_private.push_subscriptions as subscription
    join public.recall_lab_progress as progress using (user_id)
    cross join lateral (
      select recall_lab_private.push_due_keys(progress.snapshot, clock_ms) as keys
      offset 0
    ) as due
    where subscription.next_attempt_at <= clock_at
      and not due.keys <@ subscription.notified_keys
    order by subscription.next_attempt_at, subscription.id
    limit 24
    for update of subscription skip locked
  ), leased as (
    update recall_lab_private.push_subscriptions as subscription
    set lease = pg_catalog.gen_random_uuid(),
        next_attempt_at = clock_at + interval '5 minutes'
    from candidates
    where subscription.id = candidates.id
    returning subscription.id, subscription.lease, subscription.endpoint, subscription.p256dh,
      subscription.auth_secret, candidates.keys
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'lease', lease, 'endpoint', endpoint, 'p256dh', p256dh, 'auth', auth_secret,
    'keys', keys
  )), '[]'::jsonb)
  into claims
  from leased;

  return (
    select jsonb_build_object('publicKey', public_key, 'privateKey', private_key, 'jobs', claims)
    from recall_lab_private.push_keys
    where singleton
  );
end;
$$;

create or replace function public.recall_lab_push_finish(
  p_id bigint, p_lease uuid, p_keys text[], p_result text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  case p_result
    when 'sent' then
      update recall_lab_private.push_subscriptions
      set notified_keys = p_keys, lease = null, failures = 0,
          next_attempt_at = statement_timestamp() + interval '5 minutes'
      where id = p_id and lease = p_lease;
    when 'expired' then
      delete from recall_lab_private.push_subscriptions
      where id = p_id and lease = p_lease;
    when 'retry' then
      update recall_lab_private.push_subscriptions
      set lease = null, failures = least(failures + 1, 6),
          next_attempt_at = statement_timestamp() + interval '5 minutes' * (2 ^ (least(failures, 5) + 1))
      where id = p_id and lease = p_lease;
  end case;
end;
$$;

revoke all on function public.recall_lab_push_public_key(),
  public.recall_lab_push_subscribe(text, text, text),
  public.recall_lab_push_enabled(text),
  public.recall_lab_push_unsubscribe(text),
  public.recall_lab_push_claim(text, text, text),
  public.recall_lab_push_finish(bigint, uuid, text[], text)
from public, anon, authenticated, service_role;

grant execute on function public.recall_lab_push_public_key(),
  public.recall_lab_push_subscribe(text, text, text),
  public.recall_lab_push_enabled(text),
  public.recall_lab_push_unsubscribe(text)
to authenticated;

grant execute on function public.recall_lab_push_claim(text, text, text),
  public.recall_lab_push_finish(bigint, uuid, text[], text)
to service_role;

commit;
