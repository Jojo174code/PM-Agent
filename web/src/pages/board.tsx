import { CalendarDays, Flame, Search } from "lucide-react";
import { useState } from "react";
import { STATUS_LABEL } from "@/components/status";
import { TaskDialog } from "@/components/task-dialog";
import { Input } from "@/components/ui/input";
import { Avatar, Progress } from "@/components/ui/misc";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Dashboard, Task, TaskStatus } from "@/lib/api";
import { cn, fmtDate } from "@/lib/utils";

const COLS: { id: TaskStatus; dot: string }[] = [
  { id: "not_started", dot: "bg-zinc-400" }, { id: "in_progress", dot: "bg-sky-500" },
  { id: "blocked", dot: "bg-rose-500" }, { id: "done", dot: "bg-emerald-500" },
];

function TaskCard({ t, late, onClick }: { t: Task; late: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full rounded-lg border bg-card p-3 text-left shadow-sm transition hover:-translate-y-px hover:shadow-md">
      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <span className="font-mono">{t.id}</span>
        {t.critical && t.status !== "done" && <span className="inline-flex items-center gap-0.5 text-crit"><Flame className="h-3 w-3" />critical</span>}
        {late && <span className="font-medium text-amber-600">overdue</span>}
      </div>
      <div className="mt-1 text-sm font-medium leading-snug">{t.name}</div>
      {t.status === "in_progress" && <Progress value={t.percent} className="mt-2.5 h-1.5" />}
      <div className="mt-3 flex items-center justify-between">
        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
          <CalendarDays className="h-3 w-3" />
          {t.status === "done" ? `Done ${fmtDate(t.actual_finish)}` : `${fmtDate(t.early_start)} – ${fmtDate(t.early_finish)}`}
        </span>
        <Avatar name={t.assignee} size="sm" />
      </div>
    </button>
  );
}

export function Board({ data }: { data: Dashboard }) {
  const [open, setOpen] = useState<Task | null>(null);
  const [q, setQ] = useState("");
  const [who, setWho] = useState("all");
  const overdue = new Set(data.attention.overdue);
  const tasks = data.tasks.filter((t) => (who === "all" || t.assignee === who)
    && (!q || `${t.id} ${t.name}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Board</h1>
          <p className="text-sm text-muted-foreground">Click a card to update progress, status, dates or assignee.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter tasks" className="h-8 w-52 pl-8 text-xs" />
          </div>
          <Select value={who} onValueChange={setWho}>
            <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Everyone</SelectItem>
              {data.team.map((m) => <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-4">
        {COLS.map((c) => {
          const col = tasks.filter((t) => t.status === c.id)
            .sort((a, b) => c.id === "done" ? (b.actual_finish ?? "").localeCompare(a.actual_finish ?? "")
              : (a.early_start ?? "").localeCompare(b.early_start ?? ""));
          return (
            <div key={c.id} className="flex min-h-[200px] flex-col rounded-xl bg-muted/50 p-2">
              <div className="flex items-center gap-2 px-2 py-2 text-xs font-semibold">
                <span className={cn("h-2 w-2 rounded-full", c.dot)} />{STATUS_LABEL[c.id]}
                <span className="ml-auto rounded-full bg-background px-2 py-0.5 font-normal text-muted-foreground">{col.length}</span>
              </div>
              <div className="flex max-h-[calc(100vh-16rem)] flex-col gap-2 overflow-y-auto p-1 scrollbar-thin">
                {col.map((t) => <TaskCard key={t.id} t={t} late={overdue.has(t.id)} onClick={() => setOpen(t)} />)}
              </div>
            </div>
          );
        })}
      </div>
      <TaskDialog task={open} data={data} asOf={data.as_of} onClose={() => setOpen(null)} />
    </div>
  );
}
