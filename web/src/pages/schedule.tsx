import { ChevronDown, ChevronRight, Flame, Minus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { STATUS_LABEL } from "@/components/status";
import { TaskDialog } from "@/components/task-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, Tip } from "@/components/ui/misc";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Dashboard, Task } from "@/lib/api";
import { cn, fmtDate, isoDate, parseDate } from "@/lib/utils";

const LABEL_W = 320;
const ROW_H = 34;
const DAY = 86_400_000;

function barColor(t: Task) {
  if (t.status === "done") return "bg-emerald-500/80";
  if (t.status === "blocked") return "bg-rose-600";
  return t.critical ? "bg-crit" : "bg-primary";
}

export function Schedule({ data }: { data: Dashboard }) {
  const [dayW, setDayW] = useState(14);
  const [critOnly, setCritOnly] = useState(false);
  const [who, setWho] = useState("all");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<Task | null>(null);

  const { start, days, months, weeks } = useMemo(() => {
    const dates: string[] = [data.input.start_date, data.input.end_date];
    for (const t of data.tasks) for (const d of [t.early_start, t.early_finish, t.baseline_start, t.baseline_finish]) if (d) dates.push(d);
    for (const m of data.milestones) dates.push(m.target);
    const min = parseDate(dates.reduce((a, b) => (a < b ? a : b)));
    min.setDate(min.getDate() - ((min.getDay() + 6) % 7));          // back to Monday
    const max = parseDate(dates.reduce((a, b) => (a > b ? a : b)));
    const days = Math.ceil((max.getTime() - min.getTime()) / DAY) + 10;
    const months: { label: string; x: number }[] = [];
    const weeks: { label: string; x: number }[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(min.getTime() + i * DAY);
      if (d.getDate() === 1 || i === 0) months.push({ label: d.toLocaleString("en-US", { month: "long", year: "numeric" }), x: i });
      if (d.getDay() === 1) weeks.push({ label: String(d.getDate()), x: i });
    }
    return { start: min, days, months, weeks };
  }, [data]);

  const x = (s: string) => Math.round((parseDate(s).getTime() - start.getTime()) / DAY) * dayW;
  const width = days * dayW;

  const tasks = data.tasks.filter((t) => (!critOnly || t.critical) && (who === "all" || t.assignee === who));
  const groups = data.branches.map((b) => ({
    ...b,
    tasks: tasks.filter((t) => t.branch === b.id).sort((a, c) => (a.early_start ?? "").localeCompare(c.early_start ?? "")),
    all: data.tasks.filter((t) => t.branch === b.id),
  })).filter((g) => g.tasks.length);

  const statusX = x(data.as_of);
  const deadlineX = x(data.input.end_date) + dayW;
  const today = isoDate(new Date());

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Schedule</h1>
          <p className="text-sm text-muted-foreground">
            Finish {fmtDate(data.schedule?.finish, true)} · {data.schedule?.critical_path.length} critical tasks ·
            {data.schedule?.resource_leveled ? " resource-leveled" : " not leveled"}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant={critOnly ? "default" : "outline"} size="sm" onClick={() => setCritOnly(!critOnly)}><Flame />Critical path</Button>
          <Select value={who} onValueChange={setWho}>
            <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Everyone</SelectItem>
              {data.team.map((m) => <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex items-center rounded-md border shadow-sm">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDayW(Math.max(5, dayW - 4))}><Minus /></Button>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDayW(Math.min(40, dayW + 4))}><Plus /></Button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {[["bg-primary", "Has float"], ["bg-crit", "Critical"], ["bg-emerald-500/80", "Done"], ["bg-rose-600", "Blocked"]].map(([c, l]) => (
          <span key={l} className="inline-flex items-center gap-1.5"><span className={cn("h-2.5 w-4 rounded-sm", c)} />{l}</span>))}
        <span className="inline-flex items-center gap-1.5"><span className="h-1 w-4 rounded-sm bg-muted-foreground/40" />Baseline</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-0.5 bg-primary" />Status date</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-0 border-l-2 border-dashed border-rose-500" />Deadline</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rotate-45 bg-amber-500" />Milestone</span>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <div style={{ width: LABEL_W + width }} className="relative">
            {/* header */}
            <div className="sticky top-0 z-20 flex border-b bg-card">
              <div style={{ width: LABEL_W }} className="sticky left-0 z-30 shrink-0 border-r bg-card px-4 py-2 text-xs font-medium text-muted-foreground">
                Task</div>
              <div className="relative" style={{ width, height: 52 }}>
                {months.map((m) => <div key={m.x} className="absolute top-1.5 whitespace-nowrap pl-1.5 text-xs font-medium" style={{ left: m.x * dayW }}>{m.label}</div>)}
                {weeks.map((w) => <div key={w.x} className="absolute bottom-1 text-[10px] text-muted-foreground" style={{ left: w.x * dayW + 2 }}>{dayW >= 9 ? w.label : ""}</div>)}
                {data.milestones.map((m) => (
                  <Tip key={m.name} content={<><b>{m.name}</b><br />Target {fmtDate(m.target, true)}{m.forecast && <><br />Forecast {fmtDate(m.forecast, true)}</>}</>}>
                    <div className={cn("absolute top-[22px] h-2.5 w-2.5 -translate-x-1/2 rotate-45 cursor-default ring-2 ring-card",
                      m.status === "missed" ? "bg-rose-500" : m.status === "late" ? "bg-amber-500" : m.status.startsWith("done") ? "bg-emerald-500" : "bg-amber-400")}
                      style={{ left: x(m.target) + dayW / 2 }} />
                  </Tip>))}
              </div>
            </div>

            {/* grid lines */}
            <div className="pointer-events-none absolute bottom-0 top-[53px]" style={{ left: LABEL_W, width }}>
              {weeks.map((w) => <div key={w.x} className="absolute bottom-0 top-0 border-l border-border/60" style={{ left: w.x * dayW }} />)}
              {data.milestones.map((m) => <div key={m.name} className="absolute bottom-0 top-0 border-l border-dotted border-amber-500/50" style={{ left: x(m.target) + dayW / 2 }} />)}
              <div className="absolute bottom-0 top-0 z-10 w-0.5 bg-primary/80" style={{ left: statusX }} />
              <div className="absolute bottom-0 top-0 z-10 border-l-2 border-dashed border-rose-500/80" style={{ left: deadlineX }} />
              {today !== data.as_of && <div className="absolute bottom-0 top-0 border-l border-foreground/20" style={{ left: x(today) }} />}
            </div>

            {/* rows */}
            {groups.map((g) => {
              const done = g.all.reduce((a, t) => a + t.effort_days * t.percent / 100, 0);
              const total = g.all.reduce((a, t) => a + t.effort_days, 0);
              const s = g.tasks.map((t) => t.early_start!).reduce((a, b) => (a < b ? a : b));
              const f = g.tasks.map((t) => t.early_finish!).reduce((a, b) => (a > b ? a : b));
              return (
                <div key={g.id}>
                  <div className="flex border-b bg-muted/40" style={{ height: ROW_H }}>
                    <button style={{ width: LABEL_W }} onClick={() => setCollapsed({ ...collapsed, [g.id]: !collapsed[g.id] })}
                      className="sticky left-0 z-10 flex shrink-0 items-center gap-1.5 border-r bg-muted/40 px-3 text-left text-xs font-semibold backdrop-blur">
                      {collapsed[g.id] ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      <span className="truncate">{g.id} {g.name}</span>
                      <span className="ml-auto font-normal text-muted-foreground">{total ? Math.round(100 * done / total) : 0}%</span>
                    </button>
                    <div className="relative" style={{ width }}>
                      <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-foreground/25"
                        style={{ left: x(s), width: x(f) - x(s) + dayW }} />
                    </div>
                  </div>
                  {!collapsed[g.id] && g.tasks.map((t) => {
                    const left = x(t.early_start!);
                    const w = Math.max(dayW * 0.6, x(t.early_finish!) - left + dayW);
                    const bl = t.baseline_start && t.baseline_finish ? { l: x(t.baseline_start), w: x(t.baseline_finish) - x(t.baseline_start) + dayW } : null;
                    return (
                      <div key={t.id} className="group flex border-b hover:bg-accent/40" style={{ height: ROW_H }}>
                        <button style={{ width: LABEL_W }} onClick={() => setOpen(t)}
                          className="sticky left-0 z-10 flex shrink-0 items-center gap-2 border-r bg-card px-3 pl-8 text-left text-xs group-hover:bg-accent">
                          <span className="w-10 shrink-0 font-mono text-muted-foreground">{t.id}</span>
                          <span className="min-w-0 flex-1 truncate">{t.name}</span>
                          <Avatar name={t.assignee} size="sm" />
                        </button>
                        <div className="relative" style={{ width }}>
                          {bl && <div className="absolute bottom-[5px] h-[3px] rounded-full bg-muted-foreground/35" style={{ left: bl.l, width: bl.w }} />}
                          <Tip content={<div className="space-y-0.5">
                            <div className="font-semibold">{t.id} {t.name}</div>
                            <div>{fmtDate(t.early_start)} → {fmtDate(t.early_finish)} · {t.work_days} working days</div>
                            <div>{t.assignee ?? "Unassigned"} · {STATUS_LABEL[t.status]} · {t.percent}%</div>
                            <div>Float {t.total_float} d{t.critical ? " · critical" : ""}</div>
                            {t.baseline_finish && t.early_finish! > t.baseline_finish && t.status !== "done" &&
                              <div className="text-amber-600">Slips {fmtDate(t.baseline_finish)} → {fmtDate(t.early_finish)}</div>}
                          </div>}>
                            <button onClick={() => setOpen(t)}
                              className={cn("absolute top-[7px] h-[17px] overflow-hidden rounded-[5px] shadow-sm ring-1 ring-black/5 transition-transform hover:scale-y-110", barColor(t))}
                              style={{ left, width: w }}>
                              {t.status !== "done" && t.percent > 0 && <div className="h-full bg-black/25" style={{ width: `${t.percent}%` }} />}
                              {w > 60 && <span className="absolute inset-0 truncate px-1.5 text-left text-[10px] font-medium leading-[17px] text-white">{t.name}</span>}
                            </button>
                          </Tip>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
      <TaskDialog task={open} data={data} asOf={data.as_of} onClose={() => setOpen(null)} />
    </div>
  );
}
