-- Seed operacional dos dados fictícios de portfólio da RODE Creative Studio.
--
-- Uso futuro, somente após autorização explícita para o projeto Demo e após
-- validar a conexão por um canal seguro (nenhuma senha deve ser registrada):
--   psql -X -v ON_ERROR_STOP=1 `
--     -v expected_project_ref=grsfwsovrjcyxhjpgzcl `
--     -v organization_id=<UUID_ORGANIZATION_DEMO> `
--     -v owner_user_id=<UUID_AUTH_OWNER> `
--     -v viewer_user_id=<UUID_AUTH_VIEWER> `
--     -f supabase/bootstrap/seed_rode_creative_demo_portfolio.sql
--
-- O arquivo valida o Project Ref e a identidade completa da organização antes
-- de escrever. A implementação é transacional, não apaga dados e não instala
-- funções administrativas permanentes.

\set ON_ERROR_STOP on

\if :{?expected_project_ref}
\else
  \echo 'ERRO: informe expected_project_ref.'
  \quit 3
\endif

\if :{?organization_id}
\else
  \echo 'ERRO: informe organization_id.'
  \quit 3
\endif

\if :{?owner_user_id}
\else
  \echo 'ERRO: informe owner_user_id.'
  \quit 3
\endif

\if :{?viewer_user_id}
\else
  \echo 'ERRO: informe viewer_user_id.'
  \quit 3
\endif

begin;

set local lock_timeout = '5s';
set local statement_timeout = '120s';
set constraints all deferred;

create temporary table portfolio_seed_parameters (
  expected_project_ref text not null,
  organization_id uuid not null,
  owner_user_id uuid not null,
  viewer_user_id uuid not null
) on commit drop;

insert into portfolio_seed_parameters
values (
  :'expected_project_ref', :'organization_id'::uuid,
  :'owner_user_id'::uuid, :'viewer_user_id'::uuid
);

do $guard$
begin
  if (select expected_project_ref from portfolio_seed_parameters)
    <> 'grsfwsovrjcyxhjpgzcl' then
    raise exception using
      errcode = '22023',
      message = 'Project Ref não autorizado para este seed';
  end if;

  if (select organization_id from portfolio_seed_parameters)
    <> '637d5909-ec54-4353-a7d8-8f05a90f4288'::uuid then
    raise exception using
      errcode = '22023',
      message = 'Organization ID não autorizado para este seed';
  end if;

  if (select owner_user_id from portfolio_seed_parameters)
    <> '4ce971fa-d3f4-4754-9ecf-3cc044508709'::uuid
    or (select viewer_user_id from portfolio_seed_parameters)
    <> 'ecd2c1be-4be7-4fde-a78a-6f1e78032328'::uuid then
    raise exception using
      errcode = '22023',
      message = 'identidades Auth não autorizadas para este seed';
  end if;
end;
$guard$;

\ir ../tests/database/support/seed_rode_creative_demo_portfolio.function.sql.inc

select pg_temp.seed_rode_creative_demo_portfolio(
  organization_id, owner_user_id, viewer_user_id
) as seed_summary
from portfolio_seed_parameters;

commit;
