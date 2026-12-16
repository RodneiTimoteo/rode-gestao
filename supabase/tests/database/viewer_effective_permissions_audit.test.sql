begin;

create extension if not exists pgtap with schema extensions;
select plan(41);

insert into auth.users (id, email) values
  ('1b000000-0000-4000-8000-000000000001', 'audit-owner-a@viewer.test'),
  ('1b000000-0000-4000-8000-000000000002', 'audit-viewer-a@viewer.test'),
  ('1b000000-0000-4000-8000-000000000003', 'audit-owner-b@viewer.test'),
  ('1b000000-0000-4000-8000-000000000004', 'audit-invite@viewer.test');

insert into public.organizations (id, name, slug) values
  ('2b000000-0000-4000-8000-000000000001', 'Audit A', 'viewer-audit-a'),
  ('2b000000-0000-4000-8000-000000000002', 'Audit B', 'viewer-audit-b');

insert into public.profiles (id, display_name) values
  ('1b000000-0000-4000-8000-000000000001', 'Owner A'),
  ('1b000000-0000-4000-8000-000000000002', 'Viewer A'),
  ('1b000000-0000-4000-8000-000000000003', 'Owner B'),
  ('1b000000-0000-4000-8000-000000000004', 'Convidado');

insert into public.organization_members (
  organization_id, user_id, role, status, created_by, joined_at
) values
  ('2b000000-0000-4000-8000-000000000001', '1b000000-0000-4000-8000-000000000001', 'owner', 'active', '1b000000-0000-4000-8000-000000000001', now()),
  ('2b000000-0000-4000-8000-000000000001', '1b000000-0000-4000-8000-000000000002', 'viewer', 'active', '1b000000-0000-4000-8000-000000000001', now()),
  ('2b000000-0000-4000-8000-000000000002', '1b000000-0000-4000-8000-000000000003', 'owner', 'active', '1b000000-0000-4000-8000-000000000003', now());

insert into public.clients (id, organization_id, name, created_by) values
  ('3b000000-0000-4000-8000-000000000001', '2b000000-0000-4000-8000-000000000001', 'Cliente Audit A', '1b000000-0000-4000-8000-000000000001'),
  ('3b000000-0000-4000-8000-000000000002', '2b000000-0000-4000-8000-000000000002', 'Cliente Audit B', '1b000000-0000-4000-8000-000000000003');

insert into public.pipeline_stages (id, organization_id, key, name, position, outcome) values
  ('4b000000-0000-4000-8000-000000000001', '2b000000-0000-4000-8000-000000000001', 'audit_open', 'Aberta', 1, 'open'),
  ('4b000000-0000-4000-8000-000000000002', '2b000000-0000-4000-8000-000000000002', 'audit_open', 'Aberta', 1, 'open');

insert into public.opportunities (
  id, organization_id, client_id, pipeline_stage_id, owner_user_id,
  title, created_by
) values
  ('5b000000-0000-4000-8000-000000000001', '2b000000-0000-4000-8000-000000000001', '3b000000-0000-4000-8000-000000000001', '4b000000-0000-4000-8000-000000000001', '1b000000-0000-4000-8000-000000000001', 'Oportunidade Audit A', '1b000000-0000-4000-8000-000000000001'),
  ('5b000000-0000-4000-8000-000000000002', '2b000000-0000-4000-8000-000000000002', '3b000000-0000-4000-8000-000000000002', '4b000000-0000-4000-8000-000000000002', '1b000000-0000-4000-8000-000000000003', 'Oportunidade Audit B', '1b000000-0000-4000-8000-000000000003');

insert into public.proposals (
  id, organization_id, client_id, opportunity_id, title, created_by
) values
  ('6b000000-0000-4000-8000-000000000001', '2b000000-0000-4000-8000-000000000001', '3b000000-0000-4000-8000-000000000001', '5b000000-0000-4000-8000-000000000001', 'Proposta Audit A', '1b000000-0000-4000-8000-000000000001'),
  ('6b000000-0000-4000-8000-000000000002', '2b000000-0000-4000-8000-000000000002', '3b000000-0000-4000-8000-000000000002', '5b000000-0000-4000-8000-000000000002', 'Proposta Audit B', '1b000000-0000-4000-8000-000000000003');

insert into public.proposal_attachments (
  id, organization_id, proposal_id, original_file_name, storage_object_path,
  mime_type, size_bytes, uploaded_by
) values (
  '7b000000-0000-4000-8000-000000000001',
  '2b000000-0000-4000-8000-000000000001',
  '6b000000-0000-4000-8000-000000000001', 'audit.pdf',
  '2b000000-0000-4000-8000-000000000001/6b000000-0000-4000-8000-000000000001/7b000000-0000-4000-8000-000000000001/audit.pdf',
  'application/pdf', 100, '1b000000-0000-4000-8000-000000000001'
);

insert into storage.objects (id, bucket_id, name, owner) values (
  '8b000000-0000-4000-8000-000000000001', 'proposal-documents',
  '2b000000-0000-4000-8000-000000000001/6b000000-0000-4000-8000-000000000001/7b000000-0000-4000-8000-000000000001/audit.pdf',
  '1b000000-0000-4000-8000-000000000001'
);

insert into public.projects (
  id, organization_id, client_id, name, owner_user_id, created_by
) values
  ('9b000000-0000-4000-8000-000000000001', '2b000000-0000-4000-8000-000000000001', '3b000000-0000-4000-8000-000000000001', 'Projeto Audit A', '1b000000-0000-4000-8000-000000000001', '1b000000-0000-4000-8000-000000000001'),
  ('9b000000-0000-4000-8000-000000000002', '2b000000-0000-4000-8000-000000000002', '3b000000-0000-4000-8000-000000000002', 'Projeto Audit B', '1b000000-0000-4000-8000-000000000003', '1b000000-0000-4000-8000-000000000003');

insert into public.project_stages (
  id, organization_id, project_id, name, position, created_by
) values (
  'ab000000-0000-4000-8000-000000000001', '2b000000-0000-4000-8000-000000000001', '9b000000-0000-4000-8000-000000000001', 'Etapa Audit A', 1, '1b000000-0000-4000-8000-000000000001'
);

insert into public.project_tasks (
  id, organization_id, project_id, project_stage_id, title, position, created_by
) values (
  'bb000000-0000-4000-8000-000000000001', '2b000000-0000-4000-8000-000000000001', '9b000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000001', 'Tarefa Audit A', 1, '1b000000-0000-4000-8000-000000000001'
);

insert into public.project_task_checklist_items (
  id, organization_id, project_id, task_id, title, position, created_by
) values (
  'cb000000-0000-4000-8000-000000000001', '2b000000-0000-4000-8000-000000000001', '9b000000-0000-4000-8000-000000000001', 'bb000000-0000-4000-8000-000000000001', 'Checklist Audit A', 1, '1b000000-0000-4000-8000-000000000001'
);

select is((select count(*) from pg_policies
  where schemaname = 'public' and cmd = 'SELECT'
    and tablename in (
      'organizations', 'organization_members', 'clients', 'pipeline_stages',
      'opportunities', 'client_activities', 'services', 'proposals',
      'proposal_items', 'proposal_attachments', 'proposal_events',
      'proposal_options', 'project_templates', 'project_template_stages',
      'project_template_tasks', 'projects', 'project_stages', 'project_tasks',
      'project_events', 'project_task_checklist_items'
    ) and qual like '%can_view_org%'), 20::bigint,
  'todas as políticas de leitura organizacional usam can_view_org');

select is((select count(*) from pg_policies
  where schemaname = 'public' and cmd <> 'SELECT'
    and (coalesce(qual, '') like '%can_view_org%'
      or coalesce(with_check, '') like '%can_view_org%')), 0::bigint,
  'nenhuma política mutável reutiliza a permissão de leitura do viewer');

select ok(exists(select 1 from pg_policies where schemaname = 'storage'
  and tablename = 'objects' and policyname = 'proposal_documents_insert_uploader'
  and with_check like '%is_active_org_member%'),
  'upload de Storage exige papel com escrita');
select ok(exists(select 1 from pg_policies where schemaname = 'storage'
  and tablename = 'objects' and policyname = 'proposal_documents_delete_admins'
  and qual like '%has_org_role%'),
  'exclusão de Storage exige owner ou admin');
select ok(not exists(select 1 from pg_proc procedure
  join pg_namespace namespace on namespace.oid = procedure.pronamespace
  where namespace.nspname = 'public' and procedure.prosecdef
    and not exists (
      select 1 from unnest(procedure.proconfig) config
      where config in ('search_path=', 'search_path=""')
    )),
  'funções SECURITY DEFINER públicas fixam search_path vazio');

set local role authenticated;
select set_config('request.jwt.claim.sub', '1b000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1b000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

select ok(private.can_view_org('2b000000-0000-4000-8000-000000000001'),
  'viewer ativo recebe leitura da própria organização');
select ok(not private.is_active_org_member('2b000000-0000-4000-8000-000000000001'),
  'viewer não satisfaz o helper de escrita');
select results_eq(
  $$select resource, amount from (values
    ('clients', (select count(*)::bigint from public.clients)),
    ('opportunities', (select count(*)::bigint from public.opportunities)),
    ('proposals', (select count(*)::bigint from public.proposals)),
    ('projects', (select count(*)::bigint from public.projects)),
    ('stages', (select count(*)::bigint from public.project_stages)),
    ('tasks', (select count(*)::bigint from public.project_tasks)),
    ('checklist', (select count(*)::bigint from public.project_task_checklist_items)),
    ('storage', (select count(*)::bigint from storage.objects where bucket_id = 'proposal-documents'))
  ) data(resource, amount) order by resource$$,
  $$values ('checklist'::text, 1::bigint), ('clients'::text, 1::bigint),
    ('opportunities'::text, 1::bigint), ('projects'::text, 1::bigint),
    ('proposals'::text, 1::bigint), ('stages'::text, 1::bigint),
    ('storage'::text, 1::bigint), ('tasks'::text, 1::bigint)$$,
  'viewer consulta todos os módulos da própria organização');
select is((select count(*)::bigint from public.clients
  where id = '3b000000-0000-4000-8000-000000000002'), 0::bigint,
  'viewer não consulta cliente de outra organização');
select is((select count(*)::bigint from public.projects
  where id = '9b000000-0000-4000-8000-000000000002'), 0::bigint,
  'viewer não consulta projeto de outra organização');

select throws_ok($$insert into public.clients (organization_id, name)
  values ('2b000000-0000-4000-8000-000000000001', 'Bloqueado')$$,
  '42501', null, 'viewer não insere cliente');
update public.clients set name = 'Alterado pelo viewer'
  where id = '3b000000-0000-4000-8000-000000000001';
select is((select name from public.clients where id = '3b000000-0000-4000-8000-000000000001'),
  'Cliente Audit A', 'viewer não edita cliente');
delete from public.clients where id = '3b000000-0000-4000-8000-000000000001';
select ok(exists(select 1 from public.clients where id = '3b000000-0000-4000-8000-000000000001'),
  'viewer não exclui cliente');

select throws_ok($$insert into public.opportunities (
  organization_id, client_id, pipeline_stage_id, title
) values (
  '2b000000-0000-4000-8000-000000000001',
  '3b000000-0000-4000-8000-000000000001',
  '4b000000-0000-4000-8000-000000000001', 'Bloqueada'
)$$, '42501', null, 'viewer não insere oportunidade');
update public.opportunities set title = 'Alterada pelo viewer'
  where id = '5b000000-0000-4000-8000-000000000001';
select is((select title from public.opportunities where id = '5b000000-0000-4000-8000-000000000001'),
  'Oportunidade Audit A', 'viewer não edita oportunidade');
delete from public.opportunities where id = '5b000000-0000-4000-8000-000000000001';
select ok(exists(select 1 from public.opportunities where id = '5b000000-0000-4000-8000-000000000001'),
  'viewer não exclui oportunidade');

select throws_ok($$select public.save_proposal_draft(
  '2b000000-0000-4000-8000-000000000001', null,
  '3b000000-0000-4000-8000-000000000001',
  '5b000000-0000-4000-8000-000000000001', 'Proposta bloqueada',
  current_date + 7, null, null, null, null,
  '[{"service_name":"Teste","description":"Teste","quantity":1,"unit_price":1}]'::jsonb
)$$, '42501', null, 'viewer não cria proposta pela RPC oficial');
update public.proposals set title = 'Alterada pelo viewer'
  where id = '6b000000-0000-4000-8000-000000000001';
select is((select title from public.proposals where id = '6b000000-0000-4000-8000-000000000001'),
  'Proposta Audit A', 'viewer não modifica proposta');
select throws_ok($$select public.approve_proposal('6b000000-0000-4000-8000-000000000001')$$,
  'P0001', 'proposal not found or access denied',
  'viewer não aprova proposta por chamada direta');
update public.proposals set status = 'rejected', rejection_reason = 'indevido'
  where id = '6b000000-0000-4000-8000-000000000001';
select is((select status from public.proposals where id = '6b000000-0000-4000-8000-000000000001'),
  'draft', 'viewer não rejeita proposta por atualização direta');

select throws_ok($$select public.create_manual_project(
  '2b000000-0000-4000-8000-000000000001',
  '3b000000-0000-4000-8000-000000000001', 'Projeto bloqueado',
  null, null, null, null, null
)$$, '42501', 'project access denied', 'viewer não cria projeto');
update public.projects set name = 'Alterado pelo viewer'
  where id = '9b000000-0000-4000-8000-000000000001';
select is((select name from public.projects where id = '9b000000-0000-4000-8000-000000000001'),
  'Projeto Audit A', 'viewer não modifica projeto');
select throws_ok($$select public.change_project_status(
  '9b000000-0000-4000-8000-000000000001', 'in_progress', null
)$$, 'P0001', 'project not found or access denied', 'viewer não altera situação do projeto');
select throws_ok($$select public.create_project_stage(
  '9b000000-0000-4000-8000-000000000001', 'Etapa bloqueada'
)$$, '42501', 'project not found or access denied', 'viewer não cria etapa');
select throws_ok($$select public.update_project_stage(
  'ab000000-0000-4000-8000-000000000001', 'Etapa alterada', null,
  'pending', null, null, null
)$$, '42501', 'project not found or access denied', 'viewer não modifica etapa');
select throws_ok($$select public.create_project_task(
  'ab000000-0000-4000-8000-000000000001', 'Tarefa bloqueada'
)$$, '42501', 'project not found or access denied', 'viewer não cria tarefa');
select throws_ok($$select public.change_project_task_status(
  'bb000000-0000-4000-8000-000000000001', 'in_progress'
)$$, '42501', 'project not found or access denied', 'viewer não modifica tarefa');
select throws_ok($$select public.create_project_task_checklist_item(
  'bb000000-0000-4000-8000-000000000001', 'Item bloqueado'
)$$, '42501', 'project not found or access denied', 'viewer não modifica checklist');

select throws_ok($$insert into public.proposal_events (
  organization_id, proposal_id, event_type, actor_user_id, description
) values (
  '2b000000-0000-4000-8000-000000000001',
  '6b000000-0000-4000-8000-000000000001', 'note',
  '1b000000-0000-4000-8000-000000000002', 'Evento indevido'
)$$, '42501', null, 'viewer não insere histórico de proposta');
select throws_ok($$insert into public.project_events (
  organization_id, project_id, event_type, actor_user_id, description
) values (
  '2b000000-0000-4000-8000-000000000001',
  '9b000000-0000-4000-8000-000000000001', 'status_changed',
  '1b000000-0000-4000-8000-000000000002', 'Evento indevido'
)$$, '42501', null, 'viewer não insere histórico de projeto');

select throws_ok($$insert into public.organization_members (
  organization_id, user_id, role, status, created_by, joined_at
) values (
  '2b000000-0000-4000-8000-000000000001',
  '1b000000-0000-4000-8000-000000000004', 'admin', 'active',
  '1b000000-0000-4000-8000-000000000002', now()
)$$, '42501', null, 'viewer não adiciona membro privilegiado');
update public.organization_members set role = 'owner'
  where organization_id = '2b000000-0000-4000-8000-000000000001'
    and user_id = '1b000000-0000-4000-8000-000000000002';
select is((select role from public.organization_members
  where organization_id = '2b000000-0000-4000-8000-000000000001'
    and user_id = '1b000000-0000-4000-8000-000000000002'),
  'viewer', 'viewer não eleva o próprio papel');
update public.profiles set display_name = 'Alterado pelo viewer'
  where id = '1b000000-0000-4000-8000-000000000002';
select is((select display_name from public.profiles
  where id = '1b000000-0000-4000-8000-000000000002'),
  'Viewer A', 'viewer não altera o próprio perfil');

select throws_ok($$insert into storage.objects (bucket_id, name, owner) values (
  'proposal-documents',
  '2b000000-0000-4000-8000-000000000001/6b000000-0000-4000-8000-000000000001/7b000000-0000-4000-8000-000000000001/novo.pdf',
  '1b000000-0000-4000-8000-000000000002'
)$$, '42501', null, 'viewer não envia objeto ao Storage');
update storage.objects set metadata = '{"alterado":true}'::jsonb
  where id = '8b000000-0000-4000-8000-000000000001';
select is((select metadata from storage.objects
  where id = '8b000000-0000-4000-8000-000000000001'), null::jsonb,
  'viewer não modifica objeto do Storage');
select throws_ok($$delete from storage.objects
  where id = '8b000000-0000-4000-8000-000000000001'$$,
  '42501', 'Direct deletion from storage tables is not allowed. Use the Storage API instead.',
  'Storage também recusa exclusão direta');
select ok(exists(select 1 from storage.objects
  where id = '8b000000-0000-4000-8000-000000000001'),
  'viewer não exclui objeto do Storage');
update public.proposal_attachments set storage_deleted_at = now()
  where id = '7b000000-0000-4000-8000-000000000001';
select is((select storage_deleted_at from public.proposal_attachments
  where id = '7b000000-0000-4000-8000-000000000001'), null::timestamptz,
  'viewer não marca metadado de arquivo como excluído');

reset role;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{}', true);
select throws_ok($$select count(*) from public.clients$$,
  '42501', null, 'anônimo não consulta clientes');
select throws_ok($$select public.create_manual_project(
  '2b000000-0000-4000-8000-000000000001',
  '3b000000-0000-4000-8000-000000000001', 'Anônimo', null, null, null, null, null
)$$, '42501', null, 'anônimo não executa RPC mutável');
select is((select count(*)::bigint from storage.objects), 0::bigint,
  'anônimo não enxerga objetos do Storage privado');

reset role;
select * from finish();
rollback;
