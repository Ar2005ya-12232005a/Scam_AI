-- Family invite links. Paste into the Supabase SQL editor after schema.sql.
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

  -- The same person may agree again, for example after they stopped sharing.
  update public.family_invites i set accepted_by = me
    where i.token_hash = sha256(convert_to(accept_family_invite.token, 'UTF8'))
      and (i.accepted_by is null or i.accepted_by = me)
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
