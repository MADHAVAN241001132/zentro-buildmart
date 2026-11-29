-- 0065_plans_addons_entitlements.sql
-- Additive migration for:
--  1. Monthly & yearly pricing + commercial fees + resource/service limits on subscription_plans
--  2. Billing cycle, agreed price & renewal tracking on subscriptions
--  3. Subscription change history (subscription_history)
--  4. Store-specific capacity & feature add-ons (store_addons)
--  5. Resource & third-party usage counters (store_usage_counters)
--  6. Owner capacity/feature requests (capacity_requests)
--  7. Updated entitlement & quota helpers respecting add-ons and essential core features

-- ---------------------------------------------------------------------------
-- 1. Extend subscription_plans (safe, non-destructive)
-- ---------------------------------------------------------------------------
alter table public.subscription_plans
  add column if not exists monthly_price_paise integer check (monthly_price_paise is null or monthly_price_paise >= 0),
  add column if not exists yearly_price_paise integer check (yearly_price_paise is null or yearly_price_paise >= 0),
  add column if not exists onboarding_fee_paise integer check (onboarding_fee_paise is null or onboarding_fee_paise >= 0),
  add column if not exists amc_paise integer check (amc_paise is null or amc_paise >= 0),
  add column if not exists full_purchase_paise integer check (full_purchase_paise is null or full_purchase_paise >= 0),
  add column if not exists resource_limits jsonb not null default '{}'::jsonb,
  add column if not exists service_limits jsonb not null default '{}'::jsonb,
  add column if not exists addon_config jsonb not null default '{}'::jsonb;

-- Backfill monthly/yearly prices from existing price_paise without overwriting any explicitly set values
update public.subscription_plans
set monthly_price_paise = price_paise
where monthly_price_paise is null and billing_interval = 'monthly';

update public.subscription_plans
set yearly_price_paise = price_paise
where yearly_price_paise is null and billing_interval = 'annual';

-- ---------------------------------------------------------------------------
-- 2. Extend subscriptions with billing_cycle & agreed_price_paise
-- ---------------------------------------------------------------------------
alter table public.subscriptions
  add column if not exists billing_cycle text not null default 'monthly'
    check (billing_cycle in ('monthly', 'annual')),
  add column if not exists agreed_price_paise integer check (agreed_price_paise is null or agreed_price_paise >= 0),
  add column if not exists renewal_date date,
  add column if not exists notes text;

-- ---------------------------------------------------------------------------
-- 3. Subscription change history
-- ---------------------------------------------------------------------------
create table if not exists public.subscription_history (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  action text not null check (action in ('assigned', 'upgraded', 'downgraded', 'cycle_changed', 'renewed', 'status_changed')),
  previous_plan_id uuid references public.subscription_plans(id) on delete set null,
  new_plan_id uuid references public.subscription_plans(id) on delete set null,
  previous_billing_cycle text,
  new_billing_cycle text,
  previous_price_paise integer,
  new_price_paise integer,
  effective_date date not null default app.ist_today(),
  actor_id uuid references public.profiles(id) on delete set null,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists subscription_history_store_idx
  on public.subscription_history(store_id, created_at desc);

alter table public.subscription_history enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'subscription_history' and policyname = 'subscription_history_admin_all'
  ) then
    create policy subscription_history_admin_all on public.subscription_history
      for all using (app.is_platform_admin()) with check (app.is_platform_admin());
  end if;
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'subscription_history' and policyname = 'subscription_history_owner_read'
  ) then
    create policy subscription_history_owner_read on public.subscription_history
      for select using (
        exists (
          select 1 from public.store_owners so
          where so.store_id = subscription_history.store_id
            and so.profile_id = auth.uid()
            and so.is_active = true
        )
      );
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Store-specific add-ons (capacity & feature)
-- ---------------------------------------------------------------------------
create table if not exists public.store_addons (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  addon_name text not null,
  addon_type text not null check (addon_type in ('capacity', 'feature')),
  target_key text not null,
  quantity integer check (quantity is null or quantity > 0),
  price_paise integer not null default 0 check (price_paise >= 0),
  payment_type text not null default 'one_time' check (payment_type in ('complimentary', 'one_time', 'monthly', 'annual')),
  activation_date date not null default app.ist_today(),
  expiry_date date,
  auto_renew boolean not null default false,
  is_active boolean not null default true,
  remarks text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists store_addons_store_active_idx
  on public.store_addons(store_id, is_active, addon_type, target_key);

alter table public.store_addons enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'store_addons' and policyname = 'store_addons_admin_all'
  ) then
    create policy store_addons_admin_all on public.store_addons
      for all using (app.is_platform_admin()) with check (app.is_platform_admin());
  end if;
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'store_addons' and policyname = 'store_addons_owner_read'
  ) then
    create policy store_addons_owner_read on public.store_addons
      for select using (
        exists (
          select 1 from public.store_owners so
          where so.store_id = store_addons.store_id
            and so.profile_id = auth.uid()
            and so.is_active = true
        )
      );
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Store usage counters (monthly recurring & third-party service tracking)
-- ---------------------------------------------------------------------------
create table if not exists public.store_usage_counters (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  resource_key text not null,
  period_key text not null, -- 'YYYY-MM' for monthly allowances, 'permanent' otherwise
  used_count bigint not null default 0 check (used_count >= 0),
  updated_at timestamptz not null default now(),
  unique (store_id, resource_key, period_key)
);

create table if not exists public.store_usage_events (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  resource_key text not null,
  period_key text not null,
  delta bigint not null default 1,
  idempotency_key text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (store_id, resource_key, idempotency_key)
);

alter table public.store_usage_counters enable row level security;
alter table public.store_usage_events enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'store_usage_counters' and policyname = 'usage_counters_admin_all'
  ) then
    create policy usage_counters_admin_all on public.store_usage_counters
      for all using (app.is_platform_admin()) with check (app.is_platform_admin());
  end if;
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'store_usage_counters' and policyname = 'usage_counters_owner_read'
  ) then
    create policy usage_counters_owner_read on public.store_usage_counters
      for select using (
        exists (
          select 1 from public.store_owners so
          where so.store_id = store_usage_counters.store_id
            and so.profile_id = auth.uid()
            and so.is_active = true
        )
      );
  end if;
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'store_usage_events' and policyname = 'usage_events_admin_all'
  ) then
    create policy usage_events_admin_all on public.store_usage_events
      for all using (app.is_platform_admin()) with check (app.is_platform_admin());
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Owner capacity & feature requests
-- ---------------------------------------------------------------------------
create table if not exists public.capacity_requests (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  requested_by uuid references public.profiles(id) on delete set null,
  request_type text not null default 'capacity' check (request_type in ('capacity', 'feature')),
  target_key text not null,
  requested_quantity integer check (requested_quantity is null or requested_quantity > 0),
  reason text not null,
  remarks text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_remarks text,
  approved_price_paise integer check (approved_price_paise is null or approved_price_paise >= 0),
  assigned_addon_id uuid references public.store_addons(id) on delete set null,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists capacity_requests_store_idx
  on public.capacity_requests(store_id, status, created_at desc);

alter table public.capacity_requests enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'capacity_requests' and policyname = 'capacity_requests_admin_all'
  ) then
    create policy capacity_requests_admin_all on public.capacity_requests
      for all using (app.is_platform_admin()) with check (app.is_platform_admin());
  end if;
  if not exists (
    select 1 from pg_policies where schemaname = 'public' and tablename = 'capacity_requests' and policyname = 'capacity_requests_owner_rw'
  ) then
    create policy capacity_requests_owner_rw on public.capacity_requests
      for all using (
        exists (
          select 1 from public.store_owners so
          where so.store_id = capacity_requests.store_id
            and so.profile_id = auth.uid()
            and so.is_active = true
        )
      ) with check (
        exists (
          select 1 from public.store_owners so
          where so.store_id = capacity_requests.store_id
            and so.profile_id = auth.uid()
            and so.is_active = true
        )
      );
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 7. Update app.store_feature_allowed to honour active feature add-ons
--    while keeping global/store explicit disablement authoritative.
-- ---------------------------------------------------------------------------
create or replace function app.store_feature_allowed(p_store uuid, p_key text, p_on date default app.ist_today())
returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  st text;
  flag_enabled boolean;
  plan_features jsonb;
  has_addon boolean;
begin
  st := app.store_subscription_state(p_store, p_on);
  select f.enabled into flag_enabled from feature_flags f where f.store_id = p_store and f.feature_key = p_key;

  -- Explicit global/store disablement always blocks optional features
  if flag_enabled = false then
    return false;
  end if;

  if st in ('setup', 'allowance') then
    return flag_enabled = true;
  end if;

  if st <> 'active' then
    return false;
  end if;

  -- Check if an active store-specific feature add-on grants this feature
  select exists (
    select 1 from public.store_addons a
    where a.store_id = p_store
      and a.addon_type = 'feature'
      and a.target_key = p_key
      and a.is_active = true
      and a.activation_date <= p_on
      and (a.expiry_date is null or a.expiry_date >= p_on)
  ) into has_addon;

  if has_addon then
    return true;
  end if;

  if flag_enabled is null or flag_enabled = false then
    return false;
  end if;

  select cp.features into plan_features from app.store_current_plan(p_store, p_on) cp;
  if plan_features ? p_key and jsonb_typeof(plan_features -> p_key) = 'boolean' and (plan_features ->> p_key)::boolean = false then
    return false;
  end if;
  return true;
end $$;
