import type { Metadata } from "next";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { RecoveryRequestForm } from "@/features/auth/components/recovery-request-form";
import { getDemoAccessConfiguration } from "@/features/auth/demo-access";

export const metadata: Metadata = { title: "Recuperar senha" };
export default function RecoveryPage() {
  const demoAccess = getDemoAccessConfiguration();
  return <><AuthHeading title="Recuperar senha" description="Informe seu e-mail. Se houver uma conta, enviaremos as instruções de recuperação." /><RecoveryRequestForm captchaSiteKey={demoAccess.enabled ? demoAccess.turnstileSiteKey : undefined} /></>;
}
