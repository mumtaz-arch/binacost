-- ============================================================================
-- Migration v2: Granular Role-Based RLS Enforcement + Private Progress Photos Bucket
-- ============================================================================

-- 1. Add photo_path to progress_reports for private Supabase Storage references
alter table public.progress_reports
  add column if not exists photo_path text not null default '';

-- 2. Helper function to check a specific permission flag on the caller's role_group
create or replace function public.has_permission(p_perm text)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1
    from public.profiles pr
    join public.role_groups rg on rg.id = pr.role_group_id
    where pr.id = auth.uid()
      and (
        (p_perm = 'can_view_margin' and rg.can_view_margin) or
        (p_perm = 'can_edit_spk_rap' and rg.can_edit_spk_rap) or
        (p_perm = 'can_input_expense' and rg.can_input_expense) or
        (p_perm = 'can_import_excel' and rg.can_import_excel) or
        (p_perm = 'can_input_progress' and rg.can_input_progress) or
        (p_perm = 'can_manage_cash_subcon' and rg.can_manage_cash_subcon) or
        (p_perm = 'can_manage_team' and rg.can_manage_team)
      )
  );
$$;

-- 3. Upgrade write RLS policies to enforce role permissions at database level
drop policy if exists "roles_write_own" on public.role_groups;
create policy "roles_write_own" on public.role_groups
  for all using (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_manage_team')
  )
  with check (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_manage_team')
  );

drop policy if exists "profiles_update_own_company" on public.profiles;
create policy "profiles_update_own_company" on public.profiles
  for update using (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_manage_team')
  );

drop policy if exists "projects_write_own" on public.projects;
create policy "projects_write_own" on public.projects
  for all using (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_edit_spk_rap')
  )
  with check (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_edit_spk_rap')
  );

drop policy if exists "expenses_write_own" on public.expenses;
create policy "expenses_write_own" on public.expenses
  for all using (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_input_expense')
  )
  with check (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_input_expense')
  );

drop policy if exists "progress_write_own" on public.progress_reports;
create policy "progress_write_own" on public.progress_reports
  for all using (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_input_progress')
  )
  with check (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_input_progress')
  );

drop policy if exists "inflows_write_own" on public.cash_inflows;
create policy "inflows_write_own" on public.cash_inflows
  for all using (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_manage_cash_subcon')
  )
  with check (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_manage_cash_subcon')
  );

drop policy if exists "subcons_write_own" on public.subcon_contracts;
create policy "subcons_write_own" on public.subcon_contracts
  for all using (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_manage_cash_subcon')
  )
  with check (
    company_id = public.current_company_id()
    and public.company_is_writable()
    and public.has_permission('can_manage_cash_subcon')
  );

-- 4. Create PRIVATE Supabase Storage bucket for field progress photos (max 3 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'progress-photos',
  'progress-photos',
  false,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 3145728,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS: Folder prefix is <company_id>/<project_id>/<filename>
drop policy if exists "progress_photos_select_company" on storage.objects;
create policy "progress_photos_select_company" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = public.current_company_id()::text
  );

drop policy if exists "progress_photos_insert_company" on storage.objects;
create policy "progress_photos_insert_company" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = public.current_company_id()::text
    and public.company_is_writable()
    and public.has_permission('can_input_progress')
  );

drop policy if exists "progress_photos_delete_company" on storage.objects;
create policy "progress_photos_delete_company" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = public.current_company_id()::text
    and public.company_is_writable()
    and public.has_permission('can_input_progress')
  );
