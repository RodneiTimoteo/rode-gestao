# Autenticação da demonstração

O acesso público e a proteção CAPTCHA são recursos separados, exclusivos do projeto Supabase Demo `grsfwsovrjcyxhjpgzcl`.

## Variáveis públicas

| Variável | Função |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Deve ser exatamente `https://grsfwsovrjcyxhjpgzcl.supabase.co` para habilitar recursos da Demo. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública do projeto Supabase correspondente. |
| `NEXT_PUBLIC_DEMO_CAPTCHA_ENABLED` | Exibe e exige Turnstile no login por senha e na recuperação. |
| `NEXT_PUBLIC_DEMO_ACCESS_ENABLED` | Exibe o painel de acesso público anônimo. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Site key pública configurada no Supabase Auth e no Cloudflare Turnstile. |

Variáveis `NEXT_PUBLIC_` são incorporadas pelo Next.js durante o build. Alterações na Hostinger exigem um novo build e uma nova publicação para surtirem efeito.

## Matriz de comportamento

| CAPTCHA | Acesso público | Login e recuperação | Painel “Explorar demonstração” |
| --- | --- | --- | --- |
| `false` | `false` | Sem Turnstile | Oculto |
| `true` | `false` | Com Turnstile | Oculto |
| `true` | `true` | Com Turnstile | Visível e protegido por Turnstile |
| `false` | `true` | Sem Turnstile | Bloqueado e oculto |

Uma URL diferente da URL exata da Demo ou uma site key vazia desabilita com segurança toda função exclusiva solicitada para a Demo. O fluxo anônimo sempre envia um token CAPTCHA ao `signInAnonymously()` antes de chamar `claim_demo_viewer_access()` para uma nova identidade.

## Ativação segura

1. Confirme no Supabase Demo que o Turnstile está configurado e que a proteção CAPTCHA está habilitada.
2. Configure na Hostinger a URL e a chave pública do Supabase Demo e a site key pública do Turnstile.
3. Ative `NEXT_PUBLIC_DEMO_CAPTCHA_ENABLED=true` mantendo `NEXT_PUBLIC_DEMO_ACCESS_ENABLED=false`.
4. Gere um novo build e homologue login por senha e recuperação.
5. Ative `NEXT_PUBLIC_DEMO_ACCESS_ENABLED=true`, gere outro build e homologue o acesso anônimo e o logout.

Não coloque a secret key do Turnstile nem uma chave `service_role` em variáveis `NEXT_PUBLIC_`. As flags controlam a interface e o envio do CAPTCHA, mas não substituem as proteções do Supabase Auth, a configuração privada/kill switch da Demo, RLS ou autorização das RPCs.
