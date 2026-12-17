import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  consumeAuthCaptchaToken,
  type PasswordAuthClient,
  requestPasswordResetCaptcha,
  signInWithPasswordCaptcha,
} from "./auth-captcha.ts";
import { getFriendlyAuthError } from "../../lib/auth/messages.ts";

describe("CAPTCHA nos fluxos tradicionais de autenticação", () => {
  it("preserva ambientes sem proteção CAPTCHA", () => {
    const tokenStore = { current: "" };
    assert.deepEqual(consumeAuthCaptchaToken(false, tokenStore), { ok: true });
  });

  it("bloqueia operação protegida sem token válido", () => {
    assert.deepEqual(consumeAuthCaptchaToken(true, { current: "   " }), { ok: false });
  });

  it("normaliza e consome cada token uma única vez", () => {
    const tokenStore = { current: " captcha-token " };
    assert.deepEqual(consumeAuthCaptchaToken(true, tokenStore), {
      ok: true,
      options: { captchaToken: "captcha-token" },
    });
    assert.equal(tokenStore.current, "");
    assert.deepEqual(consumeAuthCaptchaToken(true, tokenStore), { ok: false });
  });

  it("traduz falhas do provedor sem expor detalhes", () => {
    const error = Object.assign(new Error("provider rejected challenge"), { code: "captcha_failed" });
    assert.equal(
      getFriendlyAuthError(error),
      "A verificação de segurança expirou ou é inválida. Tente novamente.",
    );
  });

  it("envia CAPTCHA no login Demo e omite options nos demais ambientes", async () => {
    const calls: unknown[] = [];
    const client = createPasswordAuthClient(calls);

    await signInWithPasswordCaptcha(client, "admin@example.test", "secret", {
      captchaToken: "login-token",
    });
    await signInWithPasswordCaptcha(client, "admin@example.test", "secret");

    assert.deepEqual(calls, [
      ["login", {
        email: "admin@example.test",
        password: "secret",
        options: { captchaToken: "login-token" },
      }],
      ["login", { email: "admin@example.test", password: "secret" }],
    ]);
  });

  it("envia token próprio na solicitação de recuperação", async () => {
    const calls: unknown[] = [];
    const client = createPasswordAuthClient(calls);

    await requestPasswordResetCaptcha(
      client,
      "admin@example.test",
      "https://demo.example.test/auth/callback",
      { captchaToken: "recovery-token" },
    );

    assert.deepEqual(calls, [["recovery", "admin@example.test", {
      redirectTo: "https://demo.example.test/auth/callback",
      captchaToken: "recovery-token",
    }]]);
  });
});

function createPasswordAuthClient(calls: unknown[]): PasswordAuthClient {
  return {
    auth: {
      async signInWithPassword(credentials) {
        calls.push(["login", credentials]);
        return { error: null };
      },
      async resetPasswordForEmail(email, options) {
        calls.push(["recovery", email, options]);
        return { error: null };
      },
    },
  };
}

describe("integração CAPTCHA dos formulários", () => {
  it("envia token no login e na recuperação apenas quando configurado", async () => {
    const root = process.cwd();
    const login = await readFile(join(root, "src/features/auth/components/login-form.tsx"), "utf8");
    const recovery = await readFile(join(root, "src/features/auth/components/recovery-request-form.tsx"), "utf8");

    assert.match(login, /signInWithPasswordCaptcha/);
    assert.match(login, /captcha\.options/);
    assert.match(recovery, /requestPasswordResetCaptcha/);
    assert.match(recovery, /captcha\.options/);
    assert.match(login, /captchaRef\.current\?\.reset\(\)/);
    assert.match(recovery, /captchaRef\.current\?\.reset\(\)/);
  });

  it("reutiliza o widget e mantém o fluxo anônimo existente", async () => {
    const root = process.cwd();
    const loginPage = await readFile(join(root, "src/app/(auth)/login/page.tsx"), "utf8");
    const recoveryPage = await readFile(join(root, "src/app/(auth)/recuperar-senha/page.tsx"), "utf8");
    const anonymousFlow = await readFile(join(root, "src/features/auth/demo-access.ts"), "utf8");

    assert.match(loginPage, /captchaSiteKey=\{demoAuthentication\.captcha\.enabled/);
    assert.match(recoveryPage, /captchaSiteKey=\{demoAuthentication\.captcha\.enabled/);
    assert.match(loginPage, /demoAuthentication\.access\.enabled/);
    assert.match(anonymousFlow, /signInAnonymously/);
    assert.match(anonymousFlow, /claim_demo_viewer_access/);
  });

  it("inicializa todas as instâncias que compartilham o script Turnstile", async () => {
    const widget = await readFile(
      join(process.cwd(), "src/features/auth/components/turnstile-widget.tsx"),
      "utf8",
    );

    assert.match(widget, /onLoad=\{announceScriptReady\}/);
    assert.match(widget, /onReady=\{announceScriptReady\}/);
    assert.match(widget, /TURNSTILE_READY_EVENT/);
    assert.match(widget, /onTimeout/);
    assert.match(widget, /Verificação de segurança concluída/);
    assert.doesNotMatch(widget, /console\.(?:log|info|debug)/);
  });
});
