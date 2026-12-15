begin;

create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email)
values
  ('18000000-0000-4000-8000-000000000001', 'owner-a@viewer.test'),
  ('18000000-0000-4000-8000-000000000002', 'member-a@viewer.test'),
  ('18000000-0000-4000-8000-000000000003', 'viewer-a@viewer.test'),
  ('18000000-0000-4000-8000-000000000004', 'owner-b@viewer.test'),
  ('18000000-0000-4000-8000-000000000005', 'invited-viewer@viewer.test'),
  ('18000000-0000-4000-8000-000000000006', 'admin-a@viewer.test');

insert into public.organizations (id, name, slug)
values
  ('28000000-0000-4000-8000-000000000001', 'Demo A', 'viewer-demo-a'),
  ('28000000-0000-4000-8000-000000000002', 'Demo B', 'viewer-demo-b');

insert into public.organization_members (
  organization_id, user_id, role, status, created_by, joined_at
)
values
  ('28000000-0000-4000-8000-000000000001', '18000000-0000-4000-8000-000000000001', 'owner', 'active', '18000000-0000-4000-8000-000000000001', now()),
  ('28000000-0000-4000-8000-000000000001', '18000000-0000-4000-8000-000000000002', 'member', 'active', '18000000-0000-4000-8000-000000000001', now()),
  ('28000000-0000-4000-8000-000000000001', '18000000-0000-4000-8000-000000000003', 'viewer', 'active', '18000000-0000-4000-8000-000000000001', now()),
  ('28000000-0000-4000-8000-000000000001', '18000000-0000-4000-8000-000000000006', 'admin', 'active', '18000000-0000-4000-8000-000000000001', now()),
  ('28000000-0000-4000-8000-000000000002', '18000000-0000-4000-8000-000000000004', 'owner', 'active', '18000000-0000-4000-8000-000000000004', now());

insert into public.clients (id, organization_id, name, created_by)
values
  ('38000000-0000-4000-8000-000000000001', '28000000-0000-4000-8000-000000000001', 'Cliente Demo A', '18000000-0000-4000-8000-000000000001'),
  ('38000000-0000-4000-8000-000000000002', '28000000-0000-4000-8000-000000000002', 'Cliente Demo B', '18000000-0000-4000-8000-000000000004');

insert into public.proposals (id, organization_id, client_id, title, created_by)
values ('48000000-0000-4000-8000-000000000001', '28000000-0000-4000-8000-000000000001', '38000000-0000-4000-8000-000000000001', 'Proposta Demo', '18000000-0000-4000-8000-000000000001');

insert into public.proposal_attachments (
  id, organization_id, proposal_id, original_file_name, storage_object_path,
  mime_type, size_bytes, uploaded_by
)
values (
  '58000000-0000-4000-8000-000000000001',
  '28000000-0000-4000-8000-000000000001',
  '48000000-0000-4000-8000-000000000001',
  'demo.pdf',
  '28000000-0000-4000-8000-000000000001/48000000-0000-4000-8000-000000000001/58000000-0000-4000-8000-000000000001/document.pdf',
  'application/pdf', 100, '18000000-0000-4000-8000-000000000003'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '18000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"18000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

select is((select count(*)::bigint from public.organizations), 1::bigint,
  'viewer lê somente a própria organização');
select is((select count(*)::bigint from public.clients), 1::bigint,
  'viewer lê dados da própria organização');
select is((select count(*)::bigint from public.clients where id = '38000000-0000-4000-8000-000000000002'), 0::bigint,
  'viewer não lê dados de outra organização');

select throws_ok(
  $$insert into public.clients (organization_id, name) values ('28000000-0000-4000-8000-000000000001', 'Bloqueado')$$,
  '42501', null, 'viewer não insere dados');

update public.clients set name = 'Alterado' where id = '38000000-0000-4000-8000-000000000001';
delete from public.clients where id = '38000000-0000-4000-8000-000000000001';
update public.organization_members set role = 'owner'
where organization_id = '28000000-0000-4000-8000-000000000001'
  and user_id = '18000000-0000-4000-8000-000000000003';

select is((select name from public.clients where id = '38000000-0000-4000-8000-000000000001'), 'Cliente Demo A',
  'viewer não edita dados');
select ok(exists(select 1 from public.clients where id = '38000000-0000-4000-8000-000000000001'),
  'viewer não exclui dados');
select is((select role from public.organization_members where user_id = '18000000-0000-4000-8000-000000000003'), 'viewer',
  'viewer não altera o próprio papel');

select throws_ok(
  $$select public.create_manual_project('28000000-0000-4000-8000-000000000001', '38000000-0000-4000-8000-000000000001', 'Projeto bloqueado', null, null, null, null, null)$$,
  '42501', 'project access denied', 'viewer não executa RPC mutável SECURITY DEFINER');

select throws_ok(
  $$insert into public.profiles (id, display_name) values ('18000000-0000-4000-8000-000000000003', 'Alteração bloqueada')$$,
  '42501', null, 'conta exclusivamente viewer não modifica perfil');

select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner)
    values ('proposal-documents', '28000000-0000-4000-8000-000000000001/48000000-0000-4000-8000-000000000001/58000000-0000-4000-8000-000000000001/document.pdf', '18000000-0000-4000-8000-000000000003')$$,
  '42501', null, 'viewer não envia arquivo pela Storage API');

reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '18000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"18000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.clients (organization_id, name) values ('28000000-0000-4000-8000-000000000001', 'Criado pelo member')$$,
  'member preserva permissão de escrita');

reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '18000000-0000-4000-8000-000000000006', true);
select set_config('request.jwt.claims', '{"sub":"18000000-0000-4000-8000-000000000006","role":"authenticated"}', true);
select lives_ok(
  $$update public.clients set name = 'Alterado pelo admin' where id = '38000000-0000-4000-8000-000000000001'$$,
  'admin preserva permissão de escrita');

reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '18000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"18000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.organization_members (organization_id, user_id, role, status, created_by, joined_at)
    values ('28000000-0000-4000-8000-000000000001', '18000000-0000-4000-8000-000000000005', 'viewer', 'invited', '18000000-0000-4000-8000-000000000001', null)$$,
  'owner pode criar vínculo viewer');
select lives_ok(
  $$update public.clients set name = 'Alterado pelo owner' where id = '38000000-0000-4000-8000-000000000001'$$,
  'owner preserva permissão de escrita');

reset role;

select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{}', true);

select ok(private.can_view_org('28000000-0000-4000-8000-000000000001') = false,
  'sessão ausente não recebe leitura');
select ok(private.is_active_org_member('28000000-0000-4000-8000-000000000001') = false,
  'sessão ausente não recebe escrita');
select ok(
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'proposal_documents_insert_uploader') = 1,
  'política privada de upload permanece instalada');

select * from finish();
rollback;
