import { clientStatusLabels, opportunityOutcomeLabels } from "@/features/crm/constants";
import type { ClientStatus, OpportunityOutcome } from "@/features/crm/types";

export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  const tone = status === "active"
    ? "bg-positive-soft text-positive"
    : status === "lead"
      ? "bg-warning-soft text-warning"
      : "bg-soft text-muted";
  return <span className={`inline-flex items-center gap-1.5 rounded-full border border-current/10 px-2.5 py-1 text-[11px] font-semibold ${tone}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{clientStatusLabels[status]}</span>;
}

export function OpportunityOutcomeBadge({ outcome }: { outcome: OpportunityOutcome }) {
  const tone = outcome === "won"
    ? "bg-positive-soft text-positive"
    : outcome === "lost"
      ? "bg-danger-soft text-danger"
      : "bg-brand-soft text-brand";
  return <span className={`inline-flex items-center gap-1.5 rounded-full border border-current/10 px-2.5 py-1 text-[11px] font-semibold ${tone}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{opportunityOutcomeLabels[outcome]}</span>;
}
