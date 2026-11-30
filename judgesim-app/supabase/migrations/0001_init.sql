-- JUDGEsim database schema.
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run.
-- Privacy model: every team row is readable only by the team that owns it.
-- Experts read only questions addressed to them. Administrators get anonymous totals,
-- expert profiles and contact-form messages, and nothing from team accounts.

create extension if not exists pgcrypto;

-- ---------- roles ----------
do $$ begin
  create type public.app_role as enum ('team', 'expert', 'admin');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'team',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

-- ---------- team data (private to the owner) ----------
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  ftc_number text not null check (ftc_number ~ '^[0-9]{1,6}$'),
  country text not null check (char_length(country) between 1 and 80),
  city text check (city is null or char_length(city) <= 80),
  consent_ai boolean not null default false,
  consent_guardian boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  file_path text,
  file_name text not null,
  pages int,
  words int,
  excerpt text,
  analysis jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists portfolios_owner_idx on public.portfolios (owner_id, created_at desc);

create table if not exists public.simulations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  mode text not null check (mode in ('structured', 'pit')),
  presentation text not null default '',
  qa jsonb not null default '[]'::jsonb,
  metrics jsonb not null default '{}'::jsonb,
  report jsonb not null,
  overall int,
  created_at timestamptz not null default now()
);
create index if not exists simulations_owner_idx on public.simulations (owner_id, created_at desc);

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 20000),
  created_at timestamptz not null default now()
);
create index if not exists chat_owner_idx on public.chat_messages (owner_id, created_at desc);

-- ---------- experts (public profiles, edited by admins) ----------
create table if not exists public.experts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  user_id uuid unique references auth.users (id) on delete set null,
  display_name text not null,
  headline text not null,
  country text,
  languages text[] not null default '{}',
  focus text[] not null default '{}',
  bio text not null default '',
  achievements text[] not null default '{}',
  photo_url text,
  -- Public contact details. Shown on the profile only when filled in.
  contact_email text,
  website_url text,
  linkedin_url text,
  telegram_url text,
  instagram_url text,
  accepts_questions boolean not null default true,
  is_published boolean not null default false,
  is_example boolean not null default false,
  sort_order int not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.expert_questions (
  id uuid primary key default gen_random_uuid(),
  team_owner_id uuid not null references auth.users (id) on delete cascade,
  expert_id uuid not null references public.experts (id) on delete cascade,
  team_label text, -- null when the team asked anonymously
  question text not null check (char_length(question) between 5 and 4000),
  attachments jsonb not null default '[]'::jsonb,
  answer text check (answer is null or char_length(answer) <= 8000),
  answered_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists questions_expert_idx on public.expert_questions (expert_id, created_at desc);
create index if not exists questions_team_idx on public.expert_questions (team_owner_id, created_at desc);

-- ---------- contact form ----------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('general', 'expert_application', 'privacy', 'bug')),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  message text not null check (char_length(message) between 5 and 5000),
  links text check (links is null or char_length(links) <= 1000),
  created_at timestamptz not null default now()
);

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.portfolios enable row level security;
alter table public.simulations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.experts enable row level security;
alter table public.expert_questions enable row level security;
alter table public.contact_messages enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select to authenticated using (id = auth.uid());

drop policy if exists "own team" on public.teams;
create policy "own team" on public.teams for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "own portfolios" on public.portfolios;
create policy "own portfolios" on public.portfolios for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "own simulations" on public.simulations;
create policy "own simulations" on public.simulations for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "own chat" on public.chat_messages;
create policy "own chat" on public.chat_messages for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "published experts are public" on public.experts;
create policy "published experts are public" on public.experts for select to anon, authenticated
  using (is_published or user_id = auth.uid() or public.is_admin());

drop policy if exists "admins manage experts" on public.experts;
create policy "admins manage experts" on public.experts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "team asks" on public.expert_questions;
create policy "team asks" on public.expert_questions for insert to authenticated
  with check (
    team_owner_id = auth.uid()
    and answer is null
    and exists (select 1 from public.experts e where e.id = expert_id and e.is_published and e.accepts_questions)
  );

drop policy if exists "team or addressed expert reads" on public.expert_questions;
create policy "team or addressed expert reads" on public.expert_questions for select to authenticated
  using (
    team_owner_id = auth.uid()
    or exists (select 1 from public.experts e where e.id = expert_id and e.user_id = auth.uid())
  );

drop policy if exists "team deletes own question" on public.expert_questions;
create policy "team deletes own question" on public.expert_questions for delete to authenticated
  using (team_owner_id = auth.uid());

drop policy if exists "anyone can write to us" on public.contact_messages;
create policy "anyone can write to us" on public.contact_messages for insert to anon, authenticated
  with check (true);

drop policy if exists "admins read contact" on public.contact_messages;
create policy "admins read contact" on public.contact_messages for select to authenticated
  using (public.is_admin());

drop policy if exists "admins delete contact" on public.contact_messages;
create policy "admins delete contact" on public.contact_messages for delete to authenticated
  using (public.is_admin());

-- ---------- functions ----------
-- An expert answers a question addressed to them. Only the answer columns change.
create or replace function public.answer_expert_question(p_id uuid, p_answer text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if char_length(coalesce(p_answer, '')) < 2 then raise exception 'Answer is empty'; end if;
  update public.expert_questions q
     set answer = left(p_answer, 8000), answered_at = now()
   where q.id = p_id
     and exists (select 1 from public.experts e where e.id = q.expert_id and e.user_id = auth.uid());
  if not found then raise exception 'Not allowed'; end if;
end $$;

-- Admin links an expert profile to the account that signed up with this email.
create or replace function public.link_expert_account(p_expert uuid, p_email text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_uid uuid;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  select u.id into v_uid from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1;
  if v_uid is null then return false; end if;
  update public.experts set user_id = v_uid where id = p_expert;
  update public.profiles set role = 'expert' where id = v_uid and role = 'team';
  return true;
end $$;

-- Anonymous totals for the admin panel. No names, no content.
create or replace function public.admin_stats()
returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  return json_build_object(
    'teams', (select count(*) from public.teams),
    'countries', (select count(distinct country) from public.teams),
    'simulations', (select count(*) from public.simulations),
    'portfolios', (select count(*) from public.portfolios),
    'questions', (select count(*) from public.expert_questions),
    'answered', (select count(*) from public.expert_questions where answer is not null),
    'experts', (select count(*) from public.experts where is_published)
  );
end $$;

-- A user deletes their own account; every team row cascades with it.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.answer_expert_question(uuid, text) from public, anon;
revoke execute on function public.link_expert_account(uuid, text) from public, anon;
revoke execute on function public.admin_stats() from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.answer_expert_question(uuid, text) to authenticated;
grant execute on function public.link_expert_account(uuid, text) to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolios', 'portfolios', false, 31457280, array['application/pdf'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('expert-photos', 'expert-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "portfolio owner reads" on storage.objects;
create policy "portfolio owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'portfolios' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "portfolio owner uploads" on storage.objects;
create policy "portfolio owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolios' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "portfolio owner deletes" on storage.objects;
create policy "portfolio owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolios' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "admins upload expert photos" on storage.objects;
create policy "admins upload expert photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'expert-photos' and public.is_admin());

drop policy if exists "admins change expert photos" on storage.objects;
create policy "admins change expert photos" on storage.objects for update to authenticated
  using (bucket_id = 'expert-photos' and public.is_admin());

drop policy if exists "admins delete expert photos" on storage.objects;
create policy "admins delete expert photos" on storage.objects for delete to authenticated
  using (bucket_id = 'expert-photos' and public.is_admin());
