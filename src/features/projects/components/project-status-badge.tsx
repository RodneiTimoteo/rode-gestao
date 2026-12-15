import { projectStatusLabels, projectStatusStyles } from "@/features/projects/constants";
import type { ProjectStatus } from "@/features/projects/types";

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full border border-current/10 px-2.5 py-1 text-xs font-semibold ${projectStatusStyles[status]}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{projectStatusLabels[status]}</span>;
}
