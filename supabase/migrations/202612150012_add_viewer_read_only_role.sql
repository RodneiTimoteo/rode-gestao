begin;

set local lock_timeout = '5s';
set local statement_timeout = '60s';

alter table public.organization_members
  drop constraint organization_members_role_valid;
alter table public.organization_members
  add constraint organization_members_role_valid
  check (role in ('owner', 'admin', 'member', 'viewer'));

create or replace function private.can_view_org(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.organization_members membership
      join public.organizations organization
        on organization.id = membership.organization_id
      where membership.organization_id = target_organization_id
        and membership.user_id = (select auth.uid())
        and membership.status = 'active'
        and organization.status = 'active'
    );
$$;

-- Este helper legado é usado por políticas e RPCs mutáveis. A partir desta
-- migration, "membro ativo" significa explicitamente um papel com escrita.
create or replace function private.is_active_org_member(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.organization_members membership
      join public.organizations organization
        on organization.id = membership.organization_id
      where membership.organization_id = target_organization_id
        and membership.user_id = (select auth.uid())
        and membership.status = 'active'
        and membership.role in ('owner', 'admin', 'member')
        and organization.status = 'active'
    );
$$;

create or replace function private.can_mutate_profile()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and (
      exists (
        select 1
        from public.organization_members membership
        join public.organizations organization
          on organization.id = membership.organization_id
        where membership.user_id = (select auth.uid())
          and membership.status = 'active'
          and membership.role in ('owner', 'admin', 'member')
          and organization.status = 'active'
      )
      or not exists (
        select 1
        from public.organization_members membership
        join public.organizations organization
          on organization.id = membership.organization_id
        where membership.user_id = (select auth.uid())
          and membership.status = 'active'
          and membership.role = 'viewer'
          and organization.status = 'active'
      )
    );
$$;

revoke all on function private.can_view_org(uuid) from public, anon, authenticated;
revoke all on function private.can_mutate_profile() from public, anon, authenticated;
grant execute on function private.can_view_org(uuid) to authenticated;
grant execute on function private.can_mutate_profile() to authenticated;

alter policy organizations_select_active_members
  on public.organizations using (private.can_view_org(id));
alter policy organization_members_select_active_members
  on public.organization_members using (private.can_view_org(organization_id));
alter policy clients_select_active_members
  on public.clients using (private.can_view_org(organization_id));
alter policy pipeline_stages_select_active_members
  on public.pipeline_stages using (private.can_view_org(organization_id));
alter policy opportunities_select_active_members
  on public.opportunities using (private.can_view_org(organization_id));
alter policy client_activities_select_active_members
  on public.client_activities using (private.can_view_org(organization_id));
alter policy services_select_active_members
  on public.services using (private.can_view_org(organization_id));
alter policy proposals_select_active_members
  on public.proposals using (private.can_view_org(organization_id));
alter policy proposal_items_select_active_members
  on public.proposal_items using (private.can_view_org(organization_id));
alter policy proposal_attachments_select_active_members
  on public.proposal_attachments using (private.can_view_org(organization_id));
alter policy proposal_events_select_active_members
  on public.proposal_events using (private.can_view_org(organization_id));
alter policy proposal_options_select_active_members
  on public.proposal_options using (private.can_view_org(organization_id));
alter policy project_templates_select_active_members
  on public.project_templates using (private.can_view_org(organization_id));
alter policy project_template_stages_select_active_members
  on public.project_template_stages using (private.can_view_org(organization_id));
alter policy project_template_tasks_select_active_members
  on public.project_template_tasks using (private.can_view_org(organization_id));
alter policy projects_select_active_members
  on public.projects using (private.can_view_org(organization_id));
alter policy project_stages_select_active_members
  on public.project_stages using (private.can_view_org(organization_id));
alter policy project_tasks_select_active_members
  on public.project_tasks using (private.can_view_org(organization_id));
alter policy project_events_select_active_members
  on public.project_events using (private.can_view_org(organization_id));
alter policy project_task_checklist_items_select_active_members
  on public.project_task_checklist_items using (private.can_view_org(organization_id));

alter policy proposal_documents_select_active_members
  on storage.objects using (
    bucket_id = 'proposal-documents'
    and exists (
      select 1
      from public.proposal_attachments attachment
      where attachment.storage_bucket = storage.objects.bucket_id
        and attachment.storage_object_path = storage.objects.name
        and attachment.storage_deleted_at is null
        and private.can_view_org(attachment.organization_id)
    )
  );

alter policy profiles_insert_self
  on public.profiles with check (
    (select auth.uid()) is not null
    and id = (select auth.uid())
    and private.can_mutate_profile()
  );
alter policy profiles_update_self
  on public.profiles
  using (
    (select auth.uid()) is not null
    and id = (select auth.uid())
    and private.can_mutate_profile()
  )
  with check (
    (select auth.uid()) is not null
    and id = (select auth.uid())
    and private.can_mutate_profile()
  );

drop policy organization_members_insert_admins on public.organization_members;
create policy organization_members_insert_admins
  on public.organization_members for insert to authenticated
  with check (
    private.has_org_role(organization_id, array['owner', 'admin'])
    and (
      role in ('admin', 'member', 'viewer')
      or (
        role = 'owner'
        and private.has_org_role(organization_id, array['owner'])
      )
    )
    and created_by = (select auth.uid())
  );

comment on function private.can_view_org(uuid) is
  'Autoriza leitura isolada por organização para owner, admin, member e viewer ativos.';
comment on function private.is_active_org_member(uuid) is
  'Autoriza mutações para owner, admin e member ativos; viewer é sempre somente leitura.';
comment on function private.can_mutate_profile() is
  'Impede que contas exclusivamente viewer alterem o próprio perfil pela Data API.';

commit;
