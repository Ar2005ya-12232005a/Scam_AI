-- Family invite links and private report links. Paste into the Supabase SQL editor after schema.sql.
-- Safe to run more than once.
--
-- The child creates a link. Nothing is shared until the parent opens it and agrees.
-- After that the rules in schema.sql decide who can read and add results.

create table if not exists public.family_invites (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references auth.users (id) on delete cascade,
  token_hash bytea not null unique,
  accepted_by uuid references auth.users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists family_invites_child on public.family_invites (child_id, created_at desc);

alter table public.family_invites enable row level security; -- no policies: functions only
revoke all on public.family_invites from anon, authenticated;

-- Child: make a link that one person can accept within 7 days.
create or replace function public.create_family_invite() returns table (token text, expires_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  -- 122 random bits: too many to guess, so wrong tries need no limit.
  new_token text := replace(gen_random_uuid()::text, '-', '');
  ends timestamptz := now() + interval '7 days';
begin
  if me is null then raise exception 'not signed in'; end if;
  insert into public.family_invites (child_id, token_hash, expires_at)
    values (me, sha256(convert_to(new_token, 'UTF8')), ends);
  -- Keep the newest five, so making links again and again cannot fill the table.
  delete from public.family_invites i where i.child_id = me and i.id not in (
    select k.id from public.family_invites k where k.child_id = me order by k.created_at desc limit 5);
  return query select new_token, ends;
end $$;

-- Parent: agree to share with whoever sent the link. Returns 'ok', 'own' or 'invalid'.
create or replace function public.accept_family_invite(token text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  sender uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.family_invites i
      where i.token_hash = sha256(convert_to(accept_family_invite.token, 'UTF8')) and i.child_id = me) then
    return 'own';
  end if;

  -- The same person may agree again, for example after they stopped sharing. Someone new may
  -- take over while no practice is saved, as when a child tried the link before sending it.
  update public.family_invites i set accepted_by = me
    where i.token_hash = sha256(convert_to(accept_family_invite.token, 'UTF8'))
      and (i.accepted_by is null or i.accepted_by = me
        or (not exists (select 1 from public.results r where r.parent_id = i.accepted_by)
          and exists (select 1 from public.family_links l
            where l.parent_id = i.accepted_by and l.child_id = i.child_id and l.revoked_at is null)))
      and i.expires_at > now()
    returning i.child_id into sender;
  if sender is null then return 'invalid'; end if;

  -- One parent at a time, so two people's results are never mixed together.
  update public.family_links l set revoked_at = now()
    where l.child_id = sender and l.revoked_at is null;
  insert into public.family_links (parent_id, child_id, expires_at, joined_at)
    values (me, sender, now(), now());
  return 'ok';
end $$;

revoke execute on function public.create_family_invite(), public.accept_family_invite(text)
  from public, anon, authenticated;
grant execute on function public.create_family_invite(), public.accept_family_invite(text) to authenticated;

-- Private report links: a child's way back to the report on another phone or browser.
-- Whoever holds the link can read the report, so only its hash is kept here.
create table if not exists public.family_report_keys (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references auth.users (id) on delete cascade,
  key_hash bytea not null unique,
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists family_report_keys_child on public.family_report_keys (child_id, created_at desc);

alter table public.family_report_keys enable row level security; -- no policies: functions only
revoke all on public.family_report_keys from anon, authenticated;

-- Child: make a private link to the report. The newest five keep working.
create or replace function public.create_report_key() returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  new_key text := replace(gen_random_uuid()::text, '-', ''); -- 122 random bits
begin
  if me is null then raise exception 'not signed in'; end if;
  insert into public.family_report_keys (child_id, key_hash)
    values (me, sha256(convert_to(new_key, 'UTF8')));
  delete from public.family_report_keys k where k.child_id = me and k.id not in (
    select n.id from public.family_report_keys n where n.child_id = me order by n.created_at desc limit 5);
  return new_key;
end $$;

-- Child: the report, for whoever is signed in or holds a private link. Only while the
-- parent shares: when they stop, every link shows nothing.
create or replace function public.family_report(report_key text default null) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  child uuid := auth.uid();
  parent uuid;
  since timestamptz;
  sent public.family_invites;
begin
  if report_key is not null then
    select k.child_id into child from public.family_report_keys k
      where k.key_hash = sha256(convert_to(report_key, 'UTF8'));
    if child is null then return jsonb_build_object('status', 'invalid'); end if;
  end if;
  if child is null then return jsonb_build_object('status', 'none'); end if;

  select l.parent_id, l.joined_at into parent, since from public.family_links l
    where l.child_id = child and l.revoked_at is null order by l.joined_at desc limit 1;
  if parent is not null then
    return jsonb_build_object('status', 'joined', 'at', since,
      'total', (select count(*) from public.results r where r.parent_id = parent),
      'results', (select coalesce(jsonb_agg(jsonb_build_object(
          'scenarioId', r.scenario_id, 'lang', r.lang, 'truth', r.truth, 'trust', r.trust, 'endedBy', r.ended_by,
          'keyStepId', r.key_step_id, 'seen', r.seen, 'missed', r.missed, 'finishedAt', r.finished_at)
          order by r.finished_at), '[]'::jsonb)
        from (select * from public.results a where a.parent_id = parent order by a.finished_at desc limit 50) r));
  end if;

  select * into sent from public.family_invites i where i.child_id = child order by i.created_at desc limit 1;
  return case
    when sent.id is not null and sent.accepted_by is null and sent.expires_at > now()
      then jsonb_build_object('status', 'waiting', 'at', sent.expires_at)
    when sent.accepted_by is not null or exists (select 1 from public.family_links l where l.child_id = child)
      then jsonb_build_object('status', 'stopped')
    when sent.id is not null then jsonb_build_object('status', 'expired')
    else jsonb_build_object('status', 'none') end;
end $$;

revoke execute on function public.create_report_key(), public.family_report(text) from public, anon, authenticated;
grant execute on function public.create_report_key() to authenticated;
grant execute on function public.family_report(text) to anon, authenticated;
