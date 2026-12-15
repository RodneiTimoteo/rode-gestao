import type { DashboardProjectStatus, DashboardProposalSummary } from "@/features/dashboard/types";

export function percentage(value: number, total: number) {
  if (total <= 0 || value <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / total) * 100)));
}

export function projectStatusGradient(items: DashboardProjectStatus[]) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (!total) return "conic-gradient(var(--soft) 0 100%)";

  let cursor = 0;
  const stops = items
    .filter((item) => item.value > 0)
    .map((item) => {
      const start = cursor;
      cursor += (item.value / total) * 100;
      return `${item.color} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`;
    });

  return `conic-gradient(${stops.join(", ")})`;
}

export function proposalSegments(summary: DashboardProposalSummary) {
  return [
    { label: "Em preparação", value: summary.draft, tone: "var(--subtle)" },
    { label: "Em negociação", value: summary.active, tone: "var(--brand)" },
    { label: "Aprovadas", value: summary.approved, tone: "var(--positive)" },
    { label: "Encerradas", value: summary.closed, tone: "var(--danger)" },
  ];
}

export function formatDashboardDate(value: string, withTime = false) {
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "Data indisponível";
  return new Intl.DateTimeFormat(
    "pt-BR",
    withTime
      ? { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }
      : { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" },
  ).format(date);
}
