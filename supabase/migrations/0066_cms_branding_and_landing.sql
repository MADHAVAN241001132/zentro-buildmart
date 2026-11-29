-- 0066_cms_branding_and_landing.sql
-- Additive migration for:
--  1. Platform CMS version history (draft, published, archived) for branding & landing page
--  2. Dedicated platform-assets storage bucket (separate from store-owned assets)

create table if not exists public.platform_cms_versions (
  id uuid primary key default gen_random_uuid(),
  section_scope text not null check (section_scope in ('branding', 'landing_page')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  version_number integer not null default 1,
  content jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  published_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists platform_cms_versions_scope_idx
  on public.platform_cms_versions(section_scope, status, version_number desc);

alter table public.platform_cms_versions enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'platform_cms_versions' and policyname = 'platform_cms_public_read_published'
  ) then
    create policy platform_cms_public_read_published on public.platform_cms_versions
      for select using (status = 'published' or app.is_platform_admin());
  end if;
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'platform_cms_versions' and policyname = 'platform_cms_admin_write'
  ) then
    create policy platform_cms_admin_write on public.platform_cms_versions
      for all using (app.is_platform_admin()) with check (app.is_platform_admin());
  end if;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'platform-assets',
  'platform-assets',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/x-icon']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'platform_assets_public_read'
  ) then
    create policy platform_assets_public_read on storage.objects
      for select using (bucket_id = 'platform-assets');
  end if;
  if not exists (
    select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'platform_assets_admin_write'
  ) then
    create policy platform_assets_admin_write on storage.objects
      for all to authenticated
      using (bucket_id = 'platform-assets' and app.is_platform_admin())
      with check (bucket_id = 'platform-assets' and app.is_platform_admin());
  end if;
end $$;
