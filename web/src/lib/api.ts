import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// ---------- types (mirror src/pm_agent/api.py) ----------

export type Rag = "red" | "amber" | "green";
export type TaskStatus = "not_started" | "in_progress" | "blocked" | "done";

export interface Member { name: string; role: string; skills: string[]; hours_per_week: number }
export interface ProjectInput {
  name: string; description: string; budget: number; start_date: string; end_date: string;
  team: Member[]; holidays?: string[];
}
export interface Task {
  id: string; name: string; assignee: string | null; skill: string; status: TaskStatus;
  percent: number; effort_days: number; work_days: number; depends_on: string[]; branch: string;
  early_start: string | null; early_finish: string | null;
  baseline_start: string | null; baseline_finish: string | null;
  actual_start: string | null; actual_finish: string | null;
  total_float: number | null; critical: boolean; notes: string; locked: boolean;
}
export interface Summary {
  rag: Rag; percent_complete: number; planned_percent: number; spi: number | null; sv: number;
  forecast_finish: string; baseline_finish: string | null; slip_workdays: number; deadline: string;
  earned_usd: number; counts: { done: number; in_progress: number; blocked: number; total: number };
}
export interface Milestone {
  name: string; target: string; forecast: string | null; status: string;
  tasks_done: number; tasks_total: number;
}
export interface TeamMember {
  name: string; role: string; skills: string[]; fte: number; tasks: number; open: number;
  total: number; remaining: number; capacity: number; load: number | null;
}
export interface Risk {
  id: string; title: string; description: string; category: string; probability: number;
  impact: number; mitigation: string; owner: string; source: string; status: string;
  evidence: string; score: number; level: "high" | "medium" | "low";
}
export interface ReportMeta { as_of: string; rag: Rag; model: string; created_at: string; issues: number }
export interface WbsNode { id: string; name: string; description: string; effort: number | null; children: WbsNode[] }
export interface Charter {
  purpose: string; objectives: string[]; success_criteria: string[]; stakeholders: string[];
  milestones: { name: string; target_date: string | null; description: string }[];
  budget_summary: string; assumptions: string[]; constraints: string[];
}
export interface Scope { in_scope: string[]; out_of_scope: string[]; deliverables: string[]; acceptance_criteria: string[] }
export interface DesignComponent {
  id: string; name: string; tech: string; responsibility: string; wbs_ids: string[];
  kind: "client" | "edge" | "service" | "worker" | "database" | "cache" | "queue" | "storage" | "external";
}
export interface DesignConnection { source: string; target: string; label: string }
export interface SystemDesign {
  summary: string; components: DesignComponent[]; connections: DesignConnection[]; model: string; created_at: string;
}
export interface Dashboard {
  id: string; name: string; as_of: string; input: ProjectInput;
  schedule: {
    start: string; finish: string; duration_workdays: number; critical_path: string[];
    overrun_workdays: number; status_date: string | null; baseline_finish: string | null;
    resource_leveled: boolean;
  } | null;
  summary: Summary | null; milestones: Milestone[];
  attention: { blocked: string[]; overdue: string[]; slipping: string[]; upcoming: string[] };
  branches: { id: string; name: string }[]; tasks: Task[]; team: TeamMember[];
  utilization: { weeks: string[]; rows: Record<string, number[]> };
  risks: Risk[]; reports: ReportMeta[]; charter: Charter | null; scope: Scope | null; wbs: WbsNode[];
  design: SystemDesign | null;
}
export interface ProjectListItem {
  id: string; name: string; updated_at: string; start: string; end: string; tasks: number;
  status_date: string | null;
}
export interface HistoryPoint {
  as_of: string; percent_complete: number; planned_percent: number; spi: number | null; forecast_finish: string;
}
export interface Report { as_of: string; rag: Rag; markdown: string; model: string; grounding_issues: string[] }

// ---------- fetch ----------

export class ApiError extends Error {}

/** FastAPI 422 details -> readable sentences, e.g. "Team 1 hours per week: ...". */
function formatValidation(detail: unknown): string {
  if (!Array.isArray(detail)) return JSON.stringify(detail);
  return detail.map((d: { loc?: (string | number)[]; msg?: string }) => {
    const where = (d.loc ?? []).filter((x) => x !== "body" && x !== "input")
      .map((x) => (typeof x === "number" ? String(x + 1) : x.replace(/_/g, " "))).join(" ");
    const msg = (d.msg ?? "invalid value").replace(/^Value error, /, "").replace(/_/g, " ");
    return where ? `${where[0].toUpperCase()}${where.slice(1)}: ${msg}` : msg[0].toUpperCase() + msg.slice(1);
  }).join(" · ");
}

async function req<T>(method: string, url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) {
    let detail = r.statusText;
    try {
      const j = await r.json();
      detail = typeof j.detail === "string" ? j.detail : formatValidation(j.detail);
    } catch { /* not JSON */ }
    throw new ApiError(detail);
  }
  return r.json();
}

export const api = {
  meta: () => req<{ model: string; llm: { calls: number; cost_usd: number }; today: string }>("GET", "/api/meta"),
  projects: () => req<ProjectListItem[]>("GET", "/api/projects"),
  project: (id: string, asOf: string) => req<Dashboard>("GET", `/api/projects/${id}?as_of=${asOf}`),
  history: (id: string) => req<HistoryPoint[]>("GET", `/api/projects/${id}/history`),
  updateTask: (id: string, tid: string, body: Record<string, unknown>) =>
    req<{ warnings: string[] }>("PATCH", `/api/projects/${id}/tasks/${tid}`, body),
  assign: (id: string, tid: string, member: string | null, asOf: string) =>
    req<{ finish: string }>("POST", `/api/projects/${id}/tasks/${tid}/assign`, { member, as_of: asOf }),
  level: (id: string, asOf: string) =>
    req<{ finish_before: string; finish_after: string }>("POST", `/api/projects/${id}/level`, { as_of: asOf }),
  assess: (id: string, asOf: string, refresh = false) =>
    req<Record<string, number>>("POST", `/api/projects/${id}/risks/assess`, { as_of: asOf, refresh }),
  createReport: (id: string, asOf: string) => req<Report>("POST", `/api/projects/${id}/reports`, { as_of: asOf }),
  report: (id: string, asOf: string) => req<Report>("GET", `/api/projects/${id}/reports/${asOf}`),
  design: (id: string) => req<SystemDesign>("POST", `/api/projects/${id}/design`, {}),
  chat: (id: string, sessionId: string, message: string, asOf: string) =>
    req<{ answer: string; actions: string[] }>("POST", `/api/projects/${id}/chat`,
      { session_id: sessionId, message, as_of: asOf }),
  createProject: (input: ProjectInput) => req<{ job_id: string }>("POST", "/api/projects", { input }),
  job: (jid: string) => req<{ status: "running" | "done" | "error"; result: { project_id: string } | null; error: string | null }>(
    "GET", `/api/jobs/${jid}`),
  copy: (id: string, name?: string) =>
    req<{ project_id: string }>("POST", `/api/projects/${id}/copy${name ? `?name=${encodeURIComponent(name)}` : ""}`),
  remove: (id: string) => req<{ ok: boolean }>("DELETE", `/api/projects/${id}`),
};

// ---------- hooks ----------

export const useProjects = () => useQuery({ queryKey: ["projects"], queryFn: api.projects });
export const useMeta = () => useQuery({ queryKey: ["meta"], queryFn: api.meta, refetchInterval: 15_000 });
export const useDashboard = (id: string | undefined, asOf: string) =>
  useQuery({ queryKey: ["project", id, asOf], queryFn: () => api.project(id!, asOf), enabled: !!id,
    placeholderData: (prev) => prev });
export const useHistory = (id: string | undefined) =>
  useQuery({ queryKey: ["history", id], queryFn: () => api.history(id!), enabled: !!id });

/** Mutation that refreshes project data afterwards. */
export function useProjectMutation<A, R>(fn: (a: A) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project"] });
      qc.invalidateQueries({ queryKey: ["history"] });
      qc.invalidateQueries({ queryKey: ["meta"] });
    },
  });
}
