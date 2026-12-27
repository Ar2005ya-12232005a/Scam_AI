-- Family sharing. Paste into the Supabase SQL editor of a new project and run once.
-- Also turn on: Authentication > Sign In / Providers > Allow anonymous sign-ins.
--
-- Everyone signs in anonymously, so "authenticated" below includes strangers.
-- The app never writes family_links directly: only the functions here do.

create table public.family_links (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users (id) on delete cascade,
  child_id uuid references auth.users (id) on delete cascade,
  code_hash bytea unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  revoked_at timestamptz
);
create index family_links_parent on public.family_links (parent_id) where revoked_at is null;
create index family_links_child on public.family_links (child_id) where revoked_at is null;

-- Summary scores only. The checks keep conversation text out.
create table public.results (
  id bigint generated always as identity primary key,
  parent_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scenario_id text not null check (scenario_id ~ '^[a-z0-9-]{1,40}$'),
  lang text not null check (lang in ('hi', 'en')),
  truth text not null check (truth in ('scam', 'genuine')),
  trust text not null check (trust in ('blind', 'calibrated', 'no_trust')),
  ended_by text not null check (ended_by in ('stop', 'verify', 'script_end')),
  key_step_id text check (key_step_id ~ '^[a-z0-9-]{1,40}$'),
  seen text[] not null check (cardinality(seen) <= 8 and seen <@ array[
    'authority', 'fear', 'urgency', 'secrecy', 'guilt', 'money_request', 'data_request', 'link_or_app']),
  missed text[] not null check (missed <@ seen and cardinality(missed) <= 8),
  finished_at timestamptz not null
);
create index results_parent on public.results (parent_id, finished_at desc);

create table public.join_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  tried_at timestamptz not null default now()
);
create index join_attempts_user on public.join_attempts (user_id, tried_at);

alter table public.family_links enable row level security;
alter table public.results enable row level security;
alter table public.join_attempts enable row level security; -- no policies: functions only

revoke all on public.family_links, public.results, public.join_attempts from anon, authenticated;
grant select (id, parent_id, child_id, expires_at, joined_at, revoked_at) on public.family_links to authenticated;
grant select on public.results to authenticated;
grant insert (scenario_id, lang, truth, trust, ended_by, key_step_id, seen, missed, finished_at)
  on public.results to authenticated;

create policy "see your own links" on public.family_links for select to authenticated
  using ((select auth.uid()) in (parent_id, child_id));

create policy "parent reads own results" on public.results for select to authenticated
  using (parent_id = (select auth.uid()));

create policy "linked child reads results" on public.results for select to authenticated
  using (exists (
    select 1 from public.family_links l
    where l.parent_id = results.parent_id
      and l.child_id = (select auth.uid())
      and l.revoked_at is null
  ));

-- Only while sharing is on, so nothing is stored without the parent's agreement.
create policy "parent adds own results while sharing" on public.results for insert to authenticated
  with check (parent_id = (select auth.uid()) and exists (
    select 1 from public.family_links l
    where l.parent_id = (select auth.uid()) and l.revoked_at is null
  ));

create function public.hash_family_code(code text) returns bytea
language sql immutable set search_path = ''
as $$ select sha256(convert_to(upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g')), 'UTF8')) $$;

-- Parent: agree to share. Returns a one-time code and cancels earlier unused ones.
create function public.create_family_code() returns table (code text, expires_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  -- 32 characters, without 0/O and 1/I, so every random byte maps evenly.
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  random bytea := uuid_send(gen_random_uuid());
  new_code text := '';
  ends timestamptz := now() + interval '15 minutes';
begin
  if me is null then raise exception 'not signed in'; end if;
  -- Bytes 6 and 8 of a random uuid hold fixed version bits, so skip them.
  for i in 0..9 loop
    continue when i in (6, 8);
    new_code := new_code || substr(letters, get_byte(random, i) % 32 + 1, 1);
  end loop;
  delete from public.family_links l where l.parent_id = me and l.child_id is null;
  insert into public.family_links (parent_id, code_hash, expires_at)
    values (me, public.hash_family_code(new_code), ends);
  return query select new_code, ends;
end $$;

-- Child: use a code. Returns 'ok', 'invalid' or 'too_many'. It must not raise on
-- a wrong code, because that would undo the count of wrong tries.
create function public.join_family(code text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  link uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0)); -- count one try at a time
  if (select count(*) from public.join_attempts a
      where a.user_id = me and a.tried_at > now() - interval '1 hour') >= 5 then
    return 'too_many';
  end if;

  update public.family_links l
    set child_id = me, joined_at = now(), code_hash = null
    where l.code_hash = public.hash_family_code(join_family.code)
      and l.child_id is null and l.revoked_at is null
      and l.expires_at > now() and l.parent_id <> me
    returning l.id into link;

  if link is null then
    insert into public.join_attempts (user_id) values (me);
    return 'invalid';
  end if;
  -- One parent at a time, so two people's results are never mixed together.
  update public.family_links l set revoked_at = now()
    where l.child_id = me and l.id <> link and l.revoked_at is null;
  return 'ok';
end $$;

-- Parent: stop sharing with everyone, and delete what was shared.
create function public.stop_sharing() returns void
language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  update public.family_links l set revoked_at = now(), code_hash = null
    where l.parent_id = me and l.revoked_at is null;
  delete from public.results r where r.parent_id = me;
end $$;

revoke execute on function public.hash_family_code(text), public.create_family_code(),
  public.join_family(text), public.stop_sharing() from public, anon, authenticated;
grant execute on function public.create_family_code(), public.join_family(text),
  public.stop_sharing() to authenticated;
