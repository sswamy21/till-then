-- =============================================================================
-- TillThen — Shared Countdowns for Two (Supabase Schema)
-- =============================================================================
-- Run this entire script in your Supabase project:
--   Dashboard -> SQL Editor -> New Query -> Paste -> Run
--
-- Also enable Anonymous Sign-Ins:
--   Dashboard -> Authentication -> Providers -> Anonymous Sign-Ins -> Enable
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our Countdowns',
  invite_code text not null unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint spaces_name_length check (char_length(trim(name)) between 1 and 48),
  constraint spaces_invite_code_format check (invite_code ~ '^[A-Z0-9]{6}$')
);

create table if not exists public.space_members (
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id),
  constraint space_members_name_length check (char_length(trim(display_name)) between 1 and 32)
);

create table if not exists public.countdowns (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  title text not null,
  target_date timestamptz not null,
  is_all_day boolean not null default true,
  emoji text not null default '✨',
  theme_id text not null default 'sunset',
  note text,
  is_pinned boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_by_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint countdowns_title_length check (char_length(trim(title)) between 1 and 60),
  constraint countdowns_note_length check (note is null or char_length(note) <= 240)
);

create index if not exists idx_space_members_user_id on public.space_members (user_id);
create index if not exists idx_countdowns_space_id on public.countdowns (space_id);
create index if not exists idx_countdowns_target_date on public.countdowns (space_id, target_date);

-- Explicit Data API grants (locked down to authenticated users only; RLS enforces row access)
revoke all on table public.spaces from anon, public;
revoke all on table public.space_members from anon, public;
revoke all on table public.countdowns from anon, public;

grant select, update on table public.spaces to authenticated;
grant select, update on table public.space_members to authenticated;
grant select, insert, update, delete on table public.countdowns to authenticated;

-- -----------------------------------------------------------------------------
-- 2. Helper Functions & Triggers
-- -----------------------------------------------------------------------------

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_spaces_updated_at on public.spaces;
create trigger trg_spaces_updated_at
  before update on public.spaces
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_countdowns_updated_at on public.countdowns;
create trigger trg_countdowns_updated_at
  before update on public.countdowns
  for each row execute function public.handle_updated_at();

-- Keep at most one pinned countdown per space
create or replace function public.ensure_single_pinned()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_pinned then
    update public.countdowns
    set is_pinned = false
    where space_id = new.space_id
      and id <> new.id
      and is_pinned = true;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_countdowns_single_pinned on public.countdowns;
create trigger trg_countdowns_single_pinned
  after insert or update of is_pinned on public.countdowns
  for each row
  when (new.is_pinned = true)
  execute function public.ensure_single_pinned();

-- Safe invite code generator (excludes ambiguous chars: 0, O, 1, I)
create or replace function public.generate_invite_code()
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_bytes bytea;
  v_i int;
begin
  loop
    v_bytes := gen_random_bytes(6);
    v_code := '';
    for v_i in 0..5 loop
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, v_i) % length(v_alphabet)) + 1, 1);
    end loop;

    exit when not exists (select 1 from public.spaces where invite_code = v_code);
  end loop;

  return v_code;
end;
$$;

-- Check if current authenticated user belongs to a given space
create or replace function public.is_space_member(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.space_members
    where space_id = p_space_id
      and user_id = auth.uid()
  );
$$;

-- Internal helper functions should not be callable directly over the public API
revoke execute on function public.handle_updated_at() from public, anon, authenticated;
revoke execute on function public.ensure_single_pinned() from public, anon, authenticated;
revoke execute on function public.generate_invite_code() from public, anon, authenticated;
revoke execute on function public.is_space_member(uuid) from public, anon;
grant execute on function public.is_space_member(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.countdowns enable row level security;

-- Spaces policies
drop policy if exists "Members can view their space" on public.spaces;
create policy "Members can view their space"
  on public.spaces for select
  to authenticated
  using (public.is_space_member(id));

drop policy if exists "Members can update their space" on public.spaces;
create policy "Members can update their space"
  on public.spaces for update
  to authenticated
  using (public.is_space_member(id))
  with check (public.is_space_member(id));

-- Space members policies
drop policy if exists "Members can view space members" on public.space_members;
create policy "Members can view space members"
  on public.space_members for select
  to authenticated
  using (public.is_space_member(space_id));

drop policy if exists "Members can update their own display name" on public.space_members;
create policy "Members can update their own display name"
  on public.space_members for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Countdowns policies
drop policy if exists "Members can view countdowns" on public.countdowns;
create policy "Members can view countdowns"
  on public.countdowns for select
  to authenticated
  using (public.is_space_member(space_id));

drop policy if exists "Members can create countdowns" on public.countdowns;
create policy "Members can create countdowns"
  on public.countdowns for insert
  to authenticated
  with check (public.is_space_member(space_id) and created_by = (select auth.uid()));

drop policy if exists "Members can update countdowns" on public.countdowns;
create policy "Members can update countdowns"
  on public.countdowns for update
  to authenticated
  using (public.is_space_member(space_id))
  with check (public.is_space_member(space_id));

drop policy if exists "Members can delete countdowns" on public.countdowns;
create policy "Members can delete countdowns"
  on public.countdowns for delete
  to authenticated
  using (public.is_space_member(space_id));

-- -----------------------------------------------------------------------------
-- 4. Atomic Pairing & Space Management RPCs
-- -----------------------------------------------------------------------------

create or replace function public.create_couple_space(
  p_display_name text,
  p_space_name text default null
)
returns public.spaces
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := trim(coalesce(p_display_name, ''));
  v_space_name text := trim(coalesce(p_space_name, ''));
  v_space public.spaces;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if char_length(v_name) < 1 then
    raise exception 'Please enter your name';
  end if;

  if char_length(v_space_name) < 1 then
    v_space_name := v_name || '''s Space';
  end if;

  -- Remove any previous memberships and delete spaces that become empty
  with removed as (
    delete from public.space_members
    where user_id = v_uid
    returning space_id
  )
  delete from public.spaces s
  where s.id in (select space_id from removed)
    and not exists (select 1 from public.space_members sm where sm.space_id = s.id);

  insert into public.spaces (name, invite_code, created_by)
  values (left(v_space_name, 48), public.generate_invite_code(), v_uid)
  returning * into v_space;

  insert into public.space_members (space_id, user_id, display_name)
  values (v_space.id, v_uid, left(v_name, 32));

  return v_space;
end;
$$;

create or replace function public.join_space_by_code(
  p_invite_code text,
  p_display_name text
)
returns public.spaces
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_invite_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_name text := trim(coalesce(p_display_name, ''));
  v_space public.spaces;
  v_member_count int;
  v_already_member boolean;
  v_partner_name text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if char_length(v_name) < 1 then
    raise exception 'Please enter your name';
  end if;

  if char_length(v_code) <> 6 then
    raise exception 'Invite code must be 6 characters';
  end if;

  select * into v_space
  from public.spaces
  where invite_code = v_code
  for update;

  if not found then
    raise exception 'Invite code not found. Double-check the 6 characters and try again.';
  end if;

  select exists (
    select 1 from public.space_members
    where space_id = v_space.id and user_id = v_uid
  ) into v_already_member;

  if v_already_member then
    update public.space_members
    set display_name = left(v_name, 32)
    where space_id = v_space.id and user_id = v_uid;
    return v_space;
  end if;

  select count(*) into v_member_count
  from public.space_members
  where space_id = v_space.id;

  if v_member_count >= 2 then
    raise exception 'This space already has two people paired.';
  end if;

  select display_name into v_partner_name
  from public.space_members
  where space_id = v_space.id
  order by joined_at asc
  limit 1;

  -- Remove any previous memberships and clean up any empty space
  with removed as (
    delete from public.space_members
    where user_id = v_uid
    returning space_id
  )
  delete from public.spaces s
  where s.id in (select space_id from removed)
    and s.id <> v_space.id
    and not exists (select 1 from public.space_members sm where sm.space_id = s.id);

  insert into public.space_members (space_id, user_id, display_name)
  values (v_space.id, v_uid, left(v_name, 32));

  -- Automatically upgrade default "<Partner>'s Space" name to "<Partner> & <You>"
  if v_partner_name is not null and v_space.name = v_partner_name || '''s Space' then
    update public.spaces
    set name = left(v_partner_name || ' & ' || v_name, 48)
    where id = v_space.id
    returning * into v_space;
  end if;

  return v_space;
end;
$$;

create or replace function public.regenerate_invite_code(p_space_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_code text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if not public.is_space_member(p_space_id) then
    raise exception 'Not a member of this space';
  end if;

  v_code := public.generate_invite_code();

  update public.spaces
  set invite_code = v_code
  where id = p_space_id;

  return v_code;
end;
$$;

create or replace function public.leave_space(p_space_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining int;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  delete from public.space_members
  where space_id = p_space_id and user_id = auth.uid();

  select count(*) into v_remaining
  from public.space_members
  where space_id = p_space_id;

  if v_remaining = 0 then
    delete from public.spaces where id = p_space_id;
  end if;
end;
$$;

-- Restrict RPC execution strictly to authenticated users (not PUBLIC/anon)
revoke execute on function public.create_couple_space(text, text) from public, anon;
revoke execute on function public.join_space_by_code(text, text) from public, anon;
revoke execute on function public.regenerate_invite_code(uuid) from public, anon;
revoke execute on function public.leave_space(uuid) from public, anon;

grant execute on function public.create_couple_space(text, text) to authenticated;
grant execute on function public.join_space_by_code(text, text) to authenticated;
grant execute on function public.regenerate_invite_code(uuid) to authenticated;
grant execute on function public.leave_space(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Enable Realtime
-- -----------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'countdowns'
  ) then
    alter publication supabase_realtime add table public.countdowns;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'space_members'
  ) then
    alter publication supabase_realtime add table public.space_members;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'spaces'
  ) then
    alter publication supabase_realtime add table public.spaces;
  end if;
end;
$$;
