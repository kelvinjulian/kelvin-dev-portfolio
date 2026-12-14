-- ============================================================================
-- Kelvin.dev Portfolio v3 — Supabase PostgreSQL Schema & RLS Policies
-- Run this entire file in the Supabase SQL Editor (idempotent / safe to re-run).
-- After running schema.sql, run supabase/seed.sql to pre-seed default content.
-- ============================================================================

-- 1. Admin membership table
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 2. Section-structured JSONB CMS content table (100% editable site copy)
create table if not exists public.site_content (
  section_key text primary key,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Projects table (Selected Work CRUD)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text not null default '',
  description text not null default '',
  category text not null default '',
  year integer,
  role text not null default '',
  tags text[] not null default '{}',
  live_url text not null default '',
  repo_url text not null default '',
  cover_image_url text not null default '',
  gallery text[] not null default '{}',
  is_published boolean not null default false,
  is_featured boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects
  add column if not exists is_featured boolean not null default true;

-- 4. About ID Card Photos table
create table if not exists public.about_photos (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  storage_path text not null default '',
  caption text not null default '',
  is_active boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Global Contact & Availability Settings (singleton row id = 1)
create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  available_for_projects boolean not null default true,
  availability_text text not null default 'Available for projects',
  email text not null default '',
  whatsapp_number text not null default '',
  location text not null default 'Bandung, Indonesia',
  github_url text not null default '',
  linkedin_url text not null default '',
  instagram_url text not null default '',
  resume_url text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.settings
  add column if not exists whatsapp_number text not null default '';

alter table public.settings
  add column if not exists updated_at timestamptz not null default now();

-- 6. Contact Form Inbox Messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null default '',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Triggers & Helper Functions
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists site_content_set_updated_at on public.site_content;
create trigger site_content_set_updated_at
before update on public.site_content
for each row execute function public.set_updated_at();

drop trigger if exists settings_set_updated_at on public.settings;
create trigger settings_set_updated_at
before update on public.settings
for each row execute function public.set_updated_at();

-- SECURITY DEFINER avoids recursive RLS reads on admin_users.
create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

-- ============================================================================
-- Row-Level Security (RLS)
-- ============================================================================
alter table public.admin_users enable row level security;
alter table public.site_content enable row level security;
alter table public.projects enable row level security;
alter table public.about_photos enable row level security;
alter table public.settings enable row level security;
alter table public.contact_messages enable row level security;

grant select on public.site_content, public.projects, public.about_photos, public.settings to anon, authenticated;
grant insert, update, delete on public.site_content, public.projects, public.about_photos, public.settings to authenticated;
grant select, insert, update, delete on public.admin_users to authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;

-- site_content policies
drop policy if exists "Site content is public to read" on public.site_content;
create policy "Site content is public to read"
on public.site_content for select to anon, authenticated
using (true);

drop policy if exists "Admins insert site content" on public.site_content;
create policy "Admins insert site content"
on public.site_content for insert to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins update site content" on public.site_content;
create policy "Admins update site content"
on public.site_content for update to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Admins delete site content" on public.site_content;
create policy "Admins delete site content"
on public.site_content for delete to authenticated
using (public.is_portfolio_admin());

-- projects policies
drop policy if exists "Published projects are public" on public.projects;
create policy "Published projects are public"
on public.projects for select to anon, authenticated
using (is_published = true or public.is_portfolio_admin());

drop policy if exists "Admins insert projects" on public.projects;
create policy "Admins insert projects"
on public.projects for insert to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins update projects" on public.projects;
create policy "Admins update projects"
on public.projects for update to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Admins delete projects" on public.projects;
create policy "Admins delete projects"
on public.projects for delete to authenticated
using (public.is_portfolio_admin());

-- about_photos policies
drop policy if exists "About photos are public to read" on public.about_photos;
create policy "About photos are public to read"
on public.about_photos for select to anon, authenticated
using (true);

drop policy if exists "Admins insert about photos" on public.about_photos;
create policy "Admins insert about photos"
on public.about_photos for insert to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins update about photos" on public.about_photos;
create policy "Admins update about photos"
on public.about_photos for update to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Admins delete about photos" on public.about_photos;
create policy "Admins delete about photos"
on public.about_photos for delete to authenticated
using (public.is_portfolio_admin());

-- settings policies
drop policy if exists "Settings are public to read" on public.settings;
create policy "Settings are public to read"
on public.settings for select to anon, authenticated
using (id = 1);

drop policy if exists "Admins update settings" on public.settings;
create policy "Admins update settings"
on public.settings for update to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Admins insert settings" on public.settings;
create policy "Admins insert settings"
on public.settings for insert to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins delete settings" on public.settings;
create policy "Admins delete settings"
on public.settings for delete to authenticated
using (public.is_portfolio_admin());

-- contact_messages policies (public submit, admin-only read/manage)
drop policy if exists "Anyone can submit contact messages" on public.contact_messages;
create policy "Anyone can submit contact messages"
on public.contact_messages for insert to anon, authenticated
with check (char_length(name) > 0 and char_length(email) > 3 and char_length(message) > 0);

drop policy if exists "Admins read contact messages" on public.contact_messages;
create policy "Admins read contact messages"
on public.contact_messages for select to authenticated
using (public.is_portfolio_admin());

drop policy if exists "Admins update contact messages" on public.contact_messages;
create policy "Admins update contact messages"
on public.contact_messages for update to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Admins delete contact messages" on public.contact_messages;
create policy "Admins delete contact messages"
on public.contact_messages for delete to authenticated
using (public.is_portfolio_admin());

-- admin_users policies
drop policy if exists "Users can check their own admin membership" on public.admin_users;
create policy "Users can check their own admin membership"
on public.admin_users for select to authenticated
using (user_id = (select auth.uid()) or public.is_portfolio_admin());

drop policy if exists "Admins insert admin memberships" on public.admin_users;
create policy "Admins insert admin memberships"
on public.admin_users for insert to authenticated
with check (public.is_portfolio_admin());

drop policy if exists "Admins update admin memberships" on public.admin_users;
create policy "Admins update admin memberships"
on public.admin_users for update to authenticated
using (public.is_portfolio_admin())
with check (public.is_portfolio_admin());

drop policy if exists "Admins delete admin memberships" on public.admin_users;
create policy "Admins delete admin memberships"
on public.admin_users for delete to authenticated
using (public.is_portfolio_admin());

-- ============================================================================
-- Supabase Storage Buckets (portfolio-media + legacy project-images)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('portfolio-media', 'portfolio-media', true, 5242880, array['image/webp','image/png','image/jpeg','image/gif']),
  ('project-images', 'project-images', true, 5242880, array['image/webp','image/png','image/jpeg','image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Portfolio media is public to read" on storage.objects;
create policy "Portfolio media is public to read"
on storage.objects for select to anon, authenticated
using (bucket_id in ('portfolio-media', 'project-images'));

drop policy if exists "Admins upload portfolio media" on storage.objects;
create policy "Admins upload portfolio media"
on storage.objects for insert to authenticated
with check (bucket_id in ('portfolio-media', 'project-images') and public.is_portfolio_admin());

drop policy if exists "Admins update portfolio media" on storage.objects;
create policy "Admins update portfolio media"
on storage.objects for update to authenticated
using (bucket_id in ('portfolio-media', 'project-images') and public.is_portfolio_admin())
with check (bucket_id in ('portfolio-media', 'project-images') and public.is_portfolio_admin());

drop policy if exists "Admins delete portfolio media" on storage.objects;
create policy "Admins delete portfolio media"
on storage.objects for delete to authenticated
using (bucket_id in ('portfolio-media', 'project-images') and public.is_portfolio_admin());
