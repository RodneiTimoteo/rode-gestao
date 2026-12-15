import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { Metric } from "@/features/dashboard/types";

const toneStyles = {
  brand: "border-brand/20 bg-brand-soft text-brand",
  positive: "border-positive/20 bg-positive-soft text-positive",
  warning: "border-warning/20 bg-warning-soft text-warning",
  neutral: "border-line bg-soft text-muted",
};

const toneAccents = {
  brand: { line: "via-brand/70", glow: "bg-brand/12", hover: "hover:border-brand/35" },
  positive: { line: "via-positive/65", glow: "bg-positive/10", hover: "hover:border-positive/30" },
  warning: { line: "via-warning/65", glow: "bg-warning/10", hover: "hover:border-warning/30" },
  neutral: { line: "via-subtle/45", glow: "bg-soft", hover: "hover:border-line-strong" },
};

export function MetricCard({ metric }: { metric: Metric }) {
  const tone = metric.tone ?? "brand";
  const accent = toneAccents[tone];
  return (
    <Link
      href={metric.href}
      className={`glass-panel group relative min-h-36 overflow-hidden rounded-[20px] p-3.5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] ${accent.hover}`}
    >
      <span className={`pointer-events-none absolute -right-8 -top-12 size-28 rounded-full blur-2xl transition-transform duration-300 group-hover:scale-110 ${accent.glow}`} aria-hidden="true" />
      <span className={`pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${accent.line}`} aria-hidden="true" />
      <div className="flex items-center gap-2.5">
        <div className={`grid size-9 shrink-0 place-items-center rounded-xl border shadow-[inset_0_1px_0_var(--glass-highlight)] transition-transform duration-200 group-hover:scale-105 ${toneStyles[tone]}`}>
          <Icon name={metric.icon} className="size-4" />
        </div>
        <p className="min-w-0 flex-1 text-[10px] font-semibold uppercase leading-4 tracking-[0.11em] text-subtle">{metric.label}</p>
        <span className="grid size-7 place-items-center rounded-full border border-line/80 bg-elevated/65 text-subtle transition-[transform,border-color,color] duration-200 group-hover:translate-x-0.5 group-hover:border-brand/30 group-hover:text-brand">
          <Icon name="chevronRight" className="size-3.5" />
        </span>
      </div>
      <p className="mt-3 break-words text-[clamp(1.1rem,1.8vw,1.55rem)] font-semibold leading-none tracking-[-0.045em] text-strong">{metric.value}</p>
      <p className="mt-1.5 text-[10px] leading-4 text-muted">{metric.detail}</p>
    </Link>
  );
}
