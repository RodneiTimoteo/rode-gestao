begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, is_anonymous) values
  ('1c000000-0000-4000-8000-000000000001', 'temporary-owner-a@test.invalid', false),
  ('1c000000-0000-4000-8000-000000000002', null, true),
  ('1c000000-0000-4000-8000-000000000003', 'permanent-visitor@test.invalid', false),
  ('1c000000-0000-4000-8000-000000000004', 'permanent-viewer@test.invalid', false),
  ('1c000000-0000-4000-8000-000000000005', null, true),
  ('1c000000-0000-4000-8000-000000000006', 'temporary-owner-b@test.invalid', false);

insert into public.organizations (id, name, slug) values
  ('2c000000-0000-4000-8000-000000000001', 'Temporary Demo A', 'temporary-demo-a'),
  ('2c000000-0000-4000-8000-000000000002', 'Temporary Demo B', 'temporary-demo-b');

insert into public.organization_members (
  organization_id, user_id, role, status, created_by, joined_at
) values
  ('2c000000-0000-4000-8000-000000000001', '1c000000-0000-4000-8000-000000000001', 'owner', 'active', '1c000000-0000-4000-8000-000000000001', now()),
  ('2c000000-0000-4000-8000-000000000001', '1c000000-0000-4000-8000-000000000004', 'viewer', 'active', '1c000000-0000-4000-8000-000000000001', now()),
  ('2c000000-0000-4000-8000-000000000002', '1c000000-0000-4000-8000-000000000006', 'owner', 'active', '1c000000-0000-4000-8000-000000000006', now()),
  ('2c000000-0000-4000-8000-000000000002', '1c000000-0000-4000-8000-000000000005', 'viewer', 'active', '1c000000-0000-4000-8000-000000000006', now());

insert into public.clients (id, organization_id, name, created_by) values
  ('3c000000-0000-4000-8000-000000000001', '2c000000-0000-4000-8000-000000000001', 'Cliente Temporary A', '1c000000-0000-4000-8000-000000000001'),
  ('3c000000-0000-4000-8000-000000000002', '2c000000-0000-4000-8000-000000000002', 'Cliente Temporary B', '1c000000-0000-4000-8000-000000000006');

insert into public.proposals (
  id, organization_id, client_id, title, created_by
) values (
  '4c000000-0000-4000-8000-000000000001',
  '2c000000-0000-4000-8000-000000000001',
  '3c000000-0000-4000-8000-000000000001',
  'Proposta Temporary A',
  '1c000000-0000-4000-8000-000000000001'
);

insert into public.proposal_attachments (
  id, organization_id, proposal_id, original_file_name, storage_object_path,
  mime_type, size_bytes, uploaded_by
) values (
  '5c000000-0000-4000-8000-000000000001',
  '2c000000-0000-4000-8000-000000000001',
  '4c000000-0000-4000-8000-000000000001',
  'temporary.pdf',
  '2c000000-0000-4000-8000-000000000001/4c000000-0000-4000-8000-000000000001/5c000000-0000-4000-8000-000000000001/temporary.pdf',
  'application/pdf',
  100,
  '1c000000-0000-4000-8000-000000000001'
);

insert into storage.objects (id, bucket_id, name, owner) values (
  '6c000000-0000-4000-8000-000000000001',
  'proposal-documents',
  '2c000000-0000-4000-8000-000000000001/4c000000-0000-4000-8000-000000000001/5c000000-0000-4000-8000-000000000001/temporary.pdf',
  '1c000000-0000-4000-8000-000000000001'
);

select ok(exists (
  select 1 from information_schema.columns
  where table_schema = 'public'
    and table_name = 'organization_members'
    and column_name = 'access_expires_at'
    and is_nullable = 'YES'
), 'membership recebe validade opcional sem alterar vínculos permanentes');

select ok(exists (
  select 1 from pg_constraint
  where conname = 'organization_members_temporary_access_valid'
    and contype = 'c'
), 'constraint restringe validade temporária ao papel viewer');

select is((
  select count(*)::bigint
  from private.demo_viewer_access_config
  where singleton and not enabled and emergency_disabled
), 1::bigint, 'configuração nasce única, desabilitada e com kill switch ativo');

select ok((
  select organization_id is null and operational_user_id is null
  from private.demo_viewer_access_config
  where singleton
), 'migration compartilhada não incorpora IDs específicos da Demo');

select ok(not has_table_privilege(
  'authenticated', 'private.demo_viewer_access_config', 'SELECT'
), 'usuários autenticados não leem a configuração privada');

select ok(has_function_privilege(
  'authenticated', 'public.claim_demo_viewer_access()', 'EXECUTE'
), 'somente o papel autenticado necessário recebe a RPC pública');

select ok(not has_function_privilege(
  'anon', 'public.claim_demo_viewer_access()', 'EXECUTE'
), 'papel anon não executa a RPC');

select ok(not has_function_privilege(
  'authenticated', 'private.cleanup_expired_demo_anonymous_users()', 'EXECUTE'
), 'função de limpeza não é exposta à aplicação');

select is((
  select pronargs::integer
  from pg_proc procedure
  join pg_namespace namespace on namespace.oid = procedure.pronamespace
  where namespace.nspname = 'public'
    and procedure.proname = 'claim_demo_viewer_access'
), 0, 'RPC não aceita organização, papel ou outro parâmetro do cliente');

select ok(exists (
  select 1 from pg_constraint
  where conname = 'organization_members_org_user_unique'
    and contype = 'u'
), 'unicidade de organização e usuário protege claims concorrentes');

delete from private.demo_viewer_access_config where singleton;

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select throws_ok(
  $$select public.claim_demo_viewer_access()$$,
  '42501', 'demo access unavailable',
  'configuração ausente bloqueia a concessão');
reset role;

insert into private.demo_viewer_access_config (
  singleton, enabled, emergency_disabled
) values (true, false, true);

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select throws_ok(
  $$select public.claim_demo_viewer_access()$$,
  '42501', 'demo access unavailable',
  'configuração desabilitada bloqueia a concessão');
reset role;

update private.demo_viewer_access_config
set enabled = true,
    emergency_disabled = false,
    organization_id = '2c000000-0000-4000-8000-000000000001',
    operational_user_id = '1c000000-0000-4000-8000-000000000003',
    membership_duration = interval '1 hour',
    cleanup_grace_period = interval '0 seconds',
    updated_at = now()
where singleton;

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select throws_ok(
  $$select public.claim_demo_viewer_access()$$,
  '42501', 'demo access configuration invalid',
  'identidade operacional precisa ser owner ou admin permanente da organização');
reset role;

update private.demo_viewer_access_config
set operational_user_id = '1c000000-0000-4000-8000-000000000001',
    updated_at = now()
where singleton;

set local role authenticated;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok(
  $$select public.claim_demo_viewer_access()$$,
  '42501', 'demo access unavailable',
  'sessão sem auth.uid não recebe acesso');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000003","role":"authenticated","is_anonymous":false}', true);
select throws_ok(
  $$select public.claim_demo_viewer_access()$$,
  '42501', 'anonymous demo access required',
  'usuário permanente não usa a RPC de visitantes');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select lives_ok(
  $$select public.claim_demo_viewer_access()$$,
  'usuário anônimo recebe acesso temporário quando a configuração está válida');
reset role;

select results_eq(
  $$select organization_id, role, status, created_by
    from public.organization_members
    where user_id = '1c000000-0000-4000-8000-000000000002'$$,
  $$values (
    '2c000000-0000-4000-8000-000000000001'::uuid,
    'viewer'::text,
    'active'::text,
    '1c000000-0000-4000-8000-000000000001'::uuid
  )$$,
  'organização, papel e identidade operacional são definidos somente no banco');

select ok((
  select access_expires_at between statement_timestamp() + interval '59 minutes'
    and statement_timestamp() + interval '61 minutes'
  from public.organization_members
  where user_id = '1c000000-0000-4000-8000-000000000002'
), 'membership recebe o prazo configurado');

create temporary table first_claim_expiry as
select access_expires_at
from public.organization_members
where user_id = '1c000000-0000-4000-8000-000000000002';

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select lives_ok(
  $$select public.claim_demo_viewer_access()$$,
  'reexecução idempotente não falha');
reset role;

select is((
  select count(*)::bigint
  from public.organization_members
  where user_id = '1c000000-0000-4000-8000-000000000002'
), 1::bigint, 'reexecução e concorrência não duplicam o membership');

select is((
  select membership.access_expires_at
  from public.organization_members membership
  where membership.user_id = '1c000000-0000-4000-8000-000000000002'
), (
  select access_expires_at from first_claim_expiry
), 'reexecução não renova indefinidamente o prazo original');

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select is((select count(*)::bigint from public.clients), 1::bigint,
  'visitante lê dados da organização configurada');
select is((select count(*)::bigint from public.clients
  where id = '3c000000-0000-4000-8000-000000000002'), 0::bigint,
  'visitante não lê outra organização');
select is((select count(*)::bigint from storage.objects
  where bucket_id = 'proposal-documents'), 1::bigint,
  'visitante lê Storage privado autorizado antes da expiração');
select throws_ok(
  $$insert into public.clients (organization_id, name)
    values ('2c000000-0000-4000-8000-000000000001', 'Bloqueado')$$,
  '42501', null,
  'visitante não insere dados');
update public.organization_members
set role = 'owner'
where organization_id = '2c000000-0000-4000-8000-000000000001'
  and user_id = '1c000000-0000-4000-8000-000000000002';
select is((select role from public.organization_members
  where user_id = '1c000000-0000-4000-8000-000000000002'), 'viewer',
  'visitante não eleva o próprio papel');
select throws_ok(
  $$select public.create_manual_project(
    '2c000000-0000-4000-8000-000000000001',
    '3c000000-0000-4000-8000-000000000001',
    'Projeto bloqueado', null, null, null, null, null
  )$$,
  '42501', null,
  'visitante não executa RPC mutável');
reset role;

update public.organization_members
set access_expires_at = statement_timestamp() - interval '1 minute'
where user_id = '1c000000-0000-4000-8000-000000000002';

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select is((select count(*)::bigint from public.clients), 0::bigint,
  'membership expirado perde leitura das tabelas de negócio');
select is((select count(*)::bigint from storage.objects
  where bucket_id = 'proposal-documents'), 0::bigint,
  'membership expirado perde leitura do Storage');
select throws_ok(
  $$select public.claim_demo_viewer_access()$$,
  '42501', 'demo access expired',
  'mesma identidade não renova um membership expirado');
reset role;

update public.organization_members
set access_expires_at = statement_timestamp() + interval '1 hour'
where user_id = '1c000000-0000-4000-8000-000000000002';

update private.demo_viewer_access_config
set enabled = false, updated_at = now()
where singleton;

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select is((select count(*)::bigint from public.clients), 0::bigint,
  'desabilitar a configuração invalida acessos temporários já emitidos');
reset role;

update private.demo_viewer_access_config
set enabled = true, emergency_disabled = true, updated_at = now()
where singleton;

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select is((select count(*)::bigint from public.clients), 0::bigint,
  'kill switch invalida imediatamente o acesso temporário');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000004","role":"authenticated","is_anonymous":false}', true);
select is((select count(*)::bigint from public.clients), 1::bigint,
  'viewer permanente com validade NULL não é afetado pelo kill switch');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":false}', true);
select lives_ok(
  $$update public.clients set name = 'Owner preservado'
    where id = '3c000000-0000-4000-8000-000000000001'$$,
  'owner permanente preserva escrita com o kill switch ativo');
reset role;

update private.demo_viewer_access_config
set emergency_disabled = false, updated_at = now()
where singleton;

update auth.users
set is_anonymous = false
where id = '1c000000-0000-4000-8000-000000000002';

set local role authenticated;
select set_config('request.jwt.claim.sub', '1c000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1c000000-0000-4000-8000-000000000002","role":"authenticated","is_anonymous":true}', true);
select is((select count(*)::bigint from public.clients), 0::bigint,
  'estado atual em auth.users prevalece sobre claim anônimo desatualizado');
reset role;

update auth.users
set is_anonymous = true
where id = '1c000000-0000-4000-8000-000000000002';

update public.organization_members
set access_expires_at = statement_timestamp() - interval '1 minute'
where user_id = '1c000000-0000-4000-8000-000000000002';

insert into public.organization_members (
  organization_id, user_id, role, status, created_by, joined_at, access_expires_at
) values
  ('2c000000-0000-4000-8000-000000000001', '1c000000-0000-4000-8000-000000000003', 'viewer', 'active', '1c000000-0000-4000-8000-000000000001', now(), statement_timestamp() - interval '1 minute'),
  ('2c000000-0000-4000-8000-000000000001', '1c000000-0000-4000-8000-000000000005', 'viewer', 'active', '1c000000-0000-4000-8000-000000000001', now(), statement_timestamp() - interval '1 minute');

select is(
  private.cleanup_expired_demo_anonymous_users(),
  1::bigint,
  'limpeza remove somente a conta anônima expirada com vínculo temporário único');

select is((select count(*)::bigint from auth.users
  where id = '1c000000-0000-4000-8000-000000000002'), 0::bigint,
  'conta anônima expirada é removida');
select is((select count(*)::bigint from public.organization_members
  where user_id = '1c000000-0000-4000-8000-000000000002'), 0::bigint,
  'membership temporário é removido por cascade');
select is((select count(*)::bigint from auth.users
  where id = '1c000000-0000-4000-8000-000000000003'), 1::bigint,
  'limpeza nunca remove usuário permanente mesmo com vínculo expirado');
select is((select count(*)::bigint from auth.users
  where id = '1c000000-0000-4000-8000-000000000004'), 1::bigint,
  'limpeza preserva viewer permanente');
select is((select count(*)::bigint from auth.users
  where id = '1c000000-0000-4000-8000-000000000005'), 1::bigint,
  'limpeza conservadora preserva anônimo que possui outro membership');
select is((select count(*)::bigint from auth.users
  where id = '1c000000-0000-4000-8000-000000000001'), 1::bigint,
  'limpeza preserva identidade operacional e owner');

select * from finish();
rollback;
