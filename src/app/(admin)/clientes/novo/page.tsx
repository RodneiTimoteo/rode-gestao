import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { createClientAction } from "@/features/crm/actions";
import { ClientForm } from "@/features/crm/components/client-form";
import { NoOrganizationState } from "@/features/crm/components/no-organization-state";
import { getCrmContext } from "@/features/crm/server/context";
import { getCrmMembers } from "@/features/crm/server/queries";

export const metadata: Metadata = { title: "Novo cliente" };

export default async function NewClientPage() {
  const context = await getCrmContext();
  if (context.status !== "ready") return <NoOrganizationState />;
  if (context.organization.role === "viewer") redirect("/clientes");
  const members = await getCrmMembers(context.supabase, context.organization.id, context.user);
  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/clientes" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand"><Icon name="arrowLeft" className="size-4" /> Voltar para clientes</Link>
      <PageHeader eyebrow="Cadastro rápido" title="Novo cliente" description="Somente nome, tipo e status são obrigatórios. Complete os demais dados quando fizer sentido." />
      <ClientForm action={createClientAction} members={members} cancelHref="/clientes" />
    </div>
  );
}
