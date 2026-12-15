import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { percentage, proposalSegments } from "@/features/dashboard/presentation";
import type { DashboardProposalSummary } from "@/features/dashboard/types";

export function ProposalOverview({ summary }: { summary: DashboardProposalSummary }) {
  const segments = proposalSegments(summary);

  return (
    <article className="glass-executive relative overflow-hidden rounded-[24px] p-5">
      <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-brand/55 to-transparent" aria-hidden="true" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Comercial</p>
          <h2 className="mt-1.5 text-base font-semibold tracking-[-0.02em] text-strong">Pulso das propostas</h2>
          <p className="mt-1 text-xs leading-5 text-muted">Leitura do funil sem misturar valores aprovados com receita.</p>
        </div>
        <div className="rounded-2xl border border-brand/15 bg-brand-soft/55 px-4 py-2.5 shadow-[inset_0_1px_0_var(--glass-highlight)] sm:text-right">
          <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-subtle">Propostas</p>
          <p className="mt-0.5 text-xl font-semibold tracking-[-0.035em] text-strong">{summary.total}</p>
        </div>
      </div>

      {summary.total > 0 ? (
        <div className="relative mt-5">
          <div className="flex h-2.5 overflow-hidden rounded-full bg-soft shadow-inner" aria-label={`Distribuição de ${summary.total} propostas`} role="img">
            {segments.filter((item) => item.value > 0).map((item) => (
              <span key={item.label} title={`${item.label}: ${item.value}`} style={{ width: `${percentage(item.value, summary.total)}%`, backgroundColor: item.tone }} />
            ))}
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {segments.map((item) => (
              <div key={item.label} className="flex items-center gap-3 rounded-2xl border border-line/75 bg-elevated/58 px-3.5 py-2 shadow-[inset_0_1px_0_var(--glass-highlight)]">
                <span className="size-2.5 rounded-full ring-4 ring-soft/80" style={{ backgroundColor: item.tone }} />
                <div className="min-w-0"><p className="truncate text-xs text-muted">{item.label}</p><p className="mt-0.5 text-lg font-semibold tracking-[-0.03em] text-strong">{item.value}</p></div>
                <span className="ml-auto text-xs font-medium text-subtle">{percentage(item.value, summary.total)}%</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative mt-5 grid place-items-center rounded-2xl border border-dashed border-line bg-soft/45 px-6 py-10 text-center">
          <div><Icon name="file" className="mx-auto size-7 text-subtle" /><p className="mt-3 text-sm font-semibold text-strong">Nenhuma proposta cadastrada</p><p className="mt-1 text-xs text-muted">O pulso comercial será montado com dados reais.</p></div>
        </div>
      )}

      <Link href="/propostas" className="group relative mt-3.5 inline-flex items-center gap-2 text-xs font-semibold text-brand transition-colors hover:text-brand-strong">
        Ver propostas <Icon name="chevronRight" className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
      </Link>
    </article>
  );
}
