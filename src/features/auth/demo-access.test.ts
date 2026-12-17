import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  DEMO_SUPABASE_URL,
  type DemoAccessClient,
  resolveDemoAuthenticationConfiguration,
  startDemoAccess,
} from "./demo-access.ts";
import {
  getDemoVerificationPresentation,
  isDemoAccessButtonDisabled,
} from "./demo-access-panel-state.ts";
import { sanitizeNextPath } from "../../lib/auth/paths.ts";

type MockOptions = {
  session?: "anonymous" | "permanent" | "invalid" | null;
  signInError?: boolean;
  rpcError?: boolean;
  rpcData?: unknown;
};

function createMockClient(options: MockOptions = {}) {
  const calls: string[] = [];
  const session = options.session ?? null;
  const validGrant = [{
    granted_organization_id: "637d5909-ec54-4353-a7d8-8f05a90f4288",
    granted_role: "viewer",
    expires_at: "2026-12-16T16:00:00.000Z",
  }];

  const client: DemoAccessClient = {
    auth: {
      async getSession() {
        calls.push("getSession");
        return {
          data: {
            session: session ? { user: { is_anonymous: session === "anonymous" } } : null,
          },
          error: null,
        };
      },
      async getUser() {
        calls.push("getUser");
        if (session === "invalid") {
          return { data: { user: null }, error: new Error("invalid session") };
        }
        return {
          data: { user: { is_anonymous: session === "anonymous" } },
          error: null,
        };
      },
      async signInAnonymously(credentials) {
        calls.push(`signInAnonymously:${credentials.options.captchaToken}`);
        return options.signInError
          ? { data: { user: null }, error: new Error("auth failed") }
          : { data: { user: { is_anonymous: true } }, error: null };
      },
      async signOut({ scope }) {
        calls.push(`signOut:${scope}`);
        return { data: null, error: null };
      },
    },
    async rpc(functionName) {
      calls.push(`rpc:${functionName}`);
      return {
        data: options.rpcData === undefined ? validGrant : options.rpcData,
        error: options.rpcError ? new Error("rpc failed") : null,
      };
    },
  };

  return { client, calls };
}

describe("configuração do acesso público à Demo", () => {
  it("mantém CAPTCHA e acesso público desabilitados por padrão", () => {
    assert.deepEqual(resolveDemoAuthenticationConfiguration({
      supabaseUrl: DEMO_SUPABASE_URL,
      turnstileSiteKey: "site-key",
    }), {
      captcha: { enabled: false, reason: "flag_disabled" },
      access: { enabled: false, reason: "flag_disabled" },
    });
  });

  it("protege apenas os fluxos tradicionais quando somente o CAPTCHA está ativo", () => {
    assert.deepEqual(resolveDemoAuthenticationConfiguration({
      captchaEnabled: "true",
      accessEnabled: "false",
      supabaseUrl: DEMO_SUPABASE_URL,
      turnstileSiteKey: "site-key",
    }), {
      captcha: { enabled: true, turnstileSiteKey: "site-key" },
      access: { enabled: false, reason: "flag_disabled" },
    });
  });

  it("habilita CAPTCHA e acesso público somente quando ambos estão ativos", () => {
    assert.deepEqual(resolveDemoAuthenticationConfiguration({
      captchaEnabled: "true",
      accessEnabled: "true",
      supabaseUrl: DEMO_SUPABASE_URL,
      turnstileSiteKey: "  public-site-key  ",
    }), {
      captcha: { enabled: true, turnstileSiteKey: "public-site-key" },
      access: { enabled: true, turnstileSiteKey: "public-site-key" },
    });
  });

  it("falha de forma segura quando o acesso público é solicitado sem CAPTCHA", () => {
    assert.deepEqual(resolveDemoAuthenticationConfiguration({
      captchaEnabled: "false",
      accessEnabled: "true",
      supabaseUrl: DEMO_SUPABASE_URL,
      turnstileSiteKey: "site-key",
    }), {
      captcha: { enabled: false, reason: "flag_disabled" },
      access: { enabled: false, reason: "captcha_disabled" },
    });
  });

  it("bloqueia todas as funções exclusivas quando a URL não é exatamente a Demo", () => {
    for (const supabaseUrl of [
      "https://nfyruijcvzgyszrfgvck.supabase.co",
      "https://arzlwrqqhcposnuxajmm.supabase.co",
      `${DEMO_SUPABASE_URL}/`,
    ]) {
      assert.deepEqual(resolveDemoAuthenticationConfiguration({
        captchaEnabled: "true",
        accessEnabled: "true",
        supabaseUrl,
        turnstileSiteKey: "site-key",
      }), {
        captcha: { enabled: false, reason: "supabase_url_mismatch" },
        access: { enabled: false, reason: "supabase_url_mismatch" },
      });
    }
  });

  it("bloqueia ambas as funções quando a site key está ausente", () => {
    assert.deepEqual(resolveDemoAuthenticationConfiguration({
      captchaEnabled: "true",
      accessEnabled: "true",
      supabaseUrl: DEMO_SUPABASE_URL,
      turnstileSiteKey: "   ",
    }), {
      captcha: { enabled: false, reason: "turnstile_site_key_missing" },
      access: { enabled: false, reason: "turnstile_site_key_missing" },
    });
  });
});

describe("concessão de acesso anônimo", () => {
  it("não cria identidade quando o CAPTCHA está ausente ou expirado", async () => {
    const { client, calls } = createMockClient();
    assert.equal(await startDemoAccess(client, "   "), "captcha_missing");
    assert.deepEqual(calls, ["getSession"]);
  });

  it("trata falha de autenticação sem tentar a RPC", async () => {
    const { client, calls } = createMockClient({ signInError: true });
    assert.equal(await startDemoAccess(client, "captcha-token"), "authentication_failed");
    assert.deepEqual(calls, ["getSession", "signInAnonymously:captcha-token"]);
  });

  it("faz logout compensatório quando a RPC falha", async () => {
    const { client, calls } = createMockClient({ rpcError: true });
    assert.equal(await startDemoAccess(client, "captcha-token"), "grant_failed");
    assert.deepEqual(calls, [
      "getSession",
      "signInAnonymously:captcha-token",
      "rpc:claim_demo_viewer_access",
      "signOut:local",
    ]);
  });

  it("rejeita resposta inesperada da RPC e encerra a sessão", async () => {
    const { client, calls } = createMockClient({ rpcData: [] });
    assert.equal(await startDemoAccess(client, "captcha-token"), "grant_failed");
    assert.equal(calls.at(-1), "signOut:local");
  });

  it("autentica anonimamente e chama a RPC sem organização ou papel", async () => {
    const { client, calls } = createMockClient();
    assert.equal(await startDemoAccess(client, " captcha-token "), "granted");
    assert.deepEqual(calls, [
      "getSession",
      "signInAnonymously:captcha-token",
      "rpc:claim_demo_viewer_access",
    ]);
  });

  it("reutiliza sessão anônima válida sem criar outra identidade", async () => {
    const { client, calls } = createMockClient({ session: "anonymous" });
    assert.equal(await startDemoAccess(client, ""), "granted");
    assert.deepEqual(calls, ["getSession", "getUser", "rpc:claim_demo_viewer_access"]);
  });

  it("preserva sessão administrativa existente sem executar a RPC", async () => {
    const { client, calls } = createMockClient({ session: "permanent" });
    assert.equal(await startDemoAccess(client, ""), "existing_permanent_session");
    assert.deepEqual(calls, ["getSession", "getUser"]);
  });

  it("descarta sessão inválida antes de criar uma identidade nova", async () => {
    const { client, calls } = createMockClient({ session: "invalid" });
    assert.equal(await startDemoAccess(client, "captcha-token"), "granted");
    assert.deepEqual(calls, [
      "getSession",
      "getUser",
      "signOut:local",
      "signInAnonymously:captcha-token",
      "rpc:claim_demo_viewer_access",
    ]);
  });
});

describe("experiência da verificação no acesso público", () => {
  it("mantém o botão bloqueado enquanto a verificação está em andamento", () => {
    assert.deepEqual(getDemoVerificationPresentation("pending"), {
      kind: "pending",
      message: "Verificação de segurança em andamento...",
      retryable: false,
    });
    assert.equal(isDemoAccessButtonDisabled("pending", false), true);
  });

  it("habilita o botão somente após receber token válido", () => {
    assert.deepEqual(getDemoVerificationPresentation("verified"), {
      kind: "success",
      message: "Verificação de segurança concluída.",
      retryable: false,
    });
    assert.equal(isDemoAccessButtonDisabled("verified", false), false);
    assert.equal(isDemoAccessButtonDisabled("verified", true), true);
  });

  it("bloqueia o botão e oferece nova tentativa após expiração, timeout ou erro", () => {
    for (const state of ["expired", "timeout", "error"] as const) {
      const presentation = getDemoVerificationPresentation(state);
      assert.equal(presentation.kind, "error");
      assert.equal(presentation.retryable, true);
      assert.equal(isDemoAccessButtonDisabled(state, false), true);
    }
  });
});

describe("integração da página de login", () => {
  it("mantém redirecionamentos internos seguros", () => {
    assert.equal(sanitizeNextPath("/projetos"), "/projetos");
    assert.equal(sanitizeNextPath("https://evil.test"), "/dashboard");
    assert.equal(sanitizeNextPath("//evil.test"), "/dashboard");
  });

  it("preserva o login administrativo e os requisitos de acessibilidade", async () => {
    const root = process.cwd();
    const page = await readFile(join(root, "src/app/(auth)/login/page.tsx"), "utf8");
    const panel = await readFile(join(root, "src/features/auth/components/demo-access-panel.tsx"), "utf8");
    const turnstile = await readFile(join(root, "src/features/auth/components/turnstile-widget.tsx"), "utf8");

    assert.match(page, /<LoginForm/);
    assert.match(page, /demoAuthentication\.access\.enabled &&/);
    assert.match(panel, /Explorar demonstração/);
    assert.match(panel, /aria-live="polite"/);
    assert.match(panel, /aria-busy=\{pending\}/);
    assert.match(panel, /disabled=\{buttonDisabled\}/);
    assert.match(panel, /showVerificationStatus=\{false\}/);
    assert.match(panel, /Tentar novamente/);
    assert.match(panel, /resetStarted \? "pending" : "error"/);
    assert.match(panel, /type="button"/);
    assert.match(panel, /sm:p-5/);
    assert.match(turnstile, /onExpired/);
    assert.match(turnstile, /Verificação de segurança da demonstração/);
  });

  it("não referencia credenciais administrativas no código cliente", async () => {
    const root = process.cwd();
    const sources = await Promise.all([
      "src/features/auth/demo-access.ts",
      "src/features/auth/components/demo-access-panel.tsx",
      "src/features/auth/components/turnstile-widget.tsx",
    ].map((path) => readFile(join(root, path), "utf8")));

    const clientSource = sources.join("\n");
    assert.doesNotMatch(clientSource, /service_role|SUPABASE_SECRET|TURNSTILE_SECRET/i);
    assert.match(clientSource, /NEXT_PUBLIC_TURNSTILE_SITE_KEY/);
  });
});
