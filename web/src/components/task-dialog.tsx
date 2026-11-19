import { AlertTriangle, CalendarDays, Flame, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Avatar, Slider } from "@/components/ui/misc";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, type Dashboard, type Task, type TaskStatus, useProjectMutation } from "@/lib/api";
import { fmtDate } from "@/lib/utils";

export function TaskDialog({ task, data, asOf, onClose }: {
  task: Task | null; data: Dashboard; asOf: string; onClose: () => void;
}) {
  const [status, setStatus] = useState<TaskStatus>("not_started");
  const [percent, setPercent] = useState(0);
  const [start, setStart] = useState("");
  const [finish, setFinish] = useState("");
  const [note, setNote] = useState("");
  const [assignee, setAssignee] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    if (!task) return;
    setStatus(task.status); setPercent(task.percent); setStart(task.actual_start ?? "");
    setFinish(task.actual_finish ?? ""); setNote(""); setAssignee(task.assignee ?? ""); setWarnings([]);
  }, [task]);

  const save = useProjectMutation(async () => {
    if (!task) return;
    if (assignee && assignee !== task.assignee) await api.assign(data.id, task.id, assignee, asOf);
    const body: Record<string, unknown> = { as_of: asOf };
    if (status !== task.status) body.status = status;
    if (percent !== task.percent) body.percent = percent;
    if (start && start !== task.actual_start) body.actual_start = start;
    if (finish && finish !== task.actual_finish) body.actual_finish = finish;
    if (note.trim()) body.note = note.trim();
    if (Object.keys(body).length > 1) {
      const r = await api.updateTask(data.id, task.id, body);
      setWarnings(r.warnings);
      if (r.warnings.length) return;
    }
    onClose();
  });

  if (!task) return null;
  const deps = task.depends_on.map((d) => data.tasks.find((t) => t.id === d)).filter(Boolean) as Task[];

  return (
    <Dialog open={!!task} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{task.id}</span>
            <StatusBadge status={task.status} />
            {task.critical && <span className="inline-flex items-center gap-1 text-crit"><Flame className="h-3 w-3" />Critical path</span>}
          </div>
          <DialogTitle className="text-lg">{task.name}</DialogTitle>
          <DialogDescription className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />
              {fmtDate(task.early_start)} → {fmtDate(task.early_finish)}</span>
            <span>Baseline {fmtDate(task.baseline_start)} → {fmtDate(task.baseline_finish)}</span>
            <span>{task.effort_days} person-days{task.skill && ` · ${task.skill}`}</span>
            <span>Float {task.total_float ?? "—"} d</span>
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => {
              setStatus(v as TaskStatus);
              if (v === "done") setPercent(100);
              if (v === "not_started") setPercent(0);
            }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="not_started">To do</SelectItem>
                <SelectItem value="in_progress">In progress</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
                <SelectItem value="done">Done</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1">Assignee {task.locked && <Lock className="h-3 w-3" />}</Label>
            <Select value={assignee} onValueChange={setAssignee}>
              <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
              <SelectContent>
                {data.team.map((m) => (
                  <SelectItem key={m.name} value={m.name}>
                    <span className="flex items-center gap-2"><Avatar name={m.name} size="sm" />{m.name}
                      <span className="text-muted-foreground">· {m.role}</span></span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-2">
            <div className="flex justify-between"><Label>Progress</Label><span className="text-sm font-semibold tabular-nums">{percent}%</span></div>
            <Slider value={[percent]} min={0} max={100} step={5} onValueChange={([v]) => {
              setPercent(v);
              if (v === 100) setStatus("done");
              else if (v > 0 && status === "not_started") setStatus("in_progress");
            }} />
          </div>
          <div className="space-y-1.5"><Label>Actual start</Label>
            <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Actual finish</Label>
            <Input type="date" value={finish} onChange={(e) => setFinish(e.target.value)} /></div>
          <div className="col-span-2 space-y-1.5"><Label>Add a note</Label>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder={status === "blocked" ? "What is it waiting on?" : "Optional"} /></div>
        </div>

        {deps.length > 0 && (
          <div className="space-y-1.5">
            <Label>Depends on</Label>
            <div className="flex flex-wrap gap-1.5">{deps.map((d) => (
              <span key={d.id} className="rounded-md border px-2 py-0.5 text-xs">
                <span className="font-mono text-muted-foreground">{d.id}</span> {d.name}
                {d.status === "done" ? " (done)" : ""}</span>))}</div>
          </div>
        )}
        {task.notes && (
          <div className="space-y-1.5"><Label>Notes</Label>
            <pre className="whitespace-pre-wrap rounded-md bg-muted p-3 font-sans text-xs">{task.notes}</pre></div>
        )}
        {warnings.length > 0 && (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
            {warnings.map((w) => <div key={w} className="flex gap-2"><AlertTriangle className="h-3.5 w-3.5 shrink-0" />{w}</div>)}
            <div className="mt-1 opacity-80">Saved anyway.</div>
          </div>
        )}
        {save.error && <div className="text-xs text-destructive">{String(save.error.message)}</div>}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{warnings.length ? "Close" : "Cancel"}</Button>
          {!warnings.length && <Button onClick={() => save.mutate(undefined)} disabled={save.isPending}>
            {save.isPending ? "Saving…" : `Save · as of ${fmtDate(asOf)}`}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
