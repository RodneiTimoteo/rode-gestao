import type { Metadata } from "next";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { DemoAccessPanel } from "@/features/auth/components/demo-access-panel";
import { LoginForm } from "@/features/auth/components/login-form";
import { getDemoAuthenticationConfiguration } from "@/features/auth/demo-access";
import { sanitizeNextPath } from "@/lib/auth/paths";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; message?: string; error?: string }> }) {
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);
  const demoAuthentication = getDemoAuthenticationConfiguration();
  const message = params.message === "senha_atualizada" ? "Senha atualizada. Entre novamente com sua nova senha." : undefined;
  const error = params.error === "link_invalido" ? "O link é inválido ou expirou. Solicite uma nova recuperação de senha." : undefined;
  return <><AuthHeading title="Bem-vindo de volta" description={demoAuthentication.access.enabled ? "Explore a demonstração ou entre com seu acesso administrativo." : "Entre com as credenciais fornecidas pelo administrador da RODE."} />{demoAuthentication.access.enabled && <><DemoAccessPanel nextPath={nextPath} turnstileSiteKey={demoAuthentication.access.turnstileSiteKey} /><div className="my-6 flex items-center gap-3" role="separator" aria-label="Acesso administrativo"><span className="h-px flex-1 bg-line" /><span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-subtle">Acesso administrativo</span><span className="h-px flex-1 bg-line" /></div></>}<LoginForm nextPath={nextPath} initialMessage={message} initialError={error} captchaSiteKey={demoAuthentication.captcha.enabled ? demoAuthentication.captcha.turnstileSiteKey : undefined} /></>;
}
