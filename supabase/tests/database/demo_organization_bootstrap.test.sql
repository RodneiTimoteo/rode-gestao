begin;

create extension if not exists pgtap with schema extensions;
select plan(25);

\ir support/bootstrap_rode_creative_demo.function.sql.inc

insert into auth.users (id, email)
values
  ('19000000-0000-4000-8000-000000000001', 'demo-owner@bootstrap.test'),
  ('19000000-0000-4000-8000-000000000002', 'demo-viewer@bootstrap.test'),
  ('19000000-0000-4000-8000-000000000003', 'other-owner@bootstrap.test');

select throws_ok(
  $$select pg_temp.bootstrap_rode_creative_demo(
    '19000000-0000-4000-8000-000000000001',
    '19000000-0000-4000-8000-000000000001'
  )$$,
  '22023', 'owner and viewer must be different auth users',
  'rejeita UUIDs iguais');

select throws_ok(
  $$select pg_temp.bootstrap_rode_creative_demo(
    '19000000-0000-4000-8000-000000000099',
    '19000000-0000-4000-8000-000000000002'
  )$$,
  '22023', 'bootstrap owner user does not exist in auth.users',
  'rejeita owner inexistente');

select throws_ok(
  $$select pg_temp.bootstrap_rode_creative_demo(
    '19000000-0000-4000-8000-000000000001',
    '19000000-0000-4000-8000-000000000099'
  )$$,
  '22023', 'bootstrap viewer user does not exist in auth.users',
  'rejeita viewer inexistente');

insert into public.organizations (
  id, name, legal_name, slug, status
)
values (
  '29000000-0000-4000-8000-000000000001',
  'Organização conflitante', 'Organização conflitante',
  'rode-creative-demo', 'active'
);

insert into public.organization_members (
  organization_id, user_id, role, status, created_by, joined_at
)
values (
  '29000000-0000-4000-8000-000000000001',
  '19000000-0000-4000-8000-000000000003',
  'owner', 'active', '19000000-0000-4000-8000-000000000003', now()
);

select throws_ok(
  $$select pg_temp.bootstrap_rode_creative_demo(
    '19000000-0000-4000-8000-000000000001',
    '19000000-0000-4000-8000-000000000002'
  )$$,
  'P0001',
  'slug rode-creative-demo belongs to an organization whose identity was not validated',
  'recusa slug pertencente a outra organização');

delete from public.organizations
where id = '29000000-0000-4000-8000-000000000001';

insert into public.organizations (
  id, name, legal_name, slug, status
)
values (
  '29000000-0000-4000-8000-000000000002',
  'Outra Organização', 'Outra Organização', 'other-bootstrap-demo', 'active'
);

insert into public.organization_members (
  organization_id, user_id, role, status, created_by, joined_at
)
values (
  '29000000-0000-4000-8000-000000000002',
  '19000000-0000-4000-8000-000000000003',
  'owner', 'active', '19000000-0000-4000-8000-000000000003', now()
);

select lives_ok(
  $$select pg_temp.bootstrap_rode_creative_demo(
    '19000000-0000-4000-8000-000000000001',
    '19000000-0000-4000-8000-000000000002'
  )$$,
  'cria a organização demonstrativa');

select results_eq(
  $$select name, legal_name, slug, status
    from public.organizations where slug = 'rode-creative-demo'$$,
  $$values ('RODE Creative Studio'::text, 'RODE Creative Studio'::text,
    'rode-creative-demo'::text, 'active'::text)$$,
  'organização possui identidade canônica');

select ok(exists(
  select 1 from public.profiles
  where id = '19000000-0000-4000-8000-000000000001'
), 'cria ou preserva o perfil do owner');

select ok(exists(
  select 1 from public.profiles
  where id = '19000000-0000-4000-8000-000000000002'
), 'cria ou preserva o perfil do viewer');

select ok(exists(
  select 1
  from public.organization_members membership
  join public.organizations organization on organization.id = membership.organization_id
  where organization.slug = 'rode-creative-demo'
    and membership.user_id = '19000000-0000-4000-8000-000000000001'
    and membership.role = 'owner'
    and membership.status = 'active'
), 'associa owner ativo');

select ok(exists(
  select 1
  from public.organization_members membership
  join public.organizations organization on organization.id = membership.organization_id
  where organization.slug = 'rode-creative-demo'
    and membership.user_id = '19000000-0000-4000-8000-000000000002'
    and membership.role = 'viewer'
    and membership.status = 'active'
), 'associa viewer ativo sem privilégio administrativo');

select is((
  select count(*)::bigint
  from public.organization_members membership
  join public.organizations organization on organization.id = membership.organization_id
  where organization.slug = 'rode-creative-demo'
), 2::bigint, 'cria somente os dois memberships esperados');

select is((
  select count(*)::bigint
  from public.pipeline_stages stage
  join public.organizations organization on organization.id = stage.organization_id
  where organization.slug = 'rode-creative-demo'
), 6::bigint, 'cria seis etapas sem duplicação');

select is((
  with expected(key, name, position, outcome) as (
    values
      ('new_lead', 'Novo lead', 10, 'open'),
      ('qualification', 'Qualificação', 20, 'open'),
      ('proposal', 'Proposta enviada', 30, 'open'),
      ('negotiation', 'Negociação', 40, 'open'),
      ('won', 'Ganho', 50, 'won'),
      ('lost', 'Perdido', 60, 'lost')
  )
  select count(*)::bigint
  from expected
  join public.pipeline_stages stage
    on stage.key = expected.key
    and stage.name = expected.name
    and stage.position = expected.position
    and stage.outcome = expected.outcome
    and stage.is_active
  join public.organizations organization on organization.id = stage.organization_id
  where organization.slug = 'rode-creative-demo'
), 6::bigint, 'valida a configuração canônica do pipeline');

select lives_ok(
  $$select pg_temp.bootstrap_rode_creative_demo(
    '19000000-0000-4000-8000-000000000001',
    '19000000-0000-4000-8000-000000000002'
  )$$,
  'permite reexecução segura');

select is((select count(*)::bigint from public.organizations
  where slug = 'rode-creative-demo'), 1::bigint,
  'reexecução não duplica a organização');

select is((
  select count(*)::bigint
  from public.organization_members membership
  join public.organizations organization on organization.id = membership.organization_id
  where organization.slug = 'rode-creative-demo'
), 2::bigint, 'reexecução não duplica memberships');

select is((
  select count(*)::bigint
  from public.pipeline_stages stage
  join public.organizations organization on organization.id = stage.organization_id
  where organization.slug = 'rode-creative-demo'
), 6::bigint, 'reexecução não duplica etapas');

select results_eq(
  $$select name, slug from public.organizations
    where id = '29000000-0000-4000-8000-000000000002'$$,
  $$values ('Outra Organização'::text, 'other-bootstrap-demo'::text)$$,
  'preserva outra organização');

set local role authenticated;
select set_config('request.jwt.claim.sub', '19000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"19000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.clients (organization_id, name)
    select id, 'Cliente controlado' from public.organizations
    where slug = 'rode-creative-demo'$$,
  'owner preserva permissão de escrita');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '19000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"19000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

select is((select count(*)::bigint from public.organizations), 1::bigint,
  'viewer lê somente a organização demonstrativa');
select is((select count(*)::bigint from public.organizations
  where slug = 'other-bootstrap-demo'), 0::bigint,
  'viewer não lê outra organização');
select throws_ok(
  $$insert into public.clients (organization_id, name)
    select id, 'Bloqueado' from public.organizations
    where slug = 'rode-creative-demo'$$,
  '42501', null, 'viewer não insere dados');

update public.clients set name = 'Alterado pelo viewer'
where name = 'Cliente controlado';
delete from public.clients where name = 'Cliente controlado';
update public.organization_members set role = 'owner'
where user_id = '19000000-0000-4000-8000-000000000002';

reset role;

select is((select name from public.clients where name = 'Cliente controlado'),
  'Cliente controlado', 'viewer não edita dados');
select ok(exists(select 1 from public.clients where name = 'Cliente controlado'),
  'viewer não exclui dados');
select is((select role from public.organization_members
  where user_id = '19000000-0000-4000-8000-000000000002'),
  'viewer', 'viewer não eleva o próprio papel');

select * from finish();
rollback;

