import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { NoOrganizationState } from "@/features/crm/components/no-organization-state";
import { getCrmContext } from "@/features/crm/server/context";
import { projectStatuses } from "@/features/projects/constants";
import { ProjectList } from "@/features/projects/components/project-list";
import { getProjectIndicators, getProjects } from "@/features/projects/server/queries";
import type { ProjectFilters, ProjectStatus } from "@/features/projects/types";

export const metadata: Metadata = { title: "Projetos" };

function first(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const context = await getCrmContext();
  if (context.status !== "ready") return <NoOrganizationState />;
  const params = await searchParams;
  const rawStatus = first(params.status);
  const rawPage = Number(first(params.page) ?? "1");
  const filters: ProjectFilters = {
    query: (first(params.q) ?? "").trim().slice(0, 80),
    status: rawStatus && projectStatuses.includes(rawStatus as ProjectStatus) ? rawStatus as ProjectStatus : "all",
    page: Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1,
  };
  const [result, indicators] = await Promise.all([
    getProjects(context.supabase, context.organization.id, filters, context.user),
    getProjectIndicators(context.supabase, context.organization.id),
  ]);
  const cards = [
    ["Total", indicators.total, "Portfólio cadastrado"],
    ["Em andamento", indicators.active, "Execução ativa"],
    ["Atenção", indicators.attention, "Pausados ou com cliente"],
    ["Em atraso", indicators.overdue, "Prazo atual vencido"],
  ];
  const readOnly = context.organization.role === "viewer";
  return <>
    <PageHeader eyebrow="Gestão de projetos" title="Projetos" description="Acompanhe responsáveis, situações e prazos com histórico auditável." actions={readOnly ? undefined : <Link href="/projetos/novo" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-on-brand shadow-[var(--shadow-sm)] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-brand-strong"><Icon name="plus" className="size-4" /> Novo projeto</Link>} />
    <section aria-label="Indicadores de projetos" className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4">{cards.map(([label, value, hint], index) => <article key={String(label)} className="glass-panel group relative min-w-0 overflow-hidden rounded-2xl p-3.5 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[var(--shadow-md)] sm:p-4"><span aria-hidden="true" className={`absolute inset-x-0 top-0 h-0.5 ${index === 2 ? "bg-warning" : index === 3 ? "bg-danger" : "bg-brand"}`} /><p className="truncate text-[11px] font-medium text-subtle sm:text-xs">{label}</p><p className="mt-1.5 text-xl font-semibold tracking-[-0.035em] text-strong sm:text-2xl">{value}</p><p className="mt-0.5 truncate text-[11px] text-muted sm:text-xs">{hint}</p></article>)}</section>
    <ProjectList result={result} filters={filters} />
  </>;
}
