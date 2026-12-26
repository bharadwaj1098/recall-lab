begin;

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
declare
  gateway_jwt constant text := 'RECALL_LAB_LEGACY_ANON_JWT';
  gateway_secret_id uuid;
begin
  if gateway_jwt !~ '^eyJ[A-Za-z0-9_-]+[.][A-Za-z0-9_-]+[.][A-Za-z0-9_-]+$' then
    raise exception 'Set the project''s public legacy anon JWT before configuring Recall Lab reminders';
  end if;
  select id into gateway_secret_id from vault.secrets where name = 'recall_lab_push_gateway_jwt';
  if gateway_secret_id is null then
    perform vault.create_secret(gateway_jwt, 'recall_lab_push_gateway_jwt', 'Public anon JWT for the Edge gateway');
  else
    perform vault.update_secret(gateway_secret_id, gateway_jwt);
  end if;
  if not exists (select 1 from vault.secrets where name = 'recall_lab_push_cron_key') then
    perform vault.create_secret(
      replace(pg_catalog.gen_random_uuid()::text || pg_catalog.gen_random_uuid()::text, '-', ''),
      'recall_lab_push_cron_key',
      'Authenticates Recall Lab reminder dispatches from Postgres'
    );
  end if;
end;
$$;

create or replace function recall_lab_private.invoke_reminder_dispatch()
returns bigint
language sql
volatile
set search_path = ''
as $$
  select net.http_post(
    url := 'https://uqudydezmejjrtzaqyub.supabase.co/functions/v1/recall-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || gateway_key.decrypted_secret,
      'x-recall-cron', cron_key.decrypted_secret
    ),
    timeout_milliseconds := 120000
  )
  from vault.decrypted_secrets as cron_key
  cross join vault.decrypted_secrets as gateway_key
  where cron_key.name = 'recall_lab_push_cron_key' and gateway_key.name = 'recall_lab_push_gateway_jwt';
$$;

revoke all on function recall_lab_private.invoke_reminder_dispatch() from public, anon, authenticated, service_role;

select cron.schedule(
  'recall-lab-review-reminders',
  '*/5 * * * *',
  'select recall_lab_private.invoke_reminder_dispatch();'
);

select recall_lab_private.invoke_reminder_dispatch() as queued_request_id;

commit;
