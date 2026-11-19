import { Badge } from "@/components/ui/badge";
import type { Rag, TaskStatus } from "@/lib/api";

export function RagBadge({ rag, large }: { rag: Rag; large?: boolean }) {
  const label = { red: "At risk", amber: "Needs attention", green: "On track" }[rag];
  const variant = { red: "red", amber: "amber", green: "green" }[rag] as "red" | "amber" | "green";
  const dot = { red: "bg-rose-500", amber: "bg-amber-500", green: "bg-emerald-500" }[rag];
  return (
    <Badge variant={variant} className={large ? "px-2.5 py-1 text-sm" : ""}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </Badge>
  );
}

export const STATUS_LABEL: Record<TaskStatus, string> = {
  not_started: "To do", in_progress: "In progress", blocked: "Blocked", done: "Done",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const v = { not_started: "secondary", in_progress: "blue", blocked: "red", done: "green" }[status] as
    "secondary" | "blue" | "red" | "green";
  return <Badge variant={v}>{STATUS_LABEL[status]}</Badge>;
}

const MS: Record<string, [string, "green" | "red" | "amber" | "blue" | "secondary"]> = {
  done: ["Done", "green"], done_late: ["Done late", "amber"], on_track: ["On track", "blue"],
  late: ["Late", "amber"], missed: ["Missed", "red"], no_tasks: ["—", "secondary"], planned: ["Planned", "secondary"],
};
export function MilestoneBadge({ status }: { status: string }) {
  const [label, v] = MS[status] ?? [status, "secondary"];
  return <Badge variant={v}>{label}</Badge>;
}
