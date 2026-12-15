import type { ReactNode } from "react";

export function PageHeader({ title, description, eyebrow, actions }: { title: string; description: string; eyebrow?: string; actions?: ReactNode }) {
  return (
    <header className="glass-panel relative mb-6 flex flex-col gap-5 overflow-hidden rounded-[24px] px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-6">
      <div aria-hidden="true" className="premium-grid pointer-events-none absolute inset-0 opacity-20" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 size-56 rounded-full bg-brand/10 blur-3xl" />
      <div className="relative min-w-0">
        {eyebrow && (
          <p className="mb-2 flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand sm:text-[11px]">
            <span aria-hidden="true" className="relative size-2 rounded-full bg-brand shadow-[0_0_0_4px_var(--brand-soft)]" />
            {eyebrow}
          </p>
        )}
        <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.045em] text-strong sm:text-[34px]">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-[15px]">{description}</p>
      </div>
      {actions && <div className="relative flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
