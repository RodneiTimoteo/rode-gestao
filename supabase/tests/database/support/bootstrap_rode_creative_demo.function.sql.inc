-- Implementação compartilhada pelo runner operacional e pelos testes pgTAP.
-- A função vive somente em pg_temp e não deixa RPC administrativa instalada.

create temporary table if not exists bootstrap_rode_creative_demo_session (
  singleton boolean primary key default true check (singleton)
) on commit drop;

create or replace function pg_temp.bootstrap_rode_creative_demo(
  target_owner_user_id uuid,
  target_viewer_user_id uuid
)
returns uuid
language plpgsql
set search_path = ''
as $bootstrap$
declare
  canonical_name constant text := 'RODE Creative Studio';
  canonical_legal_name constant text := 'RODE Creative Studio';
  canonical_slug constant text := 'rode-creative-demo';
  target_organization_id uuid;
  existing_name text;
  existing_legal_name text;
  existing_status text;
begin
  if target_owner_user_id is null or target_viewer_user_id is null then
    raise exception using
      errcode = '22023',
      message = 'owner and viewer UUIDs are required';
  end if;

  if target_owner_user_id = target_viewer_user_id then
    raise exception using
      errcode = '22023',
      message = 'owner and viewer must be different auth users';
  end if;

  if not exists (select 1 from auth.users where id = target_owner_user_id) then
    raise exception using
      errcode = '22023',
      message = 'bootstrap owner user does not exist in auth.users';
  end if;

  if not exists (select 1 from auth.users where id = target_viewer_user_id) then
    raise exception using
      errcode = '22023',
      message = 'bootstrap viewer user does not exist in auth.users';
  end if;

  select organization.id, organization.name, organization.legal_name, organization.status
    into target_organization_id, existing_name, existing_legal_name, existing_status
  from public.organizations organization
  where lower(organization.slug) = canonical_slug
  for update;

  if target_organization_id is not null then
    if existing_name is distinct from canonical_name
      or existing_legal_name is distinct from canonical_legal_name
      or existing_status is distinct from 'active'
      or not exists (
        select 1
        from public.organization_members membership
        where membership.organization_id = target_organization_id
          and membership.user_id = target_owner_user_id
          and membership.role = 'owner'
          and membership.status = 'active'
      ) then
      raise exception using
        errcode = 'P0001',
        message = 'slug rode-creative-demo belongs to an organization whose identity was not validated';
    end if;
  else
    insert into public.organizations (name, legal_name, slug, status)
    values (canonical_name, canonical_legal_name, canonical_slug, 'active')
    returning id into target_organization_id;
  end if;

  insert into public.profiles (id)
  values (target_owner_user_id), (target_viewer_user_id)
  on conflict (id) do nothing;

  insert into public.organization_members (
    organization_id, user_id, role, status, created_by, joined_at
  )
  values (
    target_organization_id, target_owner_user_id, 'owner', 'active',
    target_owner_user_id, now()
  )
  on conflict (organization_id, user_id) do nothing;

  if not exists (
    select 1
    from public.organization_members membership
    where membership.organization_id = target_organization_id
      and membership.user_id = target_owner_user_id
      and membership.role = 'owner'
      and membership.status = 'active'
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'existing owner membership conflicts with the demo bootstrap';
  end if;

  insert into public.organization_members (
    organization_id, user_id, role, status, created_by, joined_at
  )
  values (
    target_organization_id, target_viewer_user_id, 'viewer', 'active',
    target_owner_user_id, now()
  )
  on conflict (organization_id, user_id) do nothing;

  if not exists (
    select 1
    from public.organization_members membership
    where membership.organization_id = target_organization_id
      and membership.user_id = target_viewer_user_id
      and membership.role = 'viewer'
      and membership.status = 'active'
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'existing viewer membership conflicts with the demo bootstrap';
  end if;

  if exists (
    with expected(key, name, position, outcome) as (
      values
        ('new_lead', 'Novo lead', 10, 'open'),
        ('qualification', 'Qualificação', 20, 'open'),
        ('proposal', 'Proposta enviada', 30, 'open'),
        ('negotiation', 'Negociação', 40, 'open'),
        ('won', 'Ganho', 50, 'won'),
        ('lost', 'Perdido', 60, 'lost')
    )
    select 1
    from public.pipeline_stages stage
    join expected
      on expected.key = stage.key or expected.position = stage.position
    where stage.organization_id = target_organization_id
      and (
        stage.key is distinct from expected.key
        or stage.name is distinct from expected.name
        or stage.position is distinct from expected.position
        or stage.outcome is distinct from expected.outcome
        or stage.is_active is distinct from true
      )
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'existing pipeline stage conflicts with the demo bootstrap';
  end if;

  insert into public.pipeline_stages (
    organization_id, key, name, position, outcome, is_active
  )
  values
    (target_organization_id, 'new_lead', 'Novo lead', 10, 'open', true),
    (target_organization_id, 'qualification', 'Qualificação', 20, 'open', true),
    (target_organization_id, 'proposal', 'Proposta enviada', 30, 'open', true),
    (target_organization_id, 'negotiation', 'Negociação', 40, 'open', true),
    (target_organization_id, 'won', 'Ganho', 50, 'won', true),
    (target_organization_id, 'lost', 'Perdido', 60, 'lost', true)
  on conflict (organization_id, key) do nothing;

  if exists (
    with expected(key, name, position, outcome) as (
      values
        ('new_lead', 'Novo lead', 10, 'open'),
        ('qualification', 'Qualificação', 20, 'open'),
        ('proposal', 'Proposta enviada', 30, 'open'),
        ('negotiation', 'Negociação', 40, 'open'),
        ('won', 'Ganho', 50, 'won'),
        ('lost', 'Perdido', 60, 'lost')
    )
    select 1
    from expected
    left join public.pipeline_stages stage
      on stage.organization_id = target_organization_id
      and stage.key = expected.key
    where stage.id is null
      or stage.name is distinct from expected.name
      or stage.position is distinct from expected.position
      or stage.outcome is distinct from expected.outcome
      or stage.is_active is distinct from true
  ) then
    raise exception using
      errcode = 'P0001',
      message = 'demo pipeline could not be validated after bootstrap';
  end if;

  return target_organization_id;
end;
$bootstrap$;

