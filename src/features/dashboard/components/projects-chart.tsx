import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { projectStatusGradient } from "@/features/dashboard/presentation";
import type { DashboardProjectStatus } from "@/features/dashboard/types";

export function ProjectsChart({ items }: { items: DashboardProjectStatus[] }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const visibleItems = items.filter((item) => item.value > 0);

  return (
    <article className="glass-executive relative overflow-hidden rounded-[24px] p-5">
      <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-brand/45 to-transparent" aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Portfólio</p>
          <h2 className="mt-1.5 text-base font-semibold tracking-[-0.02em] text-strong">Projetos por situação</h2>
          <p className="mt-1 text-xs leading-5 text-muted">Distribuição real do portfólio cadastrado.</p>
        </div>
        <Link href="/projetos" className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-elevated/60 text-muted transition-[transform,border-color,color] duration-200 hover:-translate-y-0.5 hover:border-brand/30 hover:text-brand" aria-label="Abrir projetos">
          <Icon name="chevronRight" className="size-4" />
        </Link>
      </div>
      {total > 0 ? (
        <div className="relative mt-5 flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative grid size-32 shrink-0 place-items-center rounded-full p-2.5 shadow-[0_16px_42px_rgb(41_31_14_/_0.10)]" style={{ background: projectStatusGradient(items) }}>
            <div className="grid size-full place-items-center rounded-full border border-line/80 bg-surface/90 text-center shadow-[inset_0_1px_6px_rgb(0_0_0_/_0.08)] backdrop-blur-sm">
              <div><p className="text-[1.7rem] font-semibold tracking-[-0.05em] text-strong">{total}</p><p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-subtle">projetos</p></div>
            </div>
          </div>
          <div className="w-full space-y-1.5">
            {visibleItems.map((item) => (
              <div key={item.status} className="flex items-center gap-3 rounded-xl border border-line/70 bg-elevated/52 px-3 py-2 text-xs shadow-[inset_0_1px_0_var(--glass-highlight)]">
                <span className="size-2.5 rounded-full ring-4 ring-soft/80" style={{ backgroundColor: item.color }} />
                <span className="min-w-0 flex-1 truncate text-muted">{item.label}</span>
                <span className="font-semibold text-strong">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative mt-5 grid place-items-center rounded-2xl border border-dashed border-line bg-soft/45 px-6 py-10 text-center">
          <div><Icon name="projects" className="mx-auto size-7 text-subtle" /><p className="mt-3 text-sm font-semibold text-strong">Nenhum projeto cadastrado</p><p className="mt-1 text-xs text-muted">A distribuição aparecerá após o primeiro projeto.</p></div>
        </div>
      )}
    </article>
  );
}
