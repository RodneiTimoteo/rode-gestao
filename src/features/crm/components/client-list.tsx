import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { ClientStatusBadge } from "@/features/crm/components/status-badges";
import { clientKindLabels } from "@/features/crm/constants";
import { formatDate } from "@/features/crm/format";
import type { ClientFilters, ClientListResult, CrmMember } from "@/features/crm/types";

function pageHref(filters: ClientFilters, page: number) {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.kind !== "all") params.set("kind", filters.kind);
  if (filters.sort !== "recent") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return `/clientes${query ? `?${query}` : ""}`;
}

export function ClientList({ result, filters, members, readOnly }: { result: ClientListResult; filters: ClientFilters; members: CrmMember[]; readOnly: boolean }) {
  const memberNames = new Map(members.map((member) => [member.userId, member.displayName]));
  const pageCount = Math.max(1, Math.ceil(result.count / result.pageSize));

  if (!result.clients.length) {
    const hasActiveFilters = Boolean(filters.query || filters.status !== "all" || filters.kind !== "all" || filters.sort !== "recent");
    return (
      <section className="glass-panel grid min-h-[260px] place-items-center rounded-[24px] px-6 py-9 text-center">
        <div className="max-w-md">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Icon name="users" className="size-6" /></div>
          <h2 className="mt-4 text-lg font-semibold text-strong">{result.count === 0 && !filters.query && filters.status === "all" && filters.kind === "all" ? "Comece sua carteira de clientes" : "Nenhum cliente encontrado"}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">{filters.query || filters.status !== "all" || filters.kind !== "all" ? "Ajuste a busca ou os filtros para encontrar outros resultados." : "Cadastre o primeiro cliente ou lead da organização."}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasActiveFilters && <Link href="/clientes" className="inline-flex h-10 items-center rounded-xl border border-line bg-surface/75 px-4 text-sm font-semibold text-muted transition-colors hover:bg-soft hover:text-strong">Limpar filtros</Link>}
            {!readOnly && <Link href="/clientes/novo" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand shadow-[var(--shadow-sm)] transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-brand-strong"><Icon name="plus" className="size-4" /> Novo cliente</Link>}
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-line/80 bg-surface shadow-[var(--shadow-sm)] xl:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-soft/75 text-xs font-semibold uppercase tracking-[0.08em] text-subtle">
            <tr><th className="px-5 py-3.5">Cliente</th><th className="px-5 py-3.5">Status</th><th className="px-5 py-3.5">Contato</th><th className="px-5 py-3.5">Responsável</th><th className="px-5 py-3.5">Atualizado</th><th className="w-10 px-4"><span className="sr-only">Abrir</span></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {result.clients.map((client) => (
              <tr key={client.id} className="group relative transition-colors duration-200 hover:bg-soft/60 focus-within:bg-brand-soft/35">
                <td className="px-5 py-3.5"><Link href={`/clientes/${client.id}`} className="font-semibold text-strong after:absolute after:inset-0 group-hover:text-brand">{client.name}<span className="sr-only"> — abrir detalhes</span></Link><p className="mt-1 text-xs text-subtle">{clientKindLabels[client.kind]}{client.segment ? ` · ${client.segment}` : ""}</p></td>
                <td className="px-5 py-4"><ClientStatusBadge status={client.status} /></td>
                <td className="max-w-56 px-5 py-3.5 text-muted"><p className="break-words">{client.contact_name ?? client.responsible_name ?? "—"}</p><p className="mt-1 break-all text-xs leading-5 text-subtle">{client.email ?? client.phone ?? "Sem contato informado"}</p></td>
                <td className="px-5 py-4 text-muted">{client.assigned_to ? memberNames.get(client.assigned_to) ?? "Membro" : "Não atribuído"}</td>
                <td className="whitespace-nowrap px-5 py-3.5 text-muted">{formatDate(client.updated_at)}</td>
                <td className="px-4"><span aria-hidden="true" className="grid size-9 place-items-center rounded-lg text-muted transition-colors group-hover:bg-brand-soft group-hover:text-brand"><Icon name="chevronRight" className="size-4" /></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 xl:hidden">
        {result.clients.map((client) => (
          <Link key={client.id} href={`/clientes/${client.id}`} className="rounded-2xl border border-line/80 bg-surface p-4 shadow-[var(--shadow-sm)] outline-none transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[var(--shadow-md)] focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand-soft">
            <div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold text-strong">{client.name}</h2><p className="mt-1 text-xs text-subtle">{clientKindLabels[client.kind]}{client.segment ? ` · ${client.segment}` : ""}</p></div><ClientStatusBadge status={client.status} /></div>
            <div className="mt-3 grid gap-1 text-sm text-muted"><p>{client.contact_name ?? client.responsible_name ?? "Contato não informado"}</p><p className="break-all text-xs leading-5 text-subtle">{client.email ?? client.phone ?? "Sem canal de contato"}</p></div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/80 pt-3 text-xs text-subtle"><span>{client.assigned_to ? memberNames.get(client.assigned_to) ?? "Membro" : "Não atribuído"}</span><span>Atualizado {formatDate(client.updated_at)}</span></div>
          </Link>
        ))}
      </div>

      <div className="glass-panel mt-4 flex flex-col gap-3 rounded-2xl px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted">{result.count} {result.count === 1 ? "registro" : "registros"} · Página {result.page} de {pageCount}</p>
        <div className="flex gap-2">
          {result.page > 1 ? <Link href={pageHref(filters, result.page - 1)} className="rounded-lg border border-line bg-surface/70 px-3 py-2 font-medium text-muted transition-colors hover:border-brand/30 hover:bg-soft hover:text-strong">Anterior</Link> : <span className="rounded-lg border border-line/70 bg-surface/40 px-3 py-2 text-subtle opacity-50">Anterior</span>}
          {result.page < pageCount ? <Link href={pageHref(filters, result.page + 1)} className="rounded-lg border border-line bg-surface/70 px-3 py-2 font-medium text-muted transition-colors hover:border-brand/30 hover:bg-soft hover:text-strong">Próxima</Link> : <span className="rounded-lg border border-line/70 bg-surface/40 px-3 py-2 text-subtle opacity-50">Próxima</span>}
        </div>
      </div>
    </>
  );
}
