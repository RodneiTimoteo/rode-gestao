import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { projectStatusLabels, projectStatuses } from "@/features/projects/constants";
import type { ProjectStatus, ProjectTaskPriority, ProjectTaskStatus } from "@/features/projects/types";
import { proposalStatusLabels } from "@/features/proposals/constants";
import { getProposalIndicators } from "@/features/proposals/server/queries";
import type { ProposalStatus } from "@/features/proposals/types";
import type { DashboardActivity, DashboardData, DashboardProjectStatus, DashboardTask } from "@/features/dashboard/types";

const projectStatusColors: Record<ProjectStatus, string> = {
  planning: "var(--subtle)",
  in_progress: "var(--brand)",
  paused: "var(--warning)",
  awaiting_client: "color-mix(in srgb, var(--brand) 52%, var(--warning))",
  completed: "var(--positive)",
  cancelled: "var(--danger)",
};

function saoPauloDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = new Map(parts.map((part) => [part.type, part.value]));
  return `${values.get("year")}-${values.get("month")}-${values.get("day")}`;
}

async function getProjectSummary(supabase: SupabaseClient, organizationId: string) {
  const today = saoPauloDate();
  const [statusResults, overdueResult] = await Promise.all([
    Promise.all(projectStatuses.map((status) => supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("status", status))),
    supabase
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .lt("expected_end_date", today)
      .not("status", "in", "(completed,cancelled)"),
  ]);
  if (statusResults.some((result) => result.error) || overdueResult.error) {
    throw new Error("Não foi possível carregar os indicadores de projetos.");
  }
  return {
    counts: new Map<ProjectStatus, number>(projectStatuses.map((status, index) => [status, statusResults[index].count ?? 0])),
    overdue: overdueResult.count ?? 0,
  };
}

export async function getDashboardData(supabase: SupabaseClient, organizationId: string): Promise<DashboardData> {
  const [
    activeClientsResult,
    leadsResult,
    openOpportunitiesResult,
    projectSummary,
    proposalIndicators,
    draftProposalsResult,
    recentProjectsResult,
    recentProposalsResult,
    tasksResult,
  ] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("status", "active"),
    supabase.from("clients").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("status", "lead"),
    supabase.from("opportunities").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("outcome", "open").is("archived_at", null),
    getProjectSummary(supabase, organizationId),
    getProposalIndicators(supabase, organizationId),
    supabase.from("proposals").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).eq("status", "draft"),
    supabase.from("projects").select("id, name, status, updated_at").eq("organization_id", organizationId).order("updated_at", { ascending: false }).limit(4),
    supabase.from("proposals").select("id, code, title, status, updated_at").eq("organization_id", organizationId).order("updated_at", { ascending: false }).limit(4),
    supabase
      .from("project_tasks")
      .select("id, project_id, title, status, priority, due_date")
      .eq("organization_id", organizationId)
      .in("status", ["todo", "in_progress", "blocked"])
      .not("due_date", "is", null)
      .order("due_date", { ascending: true })
      .limit(5),
  ]);

  if (
    activeClientsResult.error
    || leadsResult.error
    || openOpportunitiesResult.error
    || draftProposalsResult.error
    || recentProjectsResult.error
    || recentProposalsResult.error
    || tasksResult.error
  ) {
    throw new Error("Não foi possível carregar o resumo executivo.");
  }

  const projectStatusData: DashboardProjectStatus[] = projectStatuses.map((status) => ({
    status,
    label: projectStatusLabels[status],
    value: projectSummary.counts.get(status) ?? 0,
    color: projectStatusColors[status],
  }));

  const rawTasks = tasksResult.data ?? [];
  const taskProjectIds = [...new Set(rawTasks.map((task) => task.project_id))];
  const taskProjectsResult = taskProjectIds.length
    ? await supabase.from("projects").select("id, name, status").eq("organization_id", organizationId).in("id", taskProjectIds)
    : { data: [], error: null };
  if (taskProjectsResult.error) throw new Error("Não foi possível relacionar as próximas tarefas.");
  const taskProjects = new Map((taskProjectsResult.data ?? []).map((project) => [project.id, project]));
  const tasks: DashboardTask[] = rawTasks.flatMap((task) => {
    const project = taskProjects.get(task.project_id);
    if (!project || project.status === "completed" || project.status === "cancelled") return [];
    return [{
      id: task.id,
      projectId: task.project_id,
      projectName: project.name,
      title: task.title,
      status: task.status as ProjectTaskStatus,
      priority: task.priority as ProjectTaskPriority,
      dueDate: task.due_date as string,
    }];
  });

  const recentProjects: DashboardActivity[] = (recentProjectsResult.data ?? []).map((project) => ({
    id: `project-${project.id}`,
    kind: "project",
    title: project.name,
    meta: "Projeto atualizado",
    href: `/projetos/${project.id}`,
    status: project.status as ProjectStatus,
    statusLabel: projectStatusLabels[project.status as ProjectStatus],
    updatedAt: project.updated_at,
  }));
  const recentProposals: DashboardActivity[] = (recentProposalsResult.data ?? []).map((proposal) => ({
    id: `proposal-${proposal.id}`,
    kind: "proposal",
    title: proposal.title,
    meta: `${proposal.code} · Proposta atualizada`,
    href: `/propostas/${proposal.id}`,
    status: proposal.status as ProposalStatus,
    statusLabel: proposalStatusLabels[proposal.status as ProposalStatus],
    updatedAt: proposal.updated_at,
  }));
  const recentActivity = [...recentProjects, ...recentProposals]
    .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime())
    .slice(0, 5);

  const draft = draftProposalsResult.count ?? 0;
  const closed = Math.max(0, proposalIndicators.total - draft - proposalIndicators.active - proposalIndicators.approved);

  return {
    activeClients: activeClientsResult.count ?? 0,
    leads: leadsResult.count ?? 0,
    openOpportunities: openOpportunitiesResult.count ?? 0,
    activeProjects: projectSummary.counts.get("in_progress") ?? 0,
    projectsAttention: (projectSummary.counts.get("paused") ?? 0) + (projectSummary.counts.get("awaiting_client") ?? 0),
    overdueProjects: projectSummary.overdue,
    projectStatuses: projectStatusData,
    proposals: {
      total: proposalIndicators.total,
      draft,
      active: proposalIndicators.active,
      approved: proposalIndicators.approved,
      closed,
      approvedValue: proposalIndicators.approvedValue,
    },
    tasks,
    recentActivity,
  };
}
