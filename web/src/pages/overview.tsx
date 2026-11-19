import { AlertOctagon, ArrowRight, CalendarClock, CheckCircle2, Clock, Flag, Gauge, Target, TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MilestoneBadge, RagBadge } from "@/components/status";
import { TaskDialog } from "@/components/task-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, Empty, Progress } from "@/components/ui/misc";
import { type Dashboard, type Task, useHistory } from "@/lib/api";
import { cn, daysBetween, fmtDate, money } from "@/lib/utils";

function Kpi({ icon: Icon, label, value, sub, tone }: {
  icon: typeof Gauge; label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "bad" | "good" | "warn";
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Icon className="h-3.5 w-3.5" />{label}</div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      {sub && <div className={cn("mt-1 text-xs", tone === "bad" ? "text-rose-600 dark:text-rose-400"
        : tone === "good" ? "text-emerald-600 dark:text-emerald-400" : tone === "warn" ? "text-amber-600" : "text-muted-foreground")}>{sub}</div>}
    </Card>
  );
}

function ProgressChart({ data }: { data: Dashboard }) {
  const { data: hist = [] } = useHistory(data.id);
  const points = hist.filter((h) => h.as_of <= data.as_of);
  if (points.length < 2) {
    return <Empty icon={<TrendingUp className="h-5 w-5" />} title="Not enough history yet">
      Progress over time appears after two or more weekly status snapshots.</Empty>;
  }
  const rows = points.map((h) => ({ date: fmtDate(h.as_of), Actual: +h.percent_complete.toFixed(1), Planned: +h.planned_percent.toFixed(1) }));
  return (
    <ResponsiveContainer width="100%" height={230}>
      <ComposedChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="actual" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={11} stroke="hsl(var(--muted-foreground))" />
        <YAxis unit="%" tickLine={false} axisLine={false} fontSize={11} stroke="hsl(var(--muted-foreground))" domain={[0, "auto"]} />
        <Tooltip contentStyle={{ background: "hsl(var(--popover))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Line type="monotone" dataKey="Planned" stroke="hsl(var(--muted-foreground))" strokeDasharray="5 4" dot={false} strokeWidth={2} isAnimationActive={false} />
        <Area type="monotone" dataKey="Actual" stroke="hsl(var(--primary))" fill="url(#actual)" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function TaskRow({ t, right, onClick }: { t: Task; right: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-accent">
      <Avatar name={t.assignee} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm"><span className="mr-1.5 font-mono text-xs text-muted-foreground">{t.id}</span>{t.name}</div>
      </div>
      <div className="shrink-0 text-xs text-muted-foreground">{right}</div>
    </button>
  );
}

export function Overview({ data }: { data: Dashboard }) {
  const [open, setOpen] = useState<Task | null>(null);
  const s = data.summary;
  const byId = Object.fromEntries(data.tasks.map((t) => [t.id, t]));
  if (!s) return <Empty title="No baseline yet">Plan and level the project to start tracking.</Empty>;

  const overrun = data.schedule?.overrun_workdays ?? 0;
  const lateDays = daysBetween(s.deadline, s.forecast_finish);
  const attention = [
    ...data.attention.blocked.map((id) => ({ t: byId[id], tag: <Badge variant="red">Blocked</Badge> })),
    ...data.attention.overdue.filter((id) => !data.attention.blocked.includes(id))
      .map((id) => ({ t: byId[id], tag: <span>due {fmtDate(byId[id].baseline_finish)} · {byId[id].percent}%</span> })),
  ];
  const critSlip = data.attention.slipping.filter((id) => byId[id]?.critical && !data.attention.overdue.includes(id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{data.name}</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground line-clamp-2">{data.input.description}</p>
        </div>
        <RagBadge rag={s.rag} large />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card className="col-span-2 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Target className="h-3.5 w-3.5" />Progress</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{s.percent_complete.toFixed(1)}%</span>
            <span className="text-xs text-muted-foreground">vs {s.planned_percent.toFixed(1)}% planned</span>
          </div>
          <Progress value={s.percent_complete} marker={s.planned_percent} className="mt-3 h-2.5"
            indicatorClassName={s.percent_complete + 2 < s.planned_percent ? "bg-amber-500" : "bg-primary"} />
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{s.counts.done}/{s.counts.total} tasks done · {s.counts.in_progress} in progress</span>
            <span>{money(s.earned_usd)} of {money(data.input.budget)} earned</span>
          </div>
        </Card>
        <Kpi icon={Gauge} label="Schedule performance (SPI)" value={s.spi?.toFixed(2) ?? "—"}
          sub={s.spi == null ? "No work planned yet" : s.spi >= 0.95 ? "On pace" : `${Math.round((1 - s.spi) * 100)}% behind plan`}
          tone={s.spi == null ? undefined : s.spi >= 0.95 ? "good" : s.spi >= 0.8 ? "warn" : "bad"} />
        <Kpi icon={CalendarClock} label="Forecast finish" value={fmtDate(s.forecast_finish)}
          sub={<span className="inline-flex items-center gap-1">{s.slip_workdays > 0 ? <TrendingDown className="h-3 w-3" /> : null}
            {s.slip_workdays >= 0 ? "+" : ""}{s.slip_workdays} working days vs baseline</span>}
          tone={s.slip_workdays > 0 ? "warn" : "good"} />
        <Kpi icon={Flag} label="Deadline" value={fmtDate(s.deadline)}
          sub={lateDays > 0 ? `${lateDays} days late (${overrun.toFixed(0)} working days)` : `${-lateDays} days of buffer`}
          tone={lateDays > 0 ? "bad" : "good"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Progress vs plan</CardTitle><CardDescription>Earned % complete at each weekly snapshot</CardDescription></CardHeader>
          <CardContent><ProgressChart data={data} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Milestones</CardTitle></CardHeader>
          <CardContent className="space-y-0">
            <ol className="relative ml-1.5 border-l">
              {data.milestones.map((m) => (
                <li key={m.name} className="mb-4 ml-4 last:mb-0">
                  <span className={cn("absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-card",
                    m.status.startsWith("done") ? "bg-emerald-500" : m.status === "missed" ? "bg-rose-500"
                      : m.status === "late" ? "bg-amber-500" : "bg-sky-500")} />
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-medium leading-snug">{m.name}</div>
                    <MilestoneBadge status={m.status} />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Target {fmtDate(m.target)}{m.forecast && m.forecast !== m.target && <> · forecast <span className={cn(m.forecast > m.target && "font-medium text-amber-600")}>{fmtDate(m.forecast)}</span></>}
                    {m.tasks_total > 0 && <> · {m.tasks_done}/{m.tasks_total}</>}
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2"><AlertOctagon className="h-4 w-4 text-rose-500" />Needs attention</CardTitle>
            <span className="text-xs text-muted-foreground">{attention.length} tasks</span>
          </CardHeader>
          <CardContent className="max-h-80 overflow-y-auto scrollbar-thin">
            {attention.length === 0 && critSlip.length === 0 ? (
              <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-emerald-500" />Nothing blocked or overdue.</div>
            ) : (<>
              {attention.map(({ t, tag }) => <TaskRow key={t.id} t={t} right={tag} onClick={() => setOpen(t)} />)}
              {critSlip.slice(0, 6).map((id) => <TaskRow key={id} t={byId[id]} onClick={() => setOpen(byId[id])}
                right={<span className="text-crit">critical · slips to {fmtDate(byId[id].early_finish)}</span>} />)}
            </>)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4 text-sky-500" />Coming up</CardTitle>
            <span className="text-xs text-muted-foreground">next two weeks</span>
          </CardHeader>
          <CardContent className="max-h-80 overflow-y-auto scrollbar-thin">
            {[...data.tasks.filter((t) => t.status === "in_progress"), ...data.attention.upcoming.map((id) => byId[id])]
              .slice(0, 12).map((t) => (
                <TaskRow key={t.id} t={t} onClick={() => setOpen(t)} right={t.status === "in_progress"
                  ? <span className="inline-flex items-center gap-2"><Progress value={t.percent} className="h-1.5 w-14" />{t.percent}%</span>
                  : <span className="inline-flex items-center gap-1">{fmtDate(t.early_start)}<ArrowRight className="h-3 w-3" />{fmtDate(t.early_finish)}</span>} />
              ))}
          </CardContent>
        </Card>
      </div>
      <TaskDialog task={open} data={data} asOf={data.as_of} onClose={() => setOpen(null)} />
    </div>
  );
}
