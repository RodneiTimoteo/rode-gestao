-- Bootstrap operacional exclusivo da demonstração.
-- Organização: RODE Creative Studio (rode-creative-demo)
-- Segmento/finalidade: soluções digitais e tecnologia; demonstração de portfólio.
-- O schema de organizations não possui colunas de segmento ou descrição, portanto
-- esses atributos são documentais e não são persistidos em colunas inventadas.
--
-- Uso futuro em PowerShell, somente após validar novamente o Project Ref da
-- Demo. Configure a conexão por variáveis PG* seguras e permita que psql peça
-- a senha; não coloque connection string ou senha no histórico do shell:
--   psql -X -v ON_ERROR_STOP=1 `
--     -v expected_project_ref=grsfwsovrjcyxhjpgzcl `
--     -v owner_user_id=<UUID_AUTH_OWNER> `
--     -v viewer_user_id=<UUID_AUTH_VIEWER> `
--     -f supabase/bootstrap/bootstrap_rode_creative_demo.sql
--
-- Não use service_role no navegador e não registre a conexão ou credenciais.

\set ON_ERROR_STOP on

\if :{?expected_project_ref}
\else
  \echo 'ERRO: informe expected_project_ref.'
  \quit 3
\endif

\if :{?owner_user_id}
\else
  \echo 'ERRO: informe owner_user_id obtido de auth.users.'
  \quit 3
\endif

\if :{?viewer_user_id}
\else
  \echo 'ERRO: informe viewer_user_id obtido de auth.users.'
  \quit 3
\endif

begin;

set local lock_timeout = '5s';
set local statement_timeout = '60s';
set constraints all deferred;

create temporary table bootstrap_rode_creative_demo_parameters (
  expected_project_ref text not null,
  owner_user_id uuid not null,
  viewer_user_id uuid not null
) on commit drop;

insert into bootstrap_rode_creative_demo_parameters (
  expected_project_ref, owner_user_id, viewer_user_id
)
values (
  :'expected_project_ref', :'owner_user_id'::uuid, :'viewer_user_id'::uuid
);

do $guard$
begin
  if (select expected_project_ref from bootstrap_rode_creative_demo_parameters)
    <> 'grsfwsovrjcyxhjpgzcl' then
    raise exception using
      errcode = '22023',
      message = 'Project Ref não autorizado para este bootstrap';
  end if;
end;
$guard$;

\ir ../tests/database/support/bootstrap_rode_creative_demo.function.sql.inc

select pg_temp.bootstrap_rode_creative_demo(owner_user_id, viewer_user_id)
  as organization_id
from bootstrap_rode_creative_demo_parameters;

commit;

