import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { formatDashboardDate } from "@/features/dashboard/presentation";
import type { DashboardActivity } from "@/features/dashboard/types";

export function RecentActivity({ items }: { items: DashboardActivity[] }) {
  return (
    <article className="relative overflow-hidden rounded-[24px] border border-line bg-surface shadow-[var(--shadow-sm)]">
      <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent" aria-hidden="true" />
      <div className="border-b border-line bg-elevated/35 px-5 py-4 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Movimentação</p>
        <h2 className="mt-1 text-base font-semibold tracking-[-0.02em] text-strong">Atualizações recentes</h2>
        <p className="mt-1 text-xs text-muted">Projetos e propostas alterados por último.</p>
      </div>
      {items.length ? (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="group flex items-center gap-3 px-5 py-3.5 transition-colors duration-200 hover:bg-soft/55 sm:px-6">
                <span className="grid size-9 shrink-0 place-items-center rounded-[13px] border border-brand/15 bg-brand-soft text-brand transition-transform duration-200 group-hover:scale-105"><Icon name={item.kind === "project" ? "projects" : "file"} className="size-4" /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-strong group-hover:text-brand">{item.title}</p><p className="mt-1 truncate text-[11px] text-muted">{item.meta}</p></div>
                <div className="shrink-0 text-right"><p className="text-[10px] font-semibold text-subtle">{item.statusLabel}</p><time className="mt-1 block text-[10px] text-subtle" dateTime={item.updatedAt}>{formatDashboardDate(item.updatedAt, true)}</time></div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid place-items-center px-6 py-10 text-center"><div><Icon name="clock" className="mx-auto size-7 text-subtle" /><p className="mt-3 text-sm font-semibold text-strong">Sem atualizações recentes</p><p className="mt-1 text-xs text-muted">As movimentações reais aparecerão aqui.</p></div></div>
      )}
    </article>
  );
}
