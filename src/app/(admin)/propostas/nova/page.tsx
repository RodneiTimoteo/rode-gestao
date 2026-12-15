import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { NoOrganizationState } from "@/features/crm/components/no-organization-state";
import { getCrmContext } from "@/features/crm/server/context";
import { saveProposalAction, saveProposalOptionsAction } from "@/features/proposals/actions";
import { ProposalForm } from "@/features/proposals/components/proposal-form";
import { getProposalFormOptions } from "@/features/proposals/server/queries";

export const metadata: Metadata = { title: "Nova proposta" };
export default async function NewProposalPage({ searchParams }: { searchParams: Promise<{ clientId?: string | string[] }> }) {
  const context = await getCrmContext(); if (context.status !== "ready") return <NoOrganizationState />;
  if (context.organization.role === "viewer") redirect("/propostas");
  const options = await getProposalFormOptions(context.supabase, context.organization.id); const query = await searchParams; const clientId = Array.isArray(query.clientId) ? query.clientId[0] : query.clientId;
  return <><Link href="/propostas" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand"><Icon name="arrowLeft" className="size-4" /> Voltar para propostas</Link><PageHeader eyebrow="Comercial" title="Nova proposta" description="Crie um rascunho simples ou apresente alternativas comerciais independentes." /><ProposalForm simpleAction={saveProposalAction.bind(null, null)} optionsAction={saveProposalOptionsAction.bind(null, null)} {...options} initialClientId={options.clients.some((client) => client.id === clientId) ? clientId : undefined} cancelHref="/propostas" /></>;
}

