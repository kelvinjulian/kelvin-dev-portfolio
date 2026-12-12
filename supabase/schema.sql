-- Run this whole file in the Supabase SQL Editor. Safe to run again.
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
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  available_for_projects boolean not null default false,
  availability_text text not null default 'Not available for projects',
  email text not null default '',
  location text not null default '',
  github_url text not null default '',
  linkedin_url text not null default '',
  instagram_url text not null default '',
  resume_url text not null default ''
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

insert into public.settings (
  id, available_for_projects, availability_text, email, location,
  github_url, linkedin_url, instagram_url, resume_url
)
values (
  1, true, 'Available for projects', 'hello@kelvinjulian.dev', 'Bandung, Indonesia',
  'https://github.com/kelvinjulian', 'https://www.linkedin.com/', '', ''
)
on conflict (id) do nothing;

insert into public.projects (slug, title, summary, description, category, year, role, tags, is_published, sort_order)
values
  ('arga-tani-mandiri', 'Arga Tani Mandiri', 'A digital home for an agricultural brand — connecting company identity, educational content, and product discovery in one clear experience.', 'A digital home for an agricultural brand — connecting company identity, educational content, and product discovery in one clear experience.', 'Company profile', 2026, '', array['Next.js','TypeScript','Tailwind CSS','SEO'], true, 0),
  ('aquatic-meet', 'Aquatic Meet', 'A competition management experience for swimming events — bringing schedules, participants, live races, and results into one place.', 'A competition management experience for swimming events — bringing schedules, participants, live races, and results into one place.', 'Event platform', 2026, '', array['Next.js','PostgreSQL','Prisma','Tailwind CSS'], true, 1),
  ('luarsekolah-lms', 'Luarsekolah LMS', 'A learning management platform designed to make course delivery, assignments, and student progress easier to manage.', 'A learning management platform designed to make course delivery, assignments, and student progress easier to manage.', 'Learning platform', 2025, '', array['Flutter','Firebase','GetX','REST API'], true, 2),
  ('myfinance', 'MyFinance', 'A mobile-first personal finance tool focused on local-first data, simple tracking, and a calm everyday workflow.', 'A mobile-first personal finance tool focused on local-first data, simple tracking, and a calm everyday workflow.', 'Finance PWA', 2025, '', array['PWA','IndexedDB','Google OAuth','Next.js'], true, 3)
on conflict (slug) do nothing;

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

-- SECURITY DEFINER avoids recursive reads of the protected admin_users table.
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

alter table public.projects enable row level security;
alter table public.settings enable row level security;
alter table public.admin_users enable row level security;

grant select on public.projects, public.settings to anon, authenticated;
grant insert, update, delete on public.projects, public.settings to authenticated;
grant select, insert, update, delete on public.admin_users to authenticated;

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

-- Public image delivery with an upload cap and image MIME allowlist.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-images', 'project-images', true, 5242880, array['image/webp','image/png','image/jpeg','image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Project images are public to read" on storage.objects;
create policy "Project images are public to read"
on storage.objects for select to anon, authenticated
using (bucket_id = 'project-images');

drop policy if exists "Admins upload project images" on storage.objects;
create policy "Admins upload project images"
on storage.objects for insert to authenticated
with check (bucket_id = 'project-images' and public.is_portfolio_admin());

drop policy if exists "Admins update project images" on storage.objects;
create policy "Admins update project images"
on storage.objects for update to authenticated
using (bucket_id = 'project-images' and public.is_portfolio_admin())
with check (bucket_id = 'project-images' and public.is_portfolio_admin());

drop policy if exists "Admins delete project images" on storage.objects;
create policy "Admins delete project images"
on storage.objects for delete to authenticated
using (bucket_id = 'project-images' and public.is_portfolio_admin());
