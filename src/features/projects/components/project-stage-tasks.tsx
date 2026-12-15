"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { CrmMember } from "@/features/crm/types";
import {
  projectTaskPriorityLabels,
  projectTaskPriorityStyles,
  projectTaskStatusLabels,
  projectTaskStatusStyles,
} from "@/features/projects/constants";
import { formatProjectDate } from "@/features/projects/format";
import { projectTaskAssigneeName } from "@/features/projects/presentation";
import { ProjectTaskCreate } from "@/features/projects/components/project-task-create";
import type { ProjectActionState, ProjectTaskRecord } from "@/features/projects/types";

export function ProjectStageTasks({ stageName, tasks, members, editable, createTask }: {
  stageName: string;
  tasks: ProjectTaskRecord[];
  members: CrmMember[];
  editable: boolean;
  createTask: (state: ProjectActionState, formData: FormData) => Promise<ProjectActionState>;
}) {
  const [expanded, setExpanded] = useState(true);
  const contentId = useId();

  return (
    <section aria-label={`Tarefas da etapa ${stageName}`} className="border-t border-line bg-soft/30 px-4 py-3.5 sm:px-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h4 className="min-w-0">
          <button type="button" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpanded((current) => !current)} className="inline-flex min-h-9 items-center gap-2 rounded-lg text-left text-sm font-semibold text-strong outline-none hover:text-brand focus-visible:ring-4 focus-visible:ring-brand-soft">
            <Icon name="chevronRight" className={`size-4 shrink-0 text-brand transition-transform ${expanded ? "rotate-90" : ""}`} />
            <span>Tarefas desta etapa</span>
          </button>
        </h4>
        <span className="ml-auto text-[11px] font-medium text-subtle">{tasks.length} {tasks.length === 1 ? "tarefa" : "tarefas"}</span>
        {editable && <ProjectTaskCreate action={createTask} members={members} />}
      </div>

      <div id={contentId} hidden={!expanded}>
        {!tasks.length ? (
          <div className="mt-2.5 flex flex-col items-center justify-center py-4 text-center">
            <Icon name="list" className="size-4 text-brand" />
            <p className="mt-2 text-xs font-semibold text-strong">Nenhuma tarefa nesta etapa</p>
            <p className="mt-1 text-xs text-muted">Adicione tarefas para organizar a execução desta etapa</p>
          </div>
        ) : (
          <div className="mt-2 overflow-hidden rounded-xl border border-line/70 bg-surface/70">
            <div className="hidden grid-cols-[1.75rem_minmax(15rem,2.2fr)_minmax(8rem,.85fr)_6.25rem_7.25rem_minmax(9rem,auto)] gap-3 border-b border-line/80 bg-soft/55 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-subtle xl:grid">
              <span aria-hidden="true" />
              <span>Tarefa</span>
              <span>Responsável</span>
              <span>Prazo</span>
              <span>Conclusão</span>
              <span>Situação / prioridade</span>
            </div>
            <ol className="divide-y divide-line/80">
            {tasks.map((task) => {
              const cancelled = task.status === "cancelled";
              return (
                <li key={task.id} className={`grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 px-3 py-3 transition-colors hover:bg-soft/35 xl:grid-cols-[1.75rem_minmax(15rem,2.2fr)_minmax(8rem,.85fr)_6.25rem_7.25rem_minmax(9rem,auto)] xl:items-start ${cancelled ? "bg-danger-soft/15" : ""}`}>
                  <span className="pt-0.5 text-[11px] font-semibold tabular-nums text-subtle" aria-label={`Posição ${task.position}`}>{task.position}.</span>
                  <div className="min-w-0">
                    <h5 className={`break-words text-sm font-medium leading-5 [overflow-wrap:anywhere] ${cancelled ? "text-muted line-through" : "text-strong"}`}>{task.title}</h5>
                    {task.description && <p className="mt-1 max-w-prose whitespace-pre-wrap break-words text-xs leading-5 text-muted [overflow-wrap:anywhere]">{task.description}</p>}
                  </div>

                  <dl className="col-span-2 grid gap-x-4 gap-y-2 rounded-lg border border-line/60 bg-soft/25 p-2.5 text-[11px] sm:grid-cols-3 xl:contents">
                    <div className="min-w-0"><dt className="text-subtle xl:sr-only">Responsável</dt><dd className="break-words font-medium text-muted [overflow-wrap:anywhere]">{projectTaskAssigneeName(task.assigned_to, members)}</dd></div>
                    <div><dt className="text-subtle xl:sr-only">Prazo</dt><dd className="whitespace-nowrap font-medium tabular-nums text-muted">{formatProjectDate(task.due_date)}</dd></div>
                    <div><dt className="text-subtle xl:sr-only">Conclusão</dt><dd className="whitespace-nowrap font-medium tabular-nums text-muted">{formatProjectDate(task.completed_at, true)}</dd></div>
                  </dl>

                  <div className="col-span-2 flex flex-wrap gap-1.5 xl:col-span-1 xl:justify-start">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${projectTaskStatusStyles[task.status]}`}>
                      {projectTaskStatusLabels[task.status]}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${projectTaskPriorityStyles[task.priority]}`}>
                      {projectTaskPriorityLabels[task.priority]}
                    </span>
                  </div>
                </li>
              );
            })}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
