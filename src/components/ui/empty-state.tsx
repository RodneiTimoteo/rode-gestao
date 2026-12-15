import { Icon, type IconName } from "@/components/ui/icon";

export function EmptyState({ icon, title, description }: { icon: IconName; title: string; description: string }) {
  return (
    <section className="glass-panel relative overflow-hidden rounded-[24px]" aria-labelledby="empty-title">
      <div aria-hidden="true" className="premium-grid pointer-events-none absolute inset-0 opacity-25" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-60 rounded-full bg-brand/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-line/70 px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
          <p className="text-sm font-semibold text-strong">Visão geral</p>
        </div>
        <span className="rounded-full border border-line/80 bg-surface/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted shadow-[inset_0_1px_0_rgb(255_255_255/0.1)]">Estrutura preparada</span>
      </div>
      <div className="relative grid min-h-[320px] place-items-center px-6 py-10 text-center sm:min-h-[340px]">
        <div className="max-w-md">
          <div className="mx-auto grid size-14 place-items-center rounded-[20px] border border-brand/20 bg-brand-soft text-brand shadow-[0_14px_35px_rgb(139_101_31/0.12)] transition-transform duration-200 hover:-translate-y-0.5">
            <Icon name={icon} className="size-6" />
          </div>
          <h2 id="empty-title" className="mt-5 text-xl font-semibold tracking-[-0.03em] text-strong">{title}</h2>
          <p className="mt-2.5 text-sm leading-6 text-muted">{description}</p>
          <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-xl border border-line/80 bg-surface/70 px-3.5 py-2 text-xs font-medium text-muted shadow-[var(--shadow-sm)] backdrop-blur-xl">
            <Icon name="sparkles" className="size-3.5 text-brand" />
            Pronto para evoluir com dados reais
          </div>
        </div>
      </div>
    </section>
  );
}
