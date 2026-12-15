import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { projectStatusLabels, projectStatuses } from "@/features/projects/constants";
import { formatProjectDate, projectDeadlineState } from "@/features/projects/format";
import type { ProjectFilters, ProjectListResult } from "@/features/projects/types";
import { ProjectStatusBadge } from "@/features/projects/components/project-status-badge";

function pageHref(filters: ProjectFilters, page: number) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.status !== "all") params.set("status", filters.status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/projetos${query ? `?${query}` : ""}`;
}

export function ProjectList({ result, filters }: { result: ProjectListResult; filters: ProjectFilters }) {
  const pageCount = Math.max(1, Math.ceil(result.count / result.pageSize));
  return <>
    <form role="search" className="glass-panel mb-4 grid gap-2.5 rounded-2xl p-3 sm:grid-cols-[minmax(0,1fr)_210px_auto]" action="/projetos">
      <label className="relative"><span className="sr-only">Pesquisar projetos</span><Icon name="search" className="pointer-events-none absolute left-3 top-3 size-4 text-subtle" /><input name="q" defaultValue={filters.query} className="h-10 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm text-strong outline-none transition-[border-color,box-shadow] focus:border-brand focus:ring-4 focus:ring-brand-soft" placeholder="Projeto ou cliente" /></label>
      <label><span className="sr-only">Situação do projeto</span><select name="status" defaultValue={filters.status} className="h-10 w-full rounded-xl border border-line bg-elevated px-3 text-sm text-strong outline-none transition-[border-color,box-shadow] hover:border-brand/35 focus:border-brand focus:ring-4 focus:ring-brand-soft"><option value="all">Todas as situações</option>{projectStatuses.map((status) => <option key={status} value={status}>{projectStatusLabels[status]}</option>)}</select></label>
      <button className="h-10 rounded-xl border border-line bg-soft px-4 text-sm font-semibold text-strong transition-[background-color,border-color,color] hover:border-brand/35 hover:bg-brand-soft hover:text-brand">Filtrar</button>
    </form>
    {!result.projects.length ? <div className="glass-panel rounded-[24px] p-10 text-center"><Icon name="projects" className="mx-auto size-8 text-brand" /><h2 className="mt-4 font-semibold text-strong">Nenhum projeto encontrado</h2><p className="mt-2 text-sm text-muted">Ajuste os filtros ou cadastre o primeiro projeto.</p></div> : <div className="grid gap-2.5">
      {result.projects.map((project) => { const deadline = projectDeadlineState(project.expected_end_date, project.status); return <Link key={project.id} href={`/projetos/${project.id}`} className="group grid gap-x-4 gap-y-3 rounded-2xl border border-line/80 bg-surface p-4 shadow-[var(--shadow-sm)] transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-px hover:border-brand/40 hover:shadow-[var(--shadow-md)] sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_140px_minmax(130px,.72fr)_112px] lg:items-center">
        <div className="min-w-0 sm:col-span-2 lg:col-span-1"><h2 className="truncate text-sm font-semibold text-strong transition-colors group-hover:text-brand sm:text-base">{project.name}</h2><p className="mt-0.5 truncate text-xs text-muted sm:text-sm">{project.clientName}</p></div>
        <div><p className="mb-1 text-[11px] font-medium text-subtle">Situação</p><ProjectStatusBadge status={project.status} /></div>
        <div className="min-w-0"><p className="text-[11px] font-medium text-subtle">Responsável</p><p className="mt-0.5 truncate text-sm font-medium text-strong">{project.ownerName ?? "Não atribuído"}</p></div>
        <div><p className="text-[11px] font-medium text-subtle">Prazo atual</p><p className={`mt-0.5 whitespace-nowrap text-sm font-semibold tabular-nums ${deadline === "overdue" ? "text-danger" : deadline === "near" ? "text-warning" : "text-strong"}`}>{formatProjectDate(project.expected_end_date)}</p>{deadline === "overdue" && <p className="text-[10px] font-medium text-danger">Em atraso</p>}</div>
      </Link>; })}
    </div>}
    <div className="glass-panel mt-3 flex flex-col gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-muted sm:text-sm">{result.count} {result.count === 1 ? "projeto" : "projetos"} · Página {result.page} de {pageCount}</p><div className="flex gap-2">{result.page > 1 ? <Link href={pageHref(filters, result.page - 1)} className="rounded-lg border border-line bg-surface/70 px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-brand/30 hover:bg-soft hover:text-strong sm:text-sm">Anterior</Link> : <span className="rounded-lg border border-line/70 bg-surface/40 px-3 py-1.5 text-xs text-subtle opacity-50 sm:text-sm">Anterior</span>}{result.page < pageCount ? <Link href={pageHref(filters, result.page + 1)} className="rounded-lg border border-line bg-surface/70 px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-brand/30 hover:bg-soft hover:text-strong sm:text-sm">Próxima</Link> : <span className="rounded-lg border border-line/70 bg-surface/40 px-3 py-1.5 text-xs text-subtle opacity-50 sm:text-sm">Próxima</span>}</div></div>
  </>;
}
