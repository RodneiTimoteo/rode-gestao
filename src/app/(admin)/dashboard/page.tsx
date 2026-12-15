import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { NoOrganizationState } from "@/features/crm/components/no-organization-state";
import { getCrmContext } from "@/features/crm/server/context";
import { MetricCard } from "@/features/dashboard/components/metric-card";
import { ProjectsChart } from "@/features/dashboard/components/projects-chart";
import { ProposalOverview } from "@/features/dashboard/components/proposal-overview";
import { RecentActivity } from "@/features/dashboard/components/recent-activity";
import { TasksList } from "@/features/dashboard/components/tasks-list";
import { getDashboardData } from "@/features/dashboard/server/queries";
import type { Metric } from "@/features/dashboard/types";
import { formatCurrency } from "@/features/proposals/format";

export const metadata: Metadata = { title: "Dashboard" };

function firstName(user: { email?: string; user_metadata?: Record<string, unknown> }) {
  const metadataName = user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.user_metadata?.display_name;
  const name = typeof metadataName === "string" && metadataName.trim() ? metadataName.trim() : user.email?.split("@")[0] ?? "equipe RODE";
  return name.split(/\s+/)[0];
}

export default async function DashboardPage() {
  const context = await getCrmContext();
  if (context.status !== "ready") return <NoOrganizationState />;
  const data = await getDashboardData(context.supabase, context.organization.id);
  const readOnly = context.organization.role === "viewer";
  const metrics: Metric[] = [
    { label: "Clientes ativos", value: String(data.activeClients), detail: `${data.leads} ${data.leads === 1 ? "lead em prospecção" : "leads em prospecção"}`, icon: "users", href: "/clientes", tone: "brand" },
    { label: "Oportunidades abertas", value: String(data.openOpportunities), detail: "Negociações ativas no funil comercial", icon: "columns", href: "/clientes/funil", tone: "neutral" },
    { label: "Projetos em andamento", value: String(data.activeProjects), detail: `${data.projectsAttention} em atenção · ${data.overdueProjects} em atraso`, icon: "projects", href: "/projetos", tone: data.overdueProjects > 0 ? "warning" : "positive" },
    { label: "Propostas em negociação", value: String(data.proposals.active), detail: `${data.proposals.approved} ${data.proposals.approved === 1 ? "proposta aprovada" : "propostas aprovadas"}`, icon: "file", href: "/propostas", tone: "brand" },
    { label: "Valor aprovado", value: formatCurrency(data.proposals.approvedValue), detail: "Total comercial das propostas aprovadas", icon: "chart", href: "/propostas?status=approved", tone: "positive" },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="glass-executive relative overflow-hidden rounded-[26px] p-4 sm:p-5">
        <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-brand/55 to-transparent" aria-hidden="true" />
        <div className="relative grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-brand/20 bg-brand-soft/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-brand shadow-[inset_0_1px_0_var(--glass-highlight)]">
              <Icon name="sparkles" className="size-3.5 shrink-0" /> <span className="truncate">Visão executiva · {context.organization.name}</span>
            </div>
            <h1 className="mt-3 max-w-3xl text-[1.65rem] font-semibold leading-[1.08] tracking-[-0.045em] text-strong sm:text-[2rem]">Olá, {firstName(context.user)}. O essencial da operação, sem ruído.</h1>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-muted sm:text-sm">Dados reais de clientes, propostas e projetos para orientar o próximo movimento.</p>
          </div>
          {!readOnly && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Link href="/clientes/novo" className="inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-line bg-elevated/75 px-3 text-xs font-semibold text-muted shadow-[var(--shadow-sm)] transition-[transform,border-color,color,background-color] duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:bg-elevated hover:text-brand"><Icon name="plus" className="size-3.5" /> Novo cliente</Link>
            <Link href="/propostas/nova" className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-brand px-3 text-xs font-semibold text-on-brand shadow-[var(--shadow-sm)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-brand-strong hover:shadow-[var(--shadow-md)]"><Icon name="file" className="size-3.5" /> Nova proposta</Link>
            <Link href="/projetos/novo" className="col-span-2 inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-line bg-elevated/75 px-3 text-xs font-semibold text-muted shadow-[var(--shadow-sm)] transition-[transform,border-color,color,background-color] duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:bg-elevated hover:text-brand sm:col-span-1"><Icon name="projects" className="size-3.5" /> Novo projeto</Link>
          </div>}
        </div>
      </section>

      <section aria-label="Indicadores principais" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}
      </section>

      <section aria-label="Indicadores de portfólio e propostas" className="grid items-start gap-4 lg:grid-cols-2">
        <ProposalOverview summary={data.proposals} />
        <ProjectsChart items={data.projectStatuses} />
      </section>

      <section aria-label="Atividades operacionais" className="grid items-start gap-4 lg:grid-cols-2">
        <TasksList tasks={data.tasks} />
        <RecentActivity items={data.recentActivity} />
      </section>
    </div>
  );
}
