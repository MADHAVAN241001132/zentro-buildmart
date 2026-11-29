-- ZENTRO Storefront Studio: Global template library, per-store appearance config, and version history.
-- Safe, additive, non-destructive migration. Existing stores default to Royal Heritage (Burgundy).

create table if not exists public.storefront_templates (
  id text primary key,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  preview_image text not null default '',
  is_default boolean not null default false,
  is_active boolean not null default true,
  display_order integer not null default 0,
  heading_font text not null default 'Playfair Display',
  body_font text not null default 'Inter',
  default_palette jsonb not null default '{}'::jsonb,
  supported_palette_ids jsonb not null default '[]'::jsonb,
  allow_custom_colors boolean not null default true,
  eligible_plans jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid null
);

alter table public.storefront_templates enable row level security;

drop policy if exists "Public can read active storefront templates" on public.storefront_templates;
create policy "Public can read active storefront templates"
  on public.storefront_templates
  for select
  using (is_active = true);

drop policy if exists "Platform admins manage storefront templates" on public.storefront_templates;
create policy "Platform admins manage storefront templates"
  on public.storefront_templates
  for all
  using (exists (select 1 from public.platform_admins pa where pa.profile_id = auth.uid()))
  with check (exists (select 1 from public.platform_admins pa where pa.profile_id = auth.uid()));

create table if not exists public.store_appearance_configs (
  store_id uuid primary key references public.stores(id) on delete cascade,
  template_id text not null default 'royal_heritage',
  palette_id text not null default 'royal_heritage',
  custom_colors jsonb null,
  heading_font_key text null,
  body_font_key text null,
  scope text not null default 'guest_only' check (scope in ('guest_only', 'guest_and_dashboards')),
  owner_customization_allowed boolean not null default true,
  status text not null default 'default' check (status in ('default', 'draft', 'published')),
  draft jsonb null,
  published_at timestamptz null,
  updated_at timestamptz not null default now(),
  updated_by uuid null,
  version integer not null default 1
);

alter table public.store_appearance_configs enable row level security;

drop policy if exists "Public can read published store appearance for active stores" on public.store_appearance_configs;
create policy "Public can read published store appearance for active stores"
  on public.store_appearance_configs
  for select
  using (
    exists (
      select 1 from public.stores s
      where s.id = store_appearance_configs.store_id
        and s.status = 'active'
    )
  );

drop policy if exists "Store owners and staff read own store appearance" on public.store_appearance_configs;
create policy "Store owners and staff read own store appearance"
  on public.store_appearance_configs
  for select
  using (
    exists (
      select 1 from public.store_owners so
      where so.store_id = store_appearance_configs.store_id
        and so.profile_id = auth.uid()
        and so.is_active = true
    )
  );

drop policy if exists "Platform admins manage all store appearance configs" on public.store_appearance_configs;
create policy "Platform admins manage all store appearance configs"
  on public.store_appearance_configs
  for all
  using (exists (select 1 from public.platform_admins pa where pa.profile_id = auth.uid()))
  with check (exists (select 1 from public.platform_admins pa where pa.profile_id = auth.uid()));

create table if not exists public.store_appearance_history (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  previous_template_id text not null,
  new_template_id text not null,
  previous_palette_id text not null,
  new_palette_id text not null,
  previous_scope text not null,
  new_scope text not null,
  changed_by uuid null,
  changed_by_email text null,
  changed_at timestamptz not null default now(),
  snapshot jsonb not null default '{}'::jsonb
);

create index if not exists idx_store_appearance_history_store_id
  on public.store_appearance_history(store_id, changed_at desc);

alter table public.store_appearance_history enable row level security;

drop policy if exists "Store owners read own appearance history" on public.store_appearance_history;
create policy "Store owners read own appearance history"
  on public.store_appearance_history
  for select
  using (
    exists (
      select 1 from public.store_owners so
      where so.store_id = store_appearance_history.store_id
        and so.profile_id = auth.uid()
        and so.is_active = true
    )
  );

drop policy if exists "Platform admins manage appearance history" on public.store_appearance_history;
create policy "Platform admins manage appearance history"
  on public.store_appearance_history
  for all
  using (exists (select 1 from public.platform_admins pa where pa.profile_id = auth.uid()))
  with check (exists (select 1 from public.platform_admins pa where pa.profile_id = auth.uid()));

-- Seed the eight approved templates safely (idempotent)
insert into public.storefront_templates (id, name, tagline, description, preview_image, is_default, is_active, display_order, heading_font, body_font)
values
  ('royal_heritage', 'Royal Heritage', 'Burgundy, Cream & Champagne Gold', 'Premium traditional showroom with refined gold borders, serif headings, and classic luxury composition.', '/templates/01_Royal_Heritage.png', true, true, 1, 'Playfair Display', 'Inter'),
  ('arctic_luxe', 'Arctic Luxe', 'Navy Blue, Ice Blue & Steel', 'Clean, modern architectural storefront with prominent search bar, crisp white cards, and cool-toned geometry.', '/templates/02_Arctic_Luxe.png', false, true, 2, 'Manrope', 'Inter'),
  ('amethyst_royale', 'Amethyst Royale', 'Royal Purple, Lavender & Gold', 'Boutique showroom with soft lilac surfaces, editorial collections, rounded cards, and subtle gold accents.', '/templates/03_Amethyst_Royale.png', false, true, 3, 'Cormorant Garamond', 'Manrope'),
  ('coastal_atelier', 'Coastal Atelier', 'Teal Blue, Peach Beige & Copper', 'Contemporary interior-design showroom with asymmetric hero, peach-beige highlights, and warm copper accents.', '/templates/04_Coastal_Atelier.png', false, true, 4, 'DM Serif Display', 'DM Sans'),
  ('urban_edge', 'Urban Edge', 'Navy Blue, Mustard Yellow & Slate', 'High-efficiency commercial marketplace with sidebar category rail, mustard CTAs, and spec-focused product cards.', '/templates/05_Urban_Edge.png', false, true, 5, 'Space Grotesk', 'Inter'),
  ('forest_signature', 'Forest Signature', 'Forest Green, Cream Beige & Bronze', 'Natural luxury showroom with deep forest-green navigation, warm cream surfaces, and refined bronze highlights.', '/templates/06_Forest_Signature.png', false, true, 6, 'Lora', 'Manrope'),
  ('obsidian_prestige', 'Obsidian Prestige', 'Obsidian Black, Charcoal & Metallic Gold', 'High-contrast dark luxury showroom with charcoal product cards, metallic gold borders, and dramatic presentation.', '/templates/07_Obsidian_Prestige.png', false, true, 7, 'Cinzel', 'Inter'),
  ('terracotta_studio', 'Terracotta Studio', 'Terracotta, Sand Beige & Espresso', 'Contemporary minimalist showroom with earthy terracotta accents, warm sand surfaces, and editorial spacing.', '/templates/08_Terracotta_Studio.png', false, true, 8, 'DM Serif Display', 'Jost')
on conflict (id) do nothing;

-- Non-destructive backfill for all existing stores without an appearance configuration
insert into public.store_appearance_configs (store_id, template_id, palette_id, scope, owner_customization_allowed, status)
select s.id, 'royal_heritage', 'royal_heritage', 'guest_only', true, 'default'
from public.stores s
where not exists (
  select 1 from public.store_appearance_configs c where c.store_id = s.id
);
