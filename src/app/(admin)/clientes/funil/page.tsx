import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { moveOpportunityAction } from "@/features/crm/actions";
import { CrmNavigation } from "@/features/crm/components/crm-navigation";
import { KanbanBoard } from "@/features/crm/components/kanban-board";
import { NoOrganizationState } from "@/features/crm/components/no-organization-state";
import { getCrmContext } from "@/features/crm/server/context";
import { getCrmMembers, getKanbanOpportunities, getPipelineStages } from "@/features/crm/server/queries";

export const metadata: Metadata = { title: "Funil comercial" };

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const context = await getCrmContext();
  if (context.status !== "ready") return <NoOrganizationState />;
  const params = await searchParams;
  const rawView = Array.isArray(params.view) ? params.view[0] : params.view;
  const view = rawView === "list" ? "list" : "board";
  const [members, stages] = await Promise.all([
    getCrmMembers(context.supabase, context.organization.id, context.user),
    getPipelineStages(context.supabase, context.organization.id),
  ]);
  const opportunities = await getKanbanOpportunities(context.supabase, context.organization.id, members);
  const readOnly = context.organization.role === "viewer";
  return (
    <>
      <PageHeader eyebrow={`CRM · ${context.organization.name}`} title="Funil comercial" description="Acompanhe as oportunidades pelas etapas configuradas no banco." actions={readOnly ? undefined : <Link href="/clientes" className="inline-flex h-11 w-fit shrink-0 items-center gap-2 rounded-xl border border-line/80 bg-surface/85 px-4 text-sm font-semibold text-muted shadow-[var(--shadow-sm)] backdrop-blur-xl transition-colors hover:border-brand/35 hover:bg-soft hover:text-brand"><Icon name="plus" className="size-4" /> Criar pelo cliente</Link>} />
      <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><CrmNavigation active="pipeline" /><div className="glass-panel flex w-fit rounded-2xl p-1.5"><Link href="/clientes/funil" aria-current={view === "board" ? "page" : undefined} className={`flex min-h-10 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold outline-none transition-[background-color,color,transform] duration-200 focus-visible:ring-4 focus-visible:ring-brand-soft ${view === "board" ? "bg-brand text-on-brand shadow-[var(--shadow-sm)]" : "text-muted hover:-translate-y-px hover:bg-soft hover:text-strong"}`}><Icon name="columns" className="size-4" /> Kanban</Link><Link href="/clientes/funil?view=list" aria-current={view === "list" ? "page" : undefined} className={`flex min-h-10 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold outline-none transition-[background-color,color,transform] duration-200 focus-visible:ring-4 focus-visible:ring-brand-soft ${view === "list" ? "bg-brand text-on-brand shadow-[var(--shadow-sm)]" : "text-muted hover:-translate-y-px hover:bg-soft hover:text-strong"}`}><Icon name="list" className="size-4" /> Lista</Link></div></div>
      <KanbanBoard opportunities={opportunities} stages={stages} moveAction={moveOpportunityAction} view={view} readOnly={readOnly} />
    </>
  );
}
