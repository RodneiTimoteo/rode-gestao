-- Implementação compartilhada pelo runner operacional e pelo teste pgTAP.
-- A função existe apenas em pg_temp durante a sessão.

create or replace function pg_temp.seed_rode_creative_demo_portfolio(
  target_organization_id uuid,
  target_owner_user_id uuid,
  target_viewer_user_id uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $seed$
declare
  seed_marker constant text := 'Demonstração de portfólio';
  seed_version constant text := 'portfolio-demo-v1';
  marked_clients integer;
  saved_proposal_id uuid;
  saved_proposal_option_id uuid;
  saved_project_id uuid;
  saved_stage_id uuid;
  saved_task_id uuid;
  saved_project_result jsonb;
  row_data record;
begin
  if target_organization_id is null
     or target_owner_user_id is null
     or target_viewer_user_id is null then
    raise exception using errcode = '22023',
      message = 'organization, owner and viewer UUIDs are required';
  end if;

  if not exists (
    select 1 from public.organizations organization
    where organization.id = target_organization_id
      and organization.name = 'RODE Creative Studio'
      and organization.legal_name = 'RODE Creative Studio'
      and organization.slug = 'rode-creative-demo'
      and organization.status = 'active'
  ) then
    raise exception using errcode = 'P0001',
      message = 'target organization identity was not validated';
  end if;

  if not exists (
    select 1 from public.organization_members membership
    where membership.organization_id = target_organization_id
      and membership.user_id = target_owner_user_id
      and membership.role = 'owner'
      and membership.status = 'active'
  ) then
    raise exception using errcode = 'P0001',
      message = 'active demo owner membership was not validated';
  end if;

  if not exists (
    select 1 from public.organization_members membership
    where membership.organization_id = target_organization_id
      and membership.user_id = target_viewer_user_id
      and membership.role = 'viewer'
      and membership.status = 'active'
  ) then
    raise exception using errcode = 'P0001',
      message = 'active demo viewer membership was not validated';
  end if;

  if (select count(*) from public.pipeline_stages stage
      where stage.organization_id = target_organization_id
        and stage.is_active
        and stage.key in ('new_lead', 'qualification', 'proposal',
                          'negotiation', 'won', 'lost')) <> 6 then
    raise exception using errcode = 'P0001',
      message = 'canonical demo pipeline was not validated';
  end if;

  select count(*)::integer into marked_clients
  from public.clients client
  where client.organization_id = target_organization_id
    and client.source = seed_marker;

  if marked_clients > 0 then
    if marked_clients <> 12
       or (select count(*) from public.services service
           where service.organization_id = target_organization_id
             and service.name in ('Site institucional', 'Landing page',
               'Comércio eletrônico', 'Automação de atendimento',
               'Integração de sistemas', 'Consultoria digital')) <> 6
       or (select count(*) from public.opportunities opportunity
           join public.clients client
             on client.organization_id = opportunity.organization_id
            and client.id = opportunity.client_id
           where opportunity.organization_id = target_organization_id
             and client.source = seed_marker) <> 10
       or (select count(*) from public.proposals proposal
           join public.clients client
             on client.organization_id = proposal.organization_id
            and client.id = proposal.client_id
           where proposal.organization_id = target_organization_id
             and client.source = seed_marker) <> 6
       or (select count(*) from public.projects project
           where project.organization_id = target_organization_id
             and project.notes = seed_marker) <> 4
       or (select count(*) from public.project_stages stage
           join public.projects project
             on project.organization_id = stage.organization_id
            and project.id = stage.project_id
           where project.organization_id = target_organization_id
             and project.notes = seed_marker
             and stage.archived_at is null) <> 16
       or (select count(*) from public.project_tasks task
           join public.projects project
             on project.organization_id = task.organization_id
            and project.id = task.project_id
           where project.organization_id = target_organization_id
             and project.notes = seed_marker) <> 24
       or (select count(*) from public.client_activities activity
           join public.clients client
             on client.organization_id = activity.organization_id
            and client.id = activity.client_id
           where activity.organization_id = target_organization_id
             and client.source = seed_marker) <> 12 then
      raise exception using errcode = 'P0001',
        message = 'portfolio seed is partial or conflicts with the expected version';
    end if;

    return jsonb_build_object(
      'version', seed_version, 'status', 'already_applied',
      'clients', 12, 'opportunities', 10, 'proposals', 6,
      'projects', 4, 'stages', 16, 'tasks', 24
    );
  end if;

  if exists (
    select 1 from public.services service
    where service.organization_id = target_organization_id
      and service.name in ('Site institucional', 'Landing page',
        'Comércio eletrônico', 'Automação de atendimento',
        'Integração de sistemas', 'Consultoria digital')
    union all
    select 1 from public.projects project
    where project.organization_id = target_organization_id
      and project.notes = seed_marker
    union all
    select 1 from public.clients client
    where client.organization_id = target_organization_id
      and client.email in (
        'contato@aurora-cafe.example', 'contato@estudio-nimbo.example',
        'contato@verdejar.example', 'contato@atlas-educacao.example',
        'contato@horizonte-solar.example', 'contato@lume-arquitetura.example',
        'contato@ponto-norte.example', 'contato@cora-bem-estar.example',
        'contato@oficina-orbita.example', 'contato@mare-alta.example',
        'contato@prisma-contabil.example', 'contato@vertice-labs.example'
      )
  ) then
    raise exception using errcode = 'P0001',
      message = 'portfolio seed markers conflict with existing data';
  end if;

  perform set_config('request.jwt.claim.sub', target_owner_user_id::text, true);
  perform set_config(
    'request.jwt.claims',
    jsonb_build_object('sub', target_owner_user_id, 'role', 'authenticated')::text,
    true
  );

  insert into public.services (
    organization_id, name, description, category, billing_type,
    reference_price, created_by
  ) values
    (target_organization_id, 'Site institucional',
      'Presença digital responsiva, acessível e orientada a conversão.',
      'Web', 'fixed', 18000, target_owner_user_id),
    (target_organization_id, 'Landing page',
      'Página de campanha com mensuração e otimização de conversão.',
      'Web', 'fixed', 6500, target_owner_user_id),
    (target_organization_id, 'Comércio eletrônico',
      'Loja virtual integrada a catálogo, pagamentos e operação.',
      'E-commerce', 'fixed', 32000, target_owner_user_id),
    (target_organization_id, 'Automação de atendimento',
      'Fluxos de triagem e atendimento conectados aos canais digitais.',
      'Automação', 'fixed', 12000, target_owner_user_id),
    (target_organization_id, 'Integração de sistemas',
      'Integrações seguras entre plataformas e dados operacionais.',
      'Integração', 'fixed', 24000, target_owner_user_id),
    (target_organization_id, 'Consultoria digital',
      'Diagnóstico e plano de evolução de processos e canais digitais.',
      'Estratégia', 'hourly', 450, target_owner_user_id);

  insert into public.clients (
    organization_id, kind, name, legal_name, responsible_name, contact_name,
    email, segment, city, state, source, notes, status, assigned_to, created_by
  ) values
    (target_organization_id, 'company', 'Aurora Café & Co.', 'Aurora Café Comércio Fictício',
      'Equipe Aurora', 'Núcleo Digital Aurora', 'contato@aurora-cafe.example',
      'Alimentação', 'Campinas', 'SP', seed_marker, 'Empresa fictícia para demonstração.', 'active', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Estúdio Nimbo', 'Estúdio Nimbo Design Fictício',
      'Equipe Nimbo', 'Núcleo de Marca Nimbo', 'contato@estudio-nimbo.example',
      'Design', 'Curitiba', 'PR', seed_marker, 'Empresa fictícia para demonstração.', 'active', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Verdejar Mercado', 'Verdejar Mercado Fictício',
      'Equipe Verdejar', 'Núcleo de E-commerce Verdejar', 'contato@verdejar.example',
      'Varejo sustentável', 'Florianópolis', 'SC', seed_marker, 'Empresa fictícia para demonstração.', 'active', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Atlas Educação', 'Atlas Educação Fictícia',
      'Equipe Atlas', 'Núcleo de Operações Atlas', 'contato@atlas-educacao.example',
      'Educação', 'Belo Horizonte', 'MG', seed_marker, 'Empresa fictícia para demonstração.', 'active', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Horizonte Solar', 'Horizonte Solar Fictícia',
      'Equipe Horizonte', 'Núcleo de Tecnologia Horizonte', 'contato@horizonte-solar.example',
      'Energia', 'Recife', 'PE', seed_marker, 'Empresa fictícia para demonstração.', 'active', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Lume Arquitetura', 'Lume Arquitetura Fictícia',
      'Equipe Lume', 'Núcleo de Projetos Lume', 'contato@lume-arquitetura.example',
      'Arquitetura', 'São Paulo', 'SP', seed_marker, 'Empresa fictícia para demonstração.', 'active', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Ponto Norte Logística', 'Ponto Norte Logística Fictícia',
      'Equipe Ponto Norte', 'Núcleo Operacional Ponto Norte', 'contato@ponto-norte.example',
      'Logística', 'Goiânia', 'GO', seed_marker, 'Empresa fictícia para demonstração.', 'active', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Cora Bem-Estar', 'Cora Bem-Estar Fictícia',
      'Equipe Cora', 'Núcleo de Experiência Cora', 'contato@cora-bem-estar.example',
      'Bem-estar', 'Salvador', 'BA', seed_marker, 'Empresa fictícia para demonstração.', 'active', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Oficina Órbita', 'Oficina Órbita Fictícia',
      'Equipe Órbita', 'Núcleo Comercial Órbita', 'contato@oficina-orbita.example',
      'Mobilidade', 'Porto Alegre', 'RS', seed_marker, 'Empresa fictícia para demonstração.', 'lead', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Maré Alta Turismo', 'Maré Alta Turismo Fictícia',
      'Equipe Maré Alta', 'Núcleo Digital Maré Alta', 'contato@mare-alta.example',
      'Turismo', 'Natal', 'RN', seed_marker, 'Empresa fictícia para demonstração.', 'lead', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Prisma Contábil', 'Prisma Contábil Fictícia',
      'Equipe Prisma', 'Núcleo de Relacionamento Prisma', 'contato@prisma-contabil.example',
      'Serviços profissionais', 'Ribeirão Preto', 'SP', seed_marker, 'Empresa fictícia para demonstração.', 'lead', target_owner_user_id, target_owner_user_id),
    (target_organization_id, 'company', 'Vértice Labs', 'Vértice Labs Tecnologia Fictícia',
      'Equipe Vértice', 'Núcleo de Produto Vértice', 'contato@vertice-labs.example',
      'Tecnologia', 'Fortaleza', 'CE', seed_marker, 'Empresa fictícia para demonstração.', 'lead', target_owner_user_id, target_owner_user_id);

  insert into public.opportunities (
    organization_id, client_id, pipeline_stage_id, owner_user_id, title,
    service_interest, estimated_value, expected_close_date, lost_reason,
    notes, created_by
  )
  select target_organization_id, client.id, stage.id, target_owner_user_id,
    data.title, data.service_interest, data.estimated_value,
    current_date + data.close_offset, data.lost_reason, seed_marker,
    target_owner_user_id
  from (values
    ('Aurora Café & Co.', 'won', 'Novo site da marca', 'Site institucional', 18000::numeric, -45, null::text),
    ('Verdejar Mercado', 'won', 'Loja virtual sustentável', 'Comércio eletrônico', 36000::numeric, -30, null::text),
    ('Estúdio Nimbo', 'negotiation', 'Campanha Coleção Horizonte', 'Landing page', 9000::numeric, 12, null::text),
    ('Atlas Educação', 'proposal', 'Triagem automatizada de matrículas', 'Automação de atendimento', 14000::numeric, 18, null::text),
    ('Horizonte Solar', 'qualification', 'Integração comercial e operacional', 'Integração de sistemas', 25000::numeric, 30, null::text),
    ('Lume Arquitetura', 'lost', 'Diagnóstico de presença digital', 'Consultoria digital', 7500::numeric, -10, 'Prioridade interna adiada no cenário fictício'),
    ('Ponto Norte Logística', 'new_lead', 'Portal institucional de operações', 'Site institucional', 21000::numeric, 45, null::text),
    ('Cora Bem-Estar', 'qualification', 'Jornada digital de atendimento', 'Automação de atendimento', 13000::numeric, 25, null::text),
    ('Oficina Órbita', 'new_lead', 'Landing page de agendamento', 'Landing page', 6800::numeric, 38, null::text),
    ('Maré Alta Turismo', 'proposal', 'Portal de experiências locais', 'Site institucional', 19500::numeric, 20, null::text)
  ) as data(client_name, stage_key, title, service_interest, estimated_value, close_offset, lost_reason)
  join public.clients client
    on client.organization_id = target_organization_id
   and client.name = data.client_name
  join public.pipeline_stages stage
    on stage.organization_id = target_organization_id
   and stage.key = data.stage_key;

  insert into public.client_activities (
    organization_id, client_id, opportunity_id, activity_type,
    description, author_user_id, occurred_at
  )
  select target_organization_id, client.id, opportunity.id,
    case (row_number() over (order by client.name) % 4)
      when 0 then 'meeting' when 1 then 'email'
      when 2 then 'call' else 'note' end,
    case when opportunity.id is null
      then 'Contato inicial registrado para o cenário demonstrativo.'
      else 'Interação comercial fictícia vinculada à oportunidade.' end,
    target_owner_user_id,
    statement_timestamp() - ((row_number() over (order by client.name))::text || ' days')::interval
  from public.clients client
  left join public.opportunities opportunity
    on opportunity.organization_id = client.organization_id
   and opportunity.client_id = client.id
  where client.organization_id = target_organization_id
    and client.source = seed_marker;

  -- Proposta 1: simples, aprovada e usada para criar um projeto.
  select public.save_proposal_draft(
    target_organization_id, null, client.id, opportunity.id,
    'Site institucional Aurora', current_date + 30, '40% na entrada e 60% na publicação',
    '8 semanas', seed_marker, 'Escopo demonstrativo sem validade comercial.',
    jsonb_build_array(jsonb_build_object(
      'service_id', service.id, 'service_name', service.name,
      'description', 'Estratégia, design, desenvolvimento e publicação.',
      'quantity', 1, 'unit_price', 18000, 'discount_amount', 0
    ))
  ) into saved_proposal_id
  from public.clients client
  join public.opportunities opportunity on opportunity.organization_id = client.organization_id and opportunity.client_id = client.id
  join public.services service on service.organization_id = client.organization_id and service.name = 'Site institucional'
  where client.organization_id = target_organization_id and client.name = 'Aurora Café & Co.';
  update public.proposals set status = 'sent' where id = saved_proposal_id;
  perform public.approve_proposal(saved_proposal_id);

  -- Proposta 2: alternativas comerciais, com a opção Escala aprovada.
  select public.save_proposal_options_draft(
    target_organization_id, null, client.id, opportunity.id,
    'Comércio eletrônico Verdejar', current_date + 30,
    '30% na entrada, 40% na homologação e 30% na publicação',
    '12 semanas', seed_marker, 'Escopo demonstrativo sem validade comercial.',
    '[]'::jsonb,
    jsonb_build_array(
      jsonb_build_object('name', 'Essencial', 'description', 'Operação inicial enxuta',
        'items', jsonb_build_array(jsonb_build_object(
          'service_id', service.id, 'service_name', service.name,
          'description', 'Catálogo, checkout e integrações essenciais.',
          'quantity', 1, 'unit_price', 32000, 'discount_amount', 0))),
      jsonb_build_object('name', 'Escala', 'description', 'Operação preparada para crescimento',
        'items', jsonb_build_array(jsonb_build_object(
          'service_id', service.id, 'service_name', service.name,
          'description', 'E-commerce, automações e painel operacional.',
          'quantity', 1, 'unit_price', 36000, 'discount_amount', 0)))
    )
  ) into saved_proposal_id
  from public.clients client
  join public.opportunities opportunity on opportunity.organization_id = client.organization_id and opportunity.client_id = client.id
  join public.services service on service.organization_id = client.organization_id and service.name = 'Comércio eletrônico'
  where client.organization_id = target_organization_id and client.name = 'Verdejar Mercado';
  update public.proposals set status = 'sent' where id = saved_proposal_id;
  select option_row.id into saved_proposal_option_id
  from public.proposal_options option_row
  where option_row.organization_id = target_organization_id
    and option_row.proposal_id = saved_proposal_id and option_row.name = 'Escala';
  perform public.approve_proposal_option(saved_proposal_id, saved_proposal_option_id);

  -- Propostas 3 a 6: negociação, enviada, rascunho e rejeitada.
  for row_data in
    select client.id as client_id, opportunity.id as opportunity_id,
      service.id as service_id, service.name as service_name, data.*
    from (values
      ('Estúdio Nimbo', 'Landing page para campanha Nimbo', 'Landing page', 9000::numeric, 'negotiating'),
      ('Atlas Educação', 'Automação de matrículas Atlas', 'Automação de atendimento', 14000::numeric, 'sent'),
      ('Horizonte Solar', 'Integração operacional Horizonte', 'Integração de sistemas', 25000::numeric, 'draft'),
      ('Lume Arquitetura', 'Consultoria digital Lume', 'Consultoria digital', 7500::numeric, 'rejected')
    ) as data(client_name, title, wanted_service, amount, final_status)
    join public.clients client on client.organization_id = target_organization_id and client.name = data.client_name
    join public.opportunities opportunity on opportunity.organization_id = client.organization_id and opportunity.client_id = client.id
    join public.services service on service.organization_id = client.organization_id and service.name = data.wanted_service
  loop
    saved_proposal_id := public.save_proposal_draft(
      target_organization_id, null, row_data.client_id, row_data.opportunity_id,
      row_data.title, current_date + 30, 'Condições conforme cronograma',
      'Prazo definido após kickoff', seed_marker,
      'Escopo demonstrativo sem validade comercial.',
      jsonb_build_array(jsonb_build_object(
        'service_id', row_data.service_id, 'service_name', row_data.service_name,
        'description', 'Serviço fictício configurado para demonstração.',
        'quantity', 1, 'unit_price', row_data.amount, 'discount_amount', 0
      ))
    );
    if row_data.final_status <> 'draft' then
      update public.proposals set status = 'sent' where id = saved_proposal_id;
    end if;
    if row_data.final_status = 'negotiating' then
      update public.proposals set status = 'negotiating' where id = saved_proposal_id;
    elsif row_data.final_status = 'rejected' then
      update public.proposals
      set status = 'rejected', rejection_reason = 'Momento de investimento adiado no cenário fictício'
      where id = saved_proposal_id;
    end if;
  end loop;

  create temporary table if not exists portfolio_seed_projects (
    project_seq integer primary key, project_id uuid not null
  ) on commit drop;
  truncate pg_temp.portfolio_seed_projects;

  select public.create_project_from_proposal(
    target_organization_id, proposal.id, 'Experiência digital Aurora',
    'Projeto fictício do novo site institucional.', target_owner_user_id,
    current_date - 35, current_date + 25
  ) into saved_project_result
  from public.proposals proposal
  where proposal.organization_id = target_organization_id and proposal.title = 'Site institucional Aurora';
  saved_project_id := (saved_project_result ->> 'project_id')::uuid;
  update public.projects set notes = seed_marker where id = saved_project_id;
  insert into pg_temp.portfolio_seed_projects values (1, saved_project_id);

  select public.create_project_from_proposal(
    target_organization_id, proposal.id, 'Loja Verdejar em escala',
    'Projeto fictício de comércio eletrônico integrado.', target_owner_user_id,
    current_date - 60, current_date - 5
  ) into saved_project_result
  from public.proposals proposal
  where proposal.organization_id = target_organization_id and proposal.title = 'Comércio eletrônico Verdejar';
  saved_project_id := (saved_project_result ->> 'project_id')::uuid;
  update public.projects set notes = seed_marker where id = saved_project_id;
  insert into pg_temp.portfolio_seed_projects values (2, saved_project_id);

  select public.create_manual_project(
    target_organization_id, client.id, 'Atendimento inteligente Atlas',
    'Projeto fictício de automação e triagem de matrículas.', target_owner_user_id,
    current_date - 20, current_date + 35, 14000
  ) into saved_project_id
  from public.clients client
  where client.organization_id = target_organization_id and client.name = 'Atlas Educação';
  update public.projects set notes = seed_marker where id = saved_project_id;
  insert into pg_temp.portfolio_seed_projects values (3, saved_project_id);

  select public.create_manual_project(
    target_organization_id, client.id, 'Integração Horizonte 360',
    'Projeto fictício de integração entre CRM e operação.', target_owner_user_id,
    current_date + 5, current_date + 65, 25000
  ) into saved_project_id
  from public.clients client
  where client.organization_id = target_organization_id and client.name = 'Horizonte Solar';
  update public.projects set notes = seed_marker where id = saved_project_id;
  insert into pg_temp.portfolio_seed_projects values (4, saved_project_id);

  create temporary table if not exists portfolio_seed_stages (
    project_seq integer, stage_seq integer, stage_id uuid not null,
    name text not null, description text not null,
    planned_start date, planned_end date,
    primary key (project_seq, stage_seq)
  ) on commit drop;
  truncate pg_temp.portfolio_seed_stages;

  for row_data in
    select * from (values
      (1,1,'Descoberta e conteúdo','Objetivos, público e inventário de conteúdo.',-35,-25),
      (1,2,'Design da experiência','Arquitetura e interface do site.',-24,-8),
      (1,3,'Desenvolvimento','Implementação responsiva e acessível.',-7,15),
      (1,4,'Publicação e evolução','Homologação, publicação e acompanhamento.',16,25),
      (2,1,'Arquitetura da operação','Catálogo, logística e jornada de compra.',-60,-48),
      (2,2,'Experiência de compra','Interface e conteúdo do comércio eletrônico.',-47,-25),
      (2,3,'Integrações e pagamentos','Conexões operacionais e meios de pagamento.',-24,-10),
      (2,4,'Homologação e lançamento','Testes finais e entrada em produção.',-9,-5),
      (3,1,'Mapeamento do atendimento','Levantamento dos fluxos atuais.',-20,-14),
      (3,2,'Desenho da automação','Regras, mensagens e encaminhamentos.',-13,2),
      (3,3,'Implementação dos fluxos','Configuração e integração dos canais.',3,25),
      (3,4,'Treinamento e melhoria','Capacitação e acompanhamento dos indicadores.',26,35),
      (4,1,'Diagnóstico de integrações','Mapeamento de sistemas e contratos de dados.',5,15),
      (4,2,'Contrato de dados','Modelagem e validação das interfaces.',16,30),
      (4,3,'Implementação segura','Construção, observabilidade e testes.',31,55),
      (4,4,'Entrada em operação','Homologação e transição assistida.',56,65)
    ) as spec(project_seq, stage_seq, name, description, start_offset, end_offset)
    order by project_seq, stage_seq
  loop
    select mapping.project_id into saved_project_id
    from pg_temp.portfolio_seed_projects mapping
    where mapping.project_seq = row_data.project_seq;
    saved_stage_id := public.create_project_stage(
      saved_project_id, row_data.name, row_data.description, target_owner_user_id,
      current_date + row_data.start_offset, current_date + row_data.end_offset
    );
    insert into pg_temp.portfolio_seed_stages values (
      row_data.project_seq, row_data.stage_seq, saved_stage_id,
      row_data.name, row_data.description,
      current_date + row_data.start_offset, current_date + row_data.end_offset
    );
  end loop;

  create temporary table if not exists portfolio_seed_tasks (
    project_seq integer, stage_seq integer, task_seq integer,
    title text, priority text, due_offset integer, desired_status text,
    primary key (project_seq, task_seq)
  ) on commit drop;
  truncate pg_temp.portfolio_seed_tasks;
  insert into pg_temp.portfolio_seed_tasks values
    (1,1,1,'Consolidar briefing e objetivos','high',-30,'done'),
    (1,1,2,'Organizar inventário de conteúdo','medium',-26,'done'),
    (1,2,3,'Validar arquitetura de informação','high',-12,'done'),
    (1,2,4,'Aprovar direção visual','high',-8,'in_progress'),
    (1,3,5,'Implementar páginas prioritárias','high',10,'in_progress'),
    (1,4,6,'Preparar checklist de publicação','medium',22,'todo'),
    (2,1,1,'Mapear catálogo e variações','high',-52,'done'),
    (2,1,2,'Definir regras de frete','medium',-48,'done'),
    (2,2,3,'Prototipar jornada de compra','high',-28,'done'),
    (2,2,4,'Revisar conteúdo de produtos','medium',-20,'blocked'),
    (2,3,5,'Homologar integração de pagamentos','urgent',-8,'in_progress'),
    (2,4,6,'Executar ensaio de lançamento','high',-5,'todo'),
    (3,1,1,'Entrevistar equipe de matrículas','medium',-17,'done'),
    (3,1,2,'Catalogar dúvidas recorrentes','medium',-14,'done'),
    (3,2,3,'Desenhar fluxo de triagem','high',0,'in_progress'),
    (3,2,4,'Validar mensagens automáticas','medium',2,'todo'),
    (3,3,5,'Configurar encaminhamento humano','high',18,'blocked'),
    (3,4,6,'Preparar material de treinamento','medium',30,'todo'),
    (4,1,1,'Inventariar sistemas de origem','high',10,'todo'),
    (4,1,2,'Documentar requisitos de segurança','urgent',14,'todo'),
    (4,2,3,'Definir contrato da API','high',24,'todo'),
    (4,2,4,'Validar política de retentativas','medium',29,'todo'),
    (4,3,5,'Implementar trilha de observabilidade','high',48,'todo'),
    (4,4,6,'Planejar transição assistida','medium',60,'todo');

  for row_data in
    select task_spec.*, stage.stage_id
    from pg_temp.portfolio_seed_tasks task_spec
    join pg_temp.portfolio_seed_stages stage
      on stage.project_seq = task_spec.project_seq
     and stage.stage_seq = task_spec.stage_seq
    order by task_spec.project_seq, task_spec.task_seq
  loop
    saved_task_id := public.create_project_task(
      row_data.stage_id, row_data.title,
      'Tarefa fictícia criada pelo seed de portfólio.',
      row_data.priority, target_owner_user_id,
      current_date + row_data.due_offset
    );
    if row_data.desired_status = 'done' then
      perform public.complete_project_task(saved_task_id);
    elsif row_data.desired_status in ('in_progress', 'blocked') then
      perform public.change_project_task_status(saved_task_id, row_data.desired_status);
    end if;
  end loop;

  -- Atualiza as etapas usando a RPC, preservando o histórico legítimo.
  for row_data in
    select stage.*,
      case
        when stage.stage_seq = 1 and stage.project_seq <= 3 then 'completed'
        when stage.stage_seq = 2 and stage.project_seq <= 3 then 'in_progress'
        when stage.stage_seq = 1 and stage.project_seq = 4 then 'in_progress'
        else 'pending'
      end as desired_status
    from pg_temp.portfolio_seed_stages stage
    order by stage.project_seq, stage.stage_seq
  loop
    if row_data.desired_status in ('in_progress', 'completed') then
      perform public.update_project_stage(
        row_data.stage_id, row_data.name, row_data.description, 'in_progress',
        target_owner_user_id, row_data.planned_start, row_data.planned_end
      );
    end if;
    if row_data.desired_status = 'completed' then
      perform public.update_project_stage(
        row_data.stage_id, row_data.name, row_data.description, 'completed',
        target_owner_user_id, row_data.planned_start, row_data.planned_end
      );
    end if;
  end loop;

  select mapping.project_id into saved_project_id from pg_temp.portfolio_seed_projects mapping where mapping.project_seq = 1;
  perform public.change_project_status(saved_project_id, 'in_progress', null);
  select mapping.project_id into saved_project_id from pg_temp.portfolio_seed_projects mapping where mapping.project_seq = 2;
  perform public.change_project_status(saved_project_id, 'in_progress', null);
  perform public.change_project_status(saved_project_id, 'awaiting_client', 'Aguardando conteúdo final do catálogo fictício');
  select mapping.project_id into saved_project_id from pg_temp.portfolio_seed_projects mapping where mapping.project_seq = 3;
  perform public.change_project_status(saved_project_id, 'in_progress', null);
  perform public.change_project_status(saved_project_id, 'paused', 'Validação interna do fluxo fictício');

  return jsonb_build_object(
    'version', seed_version, 'status', 'created',
    'services', 6, 'clients', 12, 'activities', 12,
    'opportunities', 10, 'proposals', 6,
    'projects', 4, 'stages', 16, 'tasks', 24
  );
end;
$seed$;
