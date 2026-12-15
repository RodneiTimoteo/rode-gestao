import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { formatDashboardDate } from "@/features/dashboard/presentation";
import type { DashboardTask } from "@/features/dashboard/types";
import { projectTaskPriorityLabels, projectTaskPriorityStyles, projectTaskStatusLabels } from "@/features/projects/constants";

export function TasksList({ tasks }: { tasks: DashboardTask[] }) {
  return (
    <article className="relative overflow-hidden rounded-[24px] border border-line bg-surface shadow-[var(--shadow-sm)]">
      <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent" aria-hidden="true" />
      <div className="flex items-center justify-between border-b border-line bg-elevated/35 px-5 py-4 sm:px-6">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand">Execução</p><h2 className="mt-1 text-base font-semibold tracking-[-0.02em] text-strong">Próximos prazos</h2><p className="mt-1 text-xs text-muted">Tarefas abertas com data definida.</p></div>
        <span className="rounded-full border border-brand/15 bg-brand-soft/60 px-2.5 py-1 text-[11px] font-semibold text-brand">{tasks.length}</span>
      </div>
      {tasks.length ? (
        <ul className="divide-y divide-line">
          {tasks.map((task) => (
            <li key={task.id}>
              <Link href={`/projetos/${task.projectId}`} className="group flex items-start gap-3 px-5 py-3.5 transition-colors duration-200 hover:bg-soft/55 sm:px-6">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl border border-line bg-elevated text-subtle transition-[transform,border-color,color] duration-200 group-hover:scale-105 group-hover:border-brand/25 group-hover:text-brand"><Icon name="check" className="size-3.5" /></span>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-strong group-hover:text-brand">{task.title}</p><p className="mt-1 truncate text-xs text-muted">{task.projectName} · {projectTaskStatusLabels[task.status]}</p></div>
                <div className="shrink-0 text-right"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${projectTaskPriorityStyles[task.priority]}`}>{projectTaskPriorityLabels[task.priority]}</span><p className="mt-2 flex items-center justify-end gap-1 text-[10px] text-subtle"><Icon name="clock" className="size-3" />{formatDashboardDate(task.dueDate)}</p></div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid place-items-center px-6 py-10 text-center"><div><Icon name="check" className="mx-auto size-7 text-positive" /><p className="mt-3 text-sm font-semibold text-strong">Nenhum prazo aberto</p><p className="mt-1 text-xs text-muted">Tarefas com data aparecerão aqui.</p></div></div>
      )}
    </article>
  );
}
