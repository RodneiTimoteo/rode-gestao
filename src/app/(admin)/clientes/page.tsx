import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { ClientList } from "@/features/crm/components/client-list";
import { CrmNavigation } from "@/features/crm/components/crm-navigation";
import { inputClassName } from "@/features/crm/components/form-controls";
import { NoOrganizationState } from "@/features/crm/components/no-organization-state";
import { clientKindLabels, clientStatusLabels } from "@/features/crm/constants";
import { getCrmContext } from "@/features/crm/server/context";
import { getClients, getCrmMembers } from "@/features/crm/server/queries";
import type { ClientFilters, ClientKind, ClientStatus } from "@/features/crm/types";

export const metadata: Metadata = { title: "Clientes" };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ClientsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const context = await getCrmContext();
  if (context.status !== "ready") return <NoOrganizationState />;
  const params = await searchParams;
  const statusValue = first(params.status);
  const kindValue = first(params.kind);
  const sortValue = first(params.sort);
  const parsedPage = Number(first(params.page) ?? "1");
  const filters: ClientFilters = {
    query: (first(params.q) ?? "").trim().slice(0, 80),
    status: statusValue && ["lead", "active", "inactive"].includes(statusValue) ? statusValue as ClientStatus : "all",
    kind: kindValue && ["company", "person"].includes(kindValue) ? kindValue as ClientKind : "all",
    sort: sortValue && ["name", "oldest"].includes(sortValue) ? sortValue as "name" | "oldest" : "recent",
    page: Number.isInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, 10000) : 1,
  };
  const [result, members] = await Promise.all([
    getClients(context.supabase, context.organization.id, filters),
    getCrmMembers(context.supabase, context.organization.id, context.user),
  ]);
  const hasActiveFilters = Boolean(filters.query || filters.status !== "all" || filters.kind !== "all" || filters.sort !== "recent");
  const readOnly = context.organization.role === "viewer";

  return (
    <>
      <PageHeader eyebrow={`CRM · ${context.organization.name}`} title="Clientes" description="Gerencie leads, clientes ativos e relacionamentos comerciais em um só lugar." actions={readOnly ? undefined : <Link href="/clientes/novo" className="inline-flex h-11 w-fit shrink-0 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand shadow-[var(--shadow-sm)] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-brand-strong"><Icon name="plus" className="size-4" /> Novo cliente</Link>} />
      <CrmNavigation active="clients" />

      <form className="glass-panel mb-4 grid gap-3 rounded-2xl p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-[minmax(240px,1fr)_150px_140px_170px_auto]" role="search">
        <label className="relative sm:col-span-2 xl:col-span-1"><span className="sr-only">Buscar clientes</span><Icon name="search" className="pointer-events-none absolute left-3 top-3.5 size-4 text-subtle" /><input className={`${inputClassName} pl-9`} type="search" name="q" defaultValue={filters.query} placeholder="Nome, contato ou e-mail" /></label>
        <label><span className="sr-only">Status</span><select className={inputClassName} name="status" defaultValue={filters.status}><option value="all">Todos os status</option>{Object.entries(clientStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label><span className="sr-only">Tipo</span><select className={inputClassName} name="kind" defaultValue={filters.kind}><option value="all">Todos os tipos</option>{Object.entries(clientKindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label><span className="sr-only">Ordenação</span><select className={inputClassName} name="sort" defaultValue={filters.sort}><option value="recent">Mais recentes</option><option value="name">Nome A–Z</option><option value="oldest">Mais antigos</option></select></label>
        <button className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-line bg-soft px-4 text-sm font-semibold text-strong shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] transition-[background-color,border-color,color,transform] duration-200 hover:-translate-y-px hover:border-brand/35 hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-soft sm:col-span-2 xl:col-span-1" type="submit"><Icon name="search" className="size-4" /> Aplicar</button>
      </form>

      {hasActiveFilters && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs" aria-label="Filtros ativos">
          <span className="font-semibold text-subtle">Filtros ativos:</span>
          {filters.query && <span className="rounded-full border border-line bg-surface/75 px-2.5 py-1 text-muted">Busca: {filters.query}</span>}
          {filters.status !== "all" && <span className="rounded-full border border-line bg-surface/75 px-2.5 py-1 text-muted">Status: {clientStatusLabels[filters.status]}</span>}
          {filters.kind !== "all" && <span className="rounded-full border border-line bg-surface/75 px-2.5 py-1 text-muted">Tipo: {clientKindLabels[filters.kind]}</span>}
          {filters.sort !== "recent" && <span className="rounded-full border border-line bg-surface/75 px-2.5 py-1 text-muted">Ordem: {filters.sort === "name" ? "Nome A–Z" : "Mais antigos"}</span>}
          <Link href="/clientes" className="rounded-full px-2.5 py-1 font-semibold text-brand transition-colors hover:bg-brand-soft hover:text-brand-strong">Limpar filtros</Link>
        </div>
      )}

      <ClientList result={result} filters={filters} members={members} readOnly={readOnly} />
    </>
  );
}
