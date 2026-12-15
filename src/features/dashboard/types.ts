import type { IconName } from "@/components/ui/icon";
import type { ProjectStatus, ProjectTaskPriority, ProjectTaskStatus } from "@/features/projects/types";
import type { ProposalStatus } from "@/features/proposals/types";

export type MetricTone = "brand" | "positive" | "warning" | "neutral";

export type Metric = {
  label: string;
  value: string;
  detail: string;
  icon: IconName;
  href: string;
  tone?: MetricTone;
};

export type DashboardProjectStatus = {
  status: ProjectStatus;
  label: string;
  value: number;
  color: string;
};

export type DashboardProposalSummary = {
  total: number;
  draft: number;
  active: number;
  approved: number;
  closed: number;
  approvedValue: number;
};

export type DashboardTask = {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  status: ProjectTaskStatus;
  priority: ProjectTaskPriority;
  dueDate: string;
};

export type DashboardActivity = {
  id: string;
  kind: "project" | "proposal";
  title: string;
  meta: string;
  href: string;
  status: ProjectStatus | ProposalStatus;
  statusLabel: string;
  updatedAt: string;
};

export type DashboardData = {
  activeClients: number;
  leads: number;
  openOpportunities: number;
  activeProjects: number;
  projectsAttention: number;
  overdueProjects: number;
  projectStatuses: DashboardProjectStatus[];
  proposals: DashboardProposalSummary;
  tasks: DashboardTask[];
  recentActivity: DashboardActivity[];
};
