# Acesso temporário de visitantes à Demo

## Estado desta etapa

A migration `202612160013_temporary_demo_viewer_access.sql` instala somente a infraestrutura de autorização. Ela não habilita o recurso, não contém IDs da Demo, não cria usuários e não agenda tarefas. A interface de entrada pública está implementada, mas não é renderizada enquanto sua feature flag estiver desligada ou a configuração pública estiver incompleta.

O acesso público continuará indisponível até que uma etapa posterior:

1. aplique e revise a migration exclusivamente no projeto autorizado;
2. configure a organização e a identidade operacional no banco Demo;
3. habilite Anonymous Sign-In e CAPTCHA no Supabase Demo;
4. configure as variáveis públicas no build da Hostinger;
5. ative explicitamente a configuração privada e a feature flag.

## Modelo de autorização

`organization_members.access_expires_at` é opcional:

- `NULL`: membership permanente, com o comportamento anterior preservado;
- data futura: membership temporário, permitido somente para `role = 'viewer'`;
- data vencida: nenhuma leitura organizacional, inclusive pelo Storage.

O helper `private.can_view_org` mantém as validações anteriores e, para memberships temporários, exige adicionalmente:

- prazo ainda vigente;
- usuário ainda marcado como anônimo em `auth.users`;
- configuração privada habilitada;
- kill switch desligado;
- organização igual à organização configurada.

Como as políticas `SELECT` das tabelas de negócio e a política privada do bucket `proposal-documents` usam `private.can_view_org`, a expiração vale para todos esses recursos sem criar uma segunda matriz de permissões.

## Configuração privada

`private.demo_viewer_access_config` é uma tabela singleton sem grants para `anon` ou `authenticated`. A migration cria uma única linha com:

- `enabled = false`;
- `emergency_disabled = true`;
- `organization_id = NULL`;
- `operational_user_id = NULL`;
- duração padrão de quatro horas;
- carência de limpeza padrão de vinte horas.

O recurso permanece inerte em qualquer ambiente onde essa configuração não seja deliberadamente preenchida e ativada.

## RPC pública restrita

`public.claim_demo_viewer_access()`:

- não recebe parâmetros;
- deriva a identidade de `auth.uid()`;
- consulta `auth.users.is_anonymous` diretamente;
- rejeita usuários permanentes;
- usa somente a organização definida na configuração privada;
- exige que a identidade operacional seja owner/admin permanente e ativo da mesma organização;
- insere exclusivamente membership `viewer`, `active` e temporário;
- usa a constraint única `(organization_id, user_id)` e `ON CONFLICT DO NOTHING`;
- retorna o membership existente sem renovar o prazo em reexecuções;
- rejeita conflitos com memberships permanentes, outros papéis ou vínculos expirados.

A execução foi revogada de `public` e `anon` e concedida somente a `authenticated`. A função usa `SECURITY DEFINER`, `search_path` vazio e nomes qualificados.

## Kill switch

Existem duas formas complementares de interrupção:

- `enabled = false`: desabilita o recurso;
- `emergency_disabled = true`: explicita uma interrupção emergencial.

Ambas impedem novos claims e invalidam imediatamente a leitura de memberships temporários já emitidos. Memberships permanentes com `access_expires_at IS NULL` não são afetados.

## Limpeza

`private.cleanup_expired_demo_anonymous_users()` não é exposta à aplicação e não é agendada pela migration.

Ela remove somente usuários que atendem simultaneamente a todos os requisitos:

- continuam com `auth.users.is_anonymous = true`;
- possuem membership `viewer` temporário e expirado na organização configurada;
- ultrapassaram a carência configurada;
- não possuem nenhum outro membership.

Usuários permanentes, owner/admin/member, viewers permanentes e anônimos associados a outra organização são preservados. A exclusão do usuário anônimo remove profile e membership por `ON DELETE CASCADE`. Como viewers não podem criar dados ou arquivos, eles não se tornam autores ou proprietários de conteúdo de negócio.

### Agendamento futuro no Supabase

Depois de validar a disponibilidade do `pg_cron` no plano do projeto Demo, uma operação administrativa poderá agendar uma chamada semelhante a:

```sql
select cron.schedule(
  'cleanup-expired-demo-visitors',
  '15 * * * *',
  $$select private.cleanup_expired_demo_anonymous_users();$$
);
```

Esse comando é apenas um exemplo operacional e não foi incluído nem executado. Antes de agendar, deve-se verificar o nome do job, o destino do projeto, a extensão instalada e a política de retenção desejada.

### Alternativa futura na Hostinger

Se não houver `pg_cron`, a Hostinger poderá executar periodicamente um script administrativo server-only. Nesse modelo:

- a chave secreta deve existir somente no ambiente do servidor;
- a rota não pode ser pública;
- a rotina deve chamar uma operação administrativa delimitada;
- logs não podem conter tokens ou strings de conexão;
- o job deve validar o Project Ref Demo antes de agir.

A opção de banco é preferível por não introduzir chave administrativa na aplicação web.

## Ativação futura exclusiva da Demo

Os valores abaixo são parâmetros operacionais conhecidos, não segredos. Eles não são ativados pela migration.

Antes de qualquer escrita remota, confirmar explicitamente:

- Project Ref: `grsfwsovrjcyxhjpgzcl`;
- organização: `637d5909-ec54-4353-a7d8-8f05a90f4288`;
- identidade operacional: UUID permanente de um owner/admin autorizado da mesma organização;
- Anonymous Sign-In habilitado apenas na Demo;
- manual linking desabilitado;
- CAPTCHA configurado;
- limites de Auth revisados.

Uma ativação futura, após autorização específica, deverá usar uma transação e validar os objetos antes do update:

```sql
begin;

-- Confirmar previamente projeto, organização e usuário operacional.
update private.demo_viewer_access_config
set organization_id = '<DEMO_ORGANIZATION_ID>'::uuid,
    operational_user_id = '<PERMANENT_OWNER_OR_ADMIN_ID>'::uuid,
    membership_duration = interval '4 hours',
    cleanup_grace_period = interval '20 hours',
    enabled = true,
    emergency_disabled = false,
    updated_at = now()
where singleton;

commit;
```

Nunca usar `service_role`, secret key, senha ou token como valor dessa configuração.

## Integração futura com Hostinger Web Apps

A aplicação Node.js 22 deverá receber somente:

- `NEXT_PUBLIC_SUPABASE_URL=https://grsfwsovrjcyxhjpgzcl.supabase.co`;
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` da Demo;
- site key pública do provedor CAPTCHA;
- `NEXT_PUBLIC_DEMO_ACCESS_ENABLED=true` para exibir o botão.

Não é necessária chave administrativa para o fluxo de entrada. A implementação em `src/features/auth`:

1. obter token CAPTCHA;
2. chamar `signInAnonymously({ options: { captchaToken } })`;
3. chamar `claim_demo_viewer_access()`;
4. fazer logout compensatório se a RPC falhar;
5. redirecionar para `/dashboard` somente após sucesso.

O deployment deverá falhar de forma segura se a URL Supabase não corresponder exatamente ao projeto Demo.

## Desligamento emergencial futuro

Em uma emergência, a primeira operação é definir `emergency_disabled = true`. Isso bloqueia leituras temporárias vigentes sem afetar o owner ou memberships permanentes. Em seguida:

1. desabilitar Anonymous Sign-In no Supabase Demo;
2. investigar logs e volume de identidades;
3. executar a limpeza administrativa revisada;
4. reativar somente após identificar a causa.

## Limitações

- A migration não configura CAPTCHA ou Auth; isso depende do painel/Management API do Supabase Demo.
- A limpeza não reduz MAUs já contabilizados no ciclo.
- Sem agendamento, contas expiradas permanecem armazenadas, embora percam acesso pelo RLS.
- Concorrência é serializada pela constraint única; os testes exercitam reexecução e invariantes, mas não simulam carga distribuída.
- Variáveis `NEXT_PUBLIC_*` são fixadas no momento do build; alterações na Hostinger exigem novo build/deploy.
- A interface permanece oculta até que Supabase Auth, CAPTCHA, banco e feature flag sejam ativados de forma coordenada.
