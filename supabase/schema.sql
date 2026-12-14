-- ============================================================================
-- CashFlow Cost Control Konstruksi — Multi-Tenant SaaS Schema (Phase 1 MVP)
-- Supports: Companies (30-day pilot / subscription), Custom Role Groups (RBAC),
-- Projects (SPK/RAB & 8-category RAP), Daily Expenses, Weekly Progress,
-- Cash Inflows (Klien/Investor), and Subcon Contracts/Payments.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. COMPANIES (Multi-tenant workspace + subscription/pilot control)
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  plan_status text not null default 'pilot' check (plan_status in ('pilot', 'active', 'expired')),
  trial_ends_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

-- 2. ROLE GROUPS (Default: Owner, Admin Proyek, Site Manager + User-created Custom Roles)
create table if not exists public.role_groups (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  is_system boolean not null default false,
  can_view_margin boolean not null default false,
  can_edit_spk_rap boolean not null default false,
  can_input_expense boolean not null default true,
  can_import_excel boolean not null default false,
  can_input_progress boolean not null default true,
  can_manage_cash_subcon boolean not null default false,
  can_manage_team boolean not null default false,
  created_at timestamptz not null default now(),
  unique (company_id, name)
);

-- 3. PROFILES (Linked to Supabase auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  role_group_id uuid not null references public.role_groups(id),
  full_name text not null,
  email text not null,
  is_super_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. PROJECTS (SPK/RAB, PPN/PPH, 8-category RAP, Alert Threshold)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  code text not null,
  name text not null,
  client text not null,
  location text not null default '',
  site_manager text not null default '',
  lt numeric not null default 0,
  lb numeric not null default 0,
  spk_value bigint not null default 0,
  ppn_rate numeric not null default 11,
  pph_rate numeric not null default 2,
  alert_threshold_pct numeric not null default 90,
  rap_by_category jsonb not null default '{
    "upah_borong_bangunan": 0,
    "upah_harian": 0,
    "upah_borong_item": 0,
    "supplier_terpasang": 0,
    "material_bangunan": 0,
    "penunjang_lain": 0,
    "overhead_lingkungan": 0,
    "overhead_lain": 0
  }'::jsonb,
  start_date date not null default current_date,
  target_end_date date not null default (current_date + interval '6 months')::date,
  status text not null default 'aktif' check (status in ('aktif', 'selesai')),
  created_at timestamptz not null default now()
);

-- 5. DAILY EXPENSES (8 Cost Categories)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  expense_date date not null default current_date,
  code text not null,
  description text not null,
  category text not null check (category in (
    'upah_borong_bangunan',
    'upah_harian',
    'upah_borong_item',
    'supplier_terpasang',
    'material_bangunan',
    'penunjang_lain',
    'overhead_lingkungan',
    'overhead_lain'
  )),
  amount bigint not null check (amount > 0),
  vendor text not null default 'Kas Lapangan',
  created_by text not null default '',
  created_at timestamptz not null default now()
);

-- 6. WEEKLY PROGRESS REPORTS (Site Manager)
create table if not exists public.progress_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  week_number int not null,
  report_date date not null default current_date,
  reported_by text not null,
  physical_pct numeric not null check (physical_pct >= 0 and physical_pct <= 100),
  notes text not null default '',
  photo_label text not null default '',
  created_at timestamptz not null default now()
);

-- 7. CASH INFLOWS (Klien & Investor)
create table if not exists public.cash_inflows (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  inflow_date date not null default current_date,
  source text not null check (source in ('klien', 'investor')),
  description text not null,
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now()
);

-- 8. SUBCON CONTRACTS (RINCIAN SUB / SISA)
create table if not exists public.subcon_contracts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  scope text not null,
  contract_value bigint not null check (contract_value > 0),
  paid_amount bigint not null default 0 check (paid_amount >= 0),
  last_payment_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- HELPER FUNCTION FOR MULTI-TENANT RLS
-- ============================================================================
create or replace function public.current_company_id()
returns uuid
language sql
stable
security definer
as $$
  select company_id from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.company_is_writable()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1
    from public.companies c
    join public.profiles p on p.company_id = c.id
    where p.id = auth.uid()
      and (
        c.plan_status = 'active'
        or (c.plan_status = 'pilot' and c.trial_ends_at > now())
      )
  );
$$;

-- ============================================================================
-- BOOTSTRAP RPC: Called right after user signup to create company + 3 default roles + profile
-- ============================================================================
create or replace function public.bootstrap_workspace(
  p_company_name text,
  p_full_name text
)
returns uuid
language plpgsql
security definer
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_company_id uuid;
  v_owner_role_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  -- If profile already exists, return its company_id
  select company_id into v_company_id from public.profiles where id = v_user_id;
  if v_company_id is not null then
    return v_company_id;
  end if;

  select email into v_email from auth.users where id = v_user_id;

  insert into public.companies (name, plan_status, trial_ends_at)
  values (coalesce(nullif(trim(p_company_name), ''), 'Perusahaan Kontraktor'), 'pilot', now() + interval '30 days')
  returning id into v_company_id;

  -- Default Role 1: Owner
  insert into public.role_groups (
    company_id, name, is_system,
    can_view_margin, can_edit_spk_rap, can_input_expense, can_import_excel,
    can_input_progress, can_manage_cash_subcon, can_manage_team
  ) values (
    v_company_id, 'Owner', true,
    true, true, true, true, true, true, true
  ) returning id into v_owner_role_id;

  -- Default Role 2: Admin Proyek
  insert into public.role_groups (
    company_id, name, is_system,
    can_view_margin, can_edit_spk_rap, can_input_expense, can_import_excel,
    can_input_progress, can_manage_cash_subcon, can_manage_team
  ) values (
    v_company_id, 'Admin Proyek', true,
    false, false, true, true, true, true, false
  );

  -- Default Role 3: Site Manager
  insert into public.role_groups (
    company_id, name, is_system,
    can_view_margin, can_edit_spk_rap, can_input_expense, can_import_excel,
    can_input_progress, can_manage_cash_subcon, can_manage_team
  ) values (
    v_company_id, 'Site Manager', true,
    false, false, true, false, true, false, false
  );

  insert into public.profiles (id, company_id, role_group_id, full_name, email)
  values (
    v_user_id,
    v_company_id,
    v_owner_role_id,
    coalesce(nullif(trim(p_full_name), ''), split_part(coalesce(v_email, 'Owner'), '@', 1)),
    coalesce(v_email, '')
  );

  return v_company_id;
end;
$$;

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY (Strict Tenant Isolation)
-- ============================================================================
alter table public.companies enable row level security;
alter table public.role_groups enable row level security;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.expenses enable row level security;
alter table public.progress_reports enable row level security;
alter table public.cash_inflows enable row level security;
alter table public.subcon_contracts enable row level security;

-- Companies
create policy "company_read_own" on public.companies
  for select using (id = public.current_company_id());

-- Role Groups
create policy "roles_read_own" on public.role_groups
  for select using (company_id = public.current_company_id());
create policy "roles_write_own" on public.role_groups
  for all using (company_id = public.current_company_id() and public.company_is_writable())
  with check (company_id = public.current_company_id() and public.company_is_writable());

-- Profiles
create policy "profiles_read_own_company" on public.profiles
  for select using (company_id = public.current_company_id());
create policy "profiles_update_own_company" on public.profiles
  for update using (company_id = public.current_company_id());

-- Projects
create policy "projects_read_own" on public.projects
  for select using (company_id = public.current_company_id());
create policy "projects_write_own" on public.projects
  for all using (company_id = public.current_company_id() and public.company_is_writable())
  with check (company_id = public.current_company_id() and public.company_is_writable());

-- Expenses
create policy "expenses_read_own" on public.expenses
  for select using (company_id = public.current_company_id());
create policy "expenses_write_own" on public.expenses
  for all using (company_id = public.current_company_id() and public.company_is_writable())
  with check (company_id = public.current_company_id() and public.company_is_writable());

-- Progress Reports
create policy "progress_read_own" on public.progress_reports
  for select using (company_id = public.current_company_id());
create policy "progress_write_own" on public.progress_reports
  for all using (company_id = public.current_company_id() and public.company_is_writable())
  with check (company_id = public.current_company_id() and public.company_is_writable());

-- Cash Inflows
create policy "inflows_read_own" on public.cash_inflows
  for select using (company_id = public.current_company_id());
create policy "inflows_write_own" on public.cash_inflows
  for all using (company_id = public.current_company_id() and public.company_is_writable())
  with check (company_id = public.current_company_id() and public.company_is_writable());

-- Subcon Contracts
create policy "subcons_read_own" on public.subcon_contracts
  for select using (company_id = public.current_company_id());
create policy "subcons_write_own" on public.subcon_contracts
  for all using (company_id = public.current_company_id() and public.company_is_writable())
  with check (company_id = public.current_company_id() and public.company_is_writable());
