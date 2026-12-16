begin;

create extension if not exists pgtap with schema extensions;
select plan(36);

\ir support/bootstrap_rode_creative_demo.function.sql.inc
\ir support/seed_rode_creative_demo_portfolio.function.sql.inc

insert into auth.users (id, email) values
  ('1a000000-0000-4000-8000-000000000001', 'portfolio-owner@seed.test'),
  ('1a000000-0000-4000-8000-000000000002', 'portfolio-viewer@seed.test'),
  ('1a000000-0000-4000-8000-000000000003', 'portfolio-other@seed.test');

select pg_temp.bootstrap_rode_creative_demo(
  '1a000000-0000-4000-8000-000000000001',
  '1a000000-0000-4000-8000-000000000002'
);

insert into public.organizations (id, name, legal_name, slug, status)
values ('2a000000-0000-4000-8000-000000000001',
  'Outra Organização Seed', 'Outra Organização Seed', 'other-portfolio-seed', 'active');
insert into public.profiles (id) values ('1a000000-0000-4000-8000-000000000003');
insert into public.organization_members (
  organization_id, user_id, role, status, created_by, joined_at
) values (
  '2a000000-0000-4000-8000-000000000001',
  '1a000000-0000-4000-8000-000000000003', 'owner', 'active',
  '1a000000-0000-4000-8000-000000000003', now()
);

select throws_ok(
  $$select pg_temp.seed_rode_creative_demo_portfolio(
    '2a000000-0000-4000-8000-000000000001',
    '1a000000-0000-4000-8000-000000000003',
    '1a000000-0000-4000-8000-000000000002'
  )$$,
  'P0001', 'target organization identity was not validated',
  'recusa organização diferente da identidade canônica');

select lives_ok(
  $$select pg_temp.seed_rode_creative_demo_portfolio(
    (select id from public.organizations where slug = 'rode-creative-demo'),
    '1a000000-0000-4000-8000-000000000001',
    '1a000000-0000-4000-8000-000000000002'
  )$$,
  'executa o seed fictício local');

select is((select count(*) from public.services where name in (
  'Site institucional', 'Landing page', 'Comércio eletrônico',
  'Automação de atendimento', 'Integração de sistemas', 'Consultoria digital'
)), 6::bigint,
  'cria seis serviços demonstrativos');
select is((select count(*) from public.clients where source = 'Demonstração de portfólio'), 12::bigint,
  'cria doze clientes fictícios');
select is((select count(*) from public.clients where source = 'Demonstração de portfólio' and status = 'active'), 8::bigint,
  'distribui oito clientes ativos');
select is((select count(*) from public.clients where source = 'Demonstração de portfólio' and status = 'lead'), 4::bigint,
  'distribui quatro leads');
select is((select count(*) from public.client_activities activity join public.clients client on client.id = activity.client_id where client.source = 'Demonstração de portfólio'), 12::bigint,
  'cria doze atividades coerentes');
select is((select count(*) from public.opportunities opportunity join public.clients client on client.id = opportunity.client_id where client.source = 'Demonstração de portfólio'), 10::bigint,
  'cria dez oportunidades');
select is((select count(*) from public.opportunities opportunity join public.clients client on client.id = opportunity.client_id where client.source = 'Demonstração de portfólio' and opportunity.outcome = 'open'), 7::bigint,
  'mantém sete oportunidades abertas');
select is((select count(*) from public.opportunities opportunity join public.clients client on client.id = opportunity.client_id where client.source = 'Demonstração de portfólio' and opportunity.outcome = 'won'), 2::bigint,
  'registra duas oportunidades ganhas');
select is((select count(*) from public.opportunities opportunity join public.clients client on client.id = opportunity.client_id where client.source = 'Demonstração de portfólio' and opportunity.outcome = 'lost'), 1::bigint,
  'registra uma oportunidade perdida');
select is((select count(*) from public.proposals proposal join public.clients client on client.id = proposal.client_id where client.source = 'Demonstração de portfólio'), 6::bigint,
  'cria seis propostas');
select results_eq(
  $$select proposal.status, count(*)::bigint from public.proposals proposal
    join public.clients client on client.id = proposal.client_id
    where client.source = 'Demonstração de portfólio'
    group by proposal.status order by proposal.status$$,
  $$values ('approved'::text, 2::bigint), ('draft'::text, 1::bigint),
    ('negotiating'::text, 1::bigint), ('rejected'::text, 1::bigint),
    ('sent'::text, 1::bigint)$$,
  'distribui propostas entre situações comerciais');
select is((select count(*) from public.proposals where proposal_format = 'options' and selected_option_id is not null and status = 'approved'), 1::bigint,
  'aprova uma proposta com opção comercial');
select ok((select bool_and(total_amount > 0) from public.proposals proposal join public.clients client on client.id = proposal.client_id where client.source = 'Demonstração de portfólio'),
  'calcula valores positivos para todas as propostas');
select ok((select count(*) >= 13 from public.proposal_events event join public.proposals proposal on proposal.id = event.proposal_id join public.clients client on client.id = proposal.client_id where client.source = 'Demonstração de portfólio'),
  'gatilhos registram o histórico comercial');
select is((select count(*) from public.projects where notes = 'Demonstração de portfólio'), 4::bigint,
  'cria quatro projetos');
select is((select count(*) from public.projects where notes = 'Demonstração de portfólio' and proposal_id is not null), 2::bigint,
  'vincula dois projetos a propostas aprovadas');
select ok((select bool_and(proposal_snapshot is not null and contracted_amount > 0) from public.projects where notes = 'Demonstração de portfólio' and proposal_id is not null),
  'preserva snapshot e valor das propostas contratadas');
select is((select count(*) from public.project_stages stage join public.projects project on project.id = stage.project_id where project.notes = 'Demonstração de portfólio' and stage.archived_at is null), 16::bigint,
  'cria quatro etapas por projeto');
select is((select count(*) from public.project_tasks task join public.projects project on project.id = task.project_id where project.notes = 'Demonstração de portfólio'), 24::bigint,
  'cria vinte e quatro tarefas');
select results_eq(
  $$select task.status, count(*)::bigint from public.project_tasks task
    join public.projects project on project.id = task.project_id
    where project.notes = 'Demonstração de portfólio'
    group by task.status order by task.status$$,
  $$values ('blocked'::text, 2::bigint), ('done'::text, 8::bigint),
    ('in_progress'::text, 4::bigint), ('todo'::text, 10::bigint)$$,
  'distribui tarefas em estados demonstrativos');
select results_eq(
  $$select progress_percent, count(*)::bigint from public.project_progress progress
    join public.projects project on project.id = progress.project_id
    where project.notes = 'Demonstração de portfólio'
    group by progress_percent order by progress_percent$$,
  $$values (0, 1::bigint), (33, 1::bigint), (50, 2::bigint)$$,
  'calcula progresso pelos estados reais das tarefas');
select is((select count(*) from public.projects where notes = 'Demonstração de portfólio' and status = 'in_progress'), 1::bigint,
  'mantém um projeto em andamento');
select is((select count(*) from public.projects where notes = 'Demonstração de portfólio' and status in ('paused', 'awaiting_client')), 2::bigint,
  'mantém dois projetos que exigem atenção');
select is((select count(*) from public.projects where notes = 'Demonstração de portfólio' and expected_end_date < current_date and status not in ('completed','cancelled')), 1::bigint,
  'mantém um projeto atrasado para o Dashboard');
select ok((select count(*) >= 55 from public.project_events event join public.projects project on project.id = event.project_id where project.notes = 'Demonstração de portfólio'),
  'RPCs registram histórico de projetos, etapas e tarefas');
select is((select count(*) from public.clients where organization_id = '2a000000-0000-4000-8000-000000000001' and source = 'Demonstração de portfólio'), 0::bigint,
  'não cria registros em outra organização');
select ok(not exists(
  select 1 from public.proposals proposal join public.clients client on client.id = proposal.client_id
  where proposal.organization_id <> client.organization_id
), 'mantém a organização consistente entre propostas e clientes');
select ok(not exists(
  select 1 from public.project_tasks task join public.project_stages stage on stage.id = task.project_stage_id
  where task.organization_id <> stage.organization_id or task.project_id <> stage.project_id
), 'mantém tarefas vinculadas às etapas corretas');

select lives_ok(
  $$select pg_temp.seed_rode_creative_demo_portfolio(
    (select id from public.organizations where slug = 'rode-creative-demo'),
    '1a000000-0000-4000-8000-000000000001',
    '1a000000-0000-4000-8000-000000000002'
  )$$,
  'permite reexecução idempotente');
select is((select count(*) from public.clients where source = 'Demonstração de portfólio'), 12::bigint,
  'reexecução não duplica clientes');

set local role authenticated;
select set_config('request.jwt.claim.sub', '1a000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"1a000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.clients where source = 'Demonstração de portfólio'), 12::bigint,
  'viewer lê todos os clientes da organização Demo');
select is((select count(*) from public.projects where notes = 'Demonstração de portfólio'), 4::bigint,
  'viewer lê projetos e indicadores');
select throws_ok(
  $$insert into public.clients (organization_id, name)
    select id, 'Escrita indevida' from public.organizations where slug = 'rode-creative-demo'$$,
  '42501', null, 'viewer não insere clientes');
select throws_ok(
  $$select public.create_manual_project(
    (select id from public.organizations where slug = 'rode-creative-demo'),
    (select id from public.clients where source = 'Demonstração de portfólio' limit 1),
    'Projeto indevido', null, null, current_date, current_date + 1, 1
  )$$,
  '42501', 'project access denied', 'viewer não cria projetos por RPC mutável');
reset role;

select * from finish();
rollback;
