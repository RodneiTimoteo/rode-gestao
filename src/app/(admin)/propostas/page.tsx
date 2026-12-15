import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { inputClassName } from "@/features/crm/components/form-controls";
import { NoOrganizationState } from "@/features/crm/components/no-organization-state";
import { getCrmContext } from "@/features/crm/server/context";
import { proposalStatusLabels, proposalStatuses } from "@/features/proposals/constants";
import { ProposalList } from "@/features/proposals/components/proposal-list";
import { formatCurrency } from "@/features/proposals/format";
import { getProposalIndicators, getProposals } from "@/features/proposals/server/queries";
import type { ProposalFilters, ProposalStatus } from "@/features/proposals/types";

export const metadata: Metadata = { title: "Propostas" };
function first(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default async function ProposalsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const context = await getCrmContext();
  if (context.status !== "ready") return <NoOrganizationState />;
  const params = await searchParams;
  const status = first(params.status);
  const page = Number(first(params.page) ?? "1");
  const filters: ProposalFilters = {
    query: (first(params.q) ?? "").trim().slice(0, 80),
    status: status && proposalStatuses.includes(status as ProposalStatus) ? status as ProposalStatus : "all",
    sort: first(params.sort) === "created" ? "created" : "updated",
    page: Number.isInteger(page) && page > 0 ? Math.min(page, 10000) : 1,
  };
  const [result, indicators] = await Promise.all([getProposals(context.supabase, context.organization.id, filters), getProposalIndicators(context.supabase, context.organization.id)]);
  const cards = [["Total de propostas", String(indicators.total)], ["Enviadas / negociação", String(indicators.active)], ["Aprovadas", String(indicators.approved)], ["Valor total aprovado", formatCurrency(indicators.approvedValue)]];
  const hasActiveFilters = Boolean(filters.query || filters.status !== "all" || filters.sort !== "updated");
  const readOnly = context.organization.role === "viewer";
  return <>
    <PageHeader eyebrow={`Comercial · ${context.organization.name}`} title="Propostas" description="Acompanhe valores propostos, negociações e aprovações sem misturar receita recebida." actions={readOnly ? undefined : <Link href="/propostas/nova" className="inline-flex h-11 w-fit shrink-0 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand shadow-[var(--shadow-sm)] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-brand-strong"><Icon name="plus" className="size-4" /> Nova proposta</Link>} />
    <section aria-label="Indicadores" className="mb-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value], index) => <article key={label} className="glass-panel relative min-w-0 overflow-hidden rounded-2xl px-4 py-3.5 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[var(--shadow-md)]"><span aria-hidden="true" className={`absolute inset-x-0 top-0 h-px ${index === 1 ? "bg-warning" : index === 2 ? "bg-positive" : "bg-brand"}`} /><p className="truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle">{label}</p><p className="mt-1.5 truncate text-lg font-semibold tabular-nums tracking-[-0.03em] text-strong" title={value}>{value}</p></article>)}</section>
    <form role="search" className="glass-panel mb-4 grid gap-3 rounded-2xl p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-[minmax(240px,1fr)_180px_210px_auto]"><label className="relative sm:col-span-2 xl:col-span-1"><span className="sr-only">Pesquisar</span><Icon name="search" className="pointer-events-none absolute left-3 top-3.5 size-4 text-subtle" /><input type="search" name="q" defaultValue={filters.query} placeholder="Cliente, código ou título" className={`${inputClassName} pl-9`} /></label><label><span className="sr-only">Status</span><select name="status" defaultValue={filters.status} className={inputClassName}><option value="all">Todos os status</option>{proposalStatuses.map((item) => <option key={item} value={item}>{proposalStatusLabels[item]}</option>)}</select></label><label><span className="sr-only">Ordenação</span><select name="sort" defaultValue={filters.sort} className={inputClassName}><option value="updated">Atualizadas recentemente</option><option value="created">Criadas recentemente</option></select></label><button className="h-11 whitespace-nowrap rounded-xl border border-line bg-soft px-4 text-sm font-semibold text-strong shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-px hover:border-brand/35 hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-soft sm:col-span-2 xl:col-span-1">Aplicar</button></form>
    {hasActiveFilters && <div className="mb-4 flex flex-wrap items-center gap-2 text-xs" aria-label="Filtros ativos"><span className="font-semibold text-subtle">Filtros ativos:</span>{filters.query && <span className="rounded-full border border-line bg-surface/75 px-2.5 py-1 text-muted">Busca: {filters.query}</span>}{filters.status !== "all" && <span className="rounded-full border border-line bg-surface/75 px-2.5 py-1 text-muted">Status: {proposalStatusLabels[filters.status]}</span>}{filters.sort !== "updated" && <span className="rounded-full border border-line bg-surface/75 px-2.5 py-1 text-muted">Ordem: criação</span>}<Link href="/propostas" className="rounded-full px-2.5 py-1 font-semibold text-brand transition-colors hover:bg-brand-soft hover:text-brand-strong">Limpar filtros</Link></div>}
    <ProposalList result={result} filters={filters} readOnly={readOnly} />
  </>;
}
