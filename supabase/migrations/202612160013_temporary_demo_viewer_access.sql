begin;

set local lock_timeout = '5s';
set local statement_timeout = '60s';

alter table public.organization_members
  add column access_expires_at timestamptz;

alter table public.organization_members
  add constraint organization_members_temporary_access_valid
  check (access_expires_at is null or role = 'viewer');

create index organization_members_temporary_access_idx
  on public.organization_members (organization_id, access_expires_at, user_id)
  where access_expires_at is not null;

comment on column public.organization_members.access_expires_at is
  'Prazo opcional de acesso. NULL preserva memberships permanentes; vínculos temporários são exclusivos do papel viewer.';

create table private.demo_viewer_access_config (
  singleton boolean primary key default true,
  enabled boolean not null default false,
  emergency_disabled boolean not null default true,
  organization_id uuid references public.organizations(id) on delete restrict,
  operational_user_id uuid references auth.users(id) on delete restrict,
  membership_duration interval not null default interval '4 hours',
  cleanup_grace_period interval not null default interval '20 hours',
  updated_at timestamptz not null default now(),
  constraint demo_viewer_access_config_singleton check (singleton),
  constraint demo_viewer_access_config_identity_pair check (
    (organization_id is null) = (operational_user_id is null)
  ),
  constraint demo_viewer_access_config_enabled_complete check (
    not enabled or (organization_id is not null and operational_user_id is not null)
  ),
  constraint demo_viewer_access_config_duration_valid check (
    membership_duration between interval '15 minutes' and interval '24 hours'
  ),
  constraint demo_viewer_access_config_cleanup_valid check (
    cleanup_grace_period between interval '0 seconds' and interval '30 days'
  )
);

alter table private.demo_viewer_access_config enable row level security;
revoke all on table private.demo_viewer_access_config from public, anon, authenticated;

insert into private.demo_viewer_access_config (
  singleton, enabled, emergency_disabled
)
values (true, false, true);

comment on table private.demo_viewer_access_config is
  'Configuração singleton, privada e inativa por padrão para concessão de acesso viewer temporário à Demo.';
comment on column private.demo_viewer_access_config.emergency_disabled is
  'Kill switch: quando true, bloqueia novas concessões e invalida imediatamente leituras de memberships temporários.';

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
        and (
          membership.access_expires_at is null
          or (
            membership.access_expires_at > statement_timestamp()
            and exists (
              select 1
              from private.demo_viewer_access_config config
              where config.singleton
                and config.enabled
                and not config.emergency_disabled
                and config.organization_id = membership.organization_id
            )
            and exists (
              select 1
              from auth.users account
              where account.id = membership.user_id
                and account.is_anonymous is true
            )
          )
        )
    );
$$;

revoke all on function private.can_view_org(uuid) from public, anon, authenticated;
grant execute on function private.can_view_org(uuid) to authenticated;

comment on function private.can_view_org(uuid) is
  'Autoriza leitura organizacional; memberships temporários exigem prazo vigente, conta ainda anônima e configuração Demo ativa sem kill switch.';

create or replace function public.claim_demo_viewer_access()
returns table (
  granted_organization_id uuid,
  granted_role text,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  config private.demo_viewer_access_config%rowtype;
  membership public.organization_members%rowtype;
begin
  if current_user_id is null then
    raise exception using errcode = '42501', message = 'demo access unavailable';
  end if;

  select current_config.*
    into config
  from private.demo_viewer_access_config current_config
  where current_config.singleton;

  if not found
     or not config.enabled
     or config.emergency_disabled
     or config.organization_id is null
     or config.operational_user_id is null then
    raise exception using errcode = '42501', message = 'demo access unavailable';
  end if;

  if not exists (
    select 1
    from auth.users account
    where account.id = current_user_id
      and account.is_anonymous is true
  ) then
    raise exception using errcode = '42501', message = 'anonymous demo access required';
  end if;

  if not exists (
    select 1
    from auth.users operator_account
    join public.organization_members operator_membership
      on operator_membership.user_id = operator_account.id
     and operator_membership.organization_id = config.organization_id
    join public.organizations organization
      on organization.id = operator_membership.organization_id
    where operator_account.id = config.operational_user_id
      and operator_account.is_anonymous is not true
      and operator_membership.status = 'active'
      and operator_membership.role in ('owner', 'admin')
      and operator_membership.access_expires_at is null
      and organization.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'demo access configuration invalid';
  end if;

  insert into public.organization_members (
    organization_id,
    user_id,
    role,
    status,
    created_by,
    joined_at,
    access_expires_at
  )
  values (
    config.organization_id,
    current_user_id,
    'viewer',
    'active',
    config.operational_user_id,
    statement_timestamp(),
    statement_timestamp() + config.membership_duration
  )
  on conflict on constraint organization_members_org_user_unique do nothing;

  select current_membership.*
    into membership
  from public.organization_members current_membership
  where current_membership.organization_id = config.organization_id
    and current_membership.user_id = current_user_id;

  if not found
     or membership.role <> 'viewer'
     or membership.status <> 'active'
     or membership.access_expires_at is null then
    raise exception using errcode = '42501', message = 'demo membership conflict';
  end if;

  if membership.access_expires_at <= statement_timestamp() then
    raise exception using errcode = '42501', message = 'demo access expired';
  end if;

  return query
  select membership.organization_id, membership.role, membership.access_expires_at;
end;
$$;

revoke all on function public.claim_demo_viewer_access() from public, anon;
grant execute on function public.claim_demo_viewer_access() to authenticated;

comment on function public.claim_demo_viewer_access() is
  'Concede idempotentemente ao auth.uid() anônimo um único membership viewer temporário definido pela configuração privada.';

create or replace function private.cleanup_expired_demo_anonymous_users()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  configured_organization_id uuid;
  configured_cleanup_grace interval;
  deleted_users bigint := 0;
begin
  select config.organization_id, config.cleanup_grace_period
    into configured_organization_id, configured_cleanup_grace
  from private.demo_viewer_access_config config
  where config.singleton;

  if not found or configured_organization_id is null then
    return 0;
  end if;

  with candidates as (
    select distinct account.id
    from auth.users account
    join public.organization_members membership
      on membership.user_id = account.id
    where account.is_anonymous is true
      and membership.organization_id = configured_organization_id
      and membership.role = 'viewer'
      and membership.access_expires_at is not null
      and membership.access_expires_at + configured_cleanup_grace <= statement_timestamp()
      and not exists (
        select 1
        from public.organization_members other_membership
        where other_membership.user_id = account.id
          and other_membership.id <> membership.id
      )
  ), deleted as (
    delete from auth.users account
    using candidates
    where account.id = candidates.id
    returning account.id
  )
  select count(*) into deleted_users from deleted;

  return deleted_users;
end;
$$;

revoke all on function private.cleanup_expired_demo_anonymous_users() from public, anon, authenticated;

comment on function private.cleanup_expired_demo_anonymous_users() is
  'Remove somente contas ainda anônimas cujo único membership é o viewer temporário expirado da organização configurada. Não é agendada pela migration.';

commit;
