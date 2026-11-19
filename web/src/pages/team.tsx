import { RefreshCw, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, Progress, Spinner, Tip } from "@/components/ui/misc";
import { api, type Dashboard, useProjectMutation } from "@/lib/api";
import { cn, fmtDate } from "@/lib/utils";

function heat(v: number) {
  if (v <= 0) return "bg-muted";
  if (v > 100.5) return "bg-rose-500 text-white";
  if (v >= 80) return "bg-primary text-primary-foreground";
  if (v >= 50) return "bg-primary/60 text-primary-foreground";
  return "bg-primary/25";
}

export function Team({ data }: { data: Dashboard }) {
  const relevel = useProjectMutation(() => api.level(data.id, data.as_of));
  const { weeks, rows } = data.utilization;
  const skills = new Set(data.team.flatMap((m) => m.skills.map((s) => s.toLowerCase())));
  const gaps = [...new Set(data.tasks.filter((t) => t.status !== "done" && t.skill && !skills.has(t.skill.toLowerCase())).map((t) => t.skill))];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Team</h1>
          <p className="text-sm text-muted-foreground">Load = remaining effort ÷ capacity from {fmtDate(data.as_of)} to the deadline.</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {relevel.data && <span className="text-xs text-muted-foreground">Forecast finish {fmtDate(relevel.data.finish_after, true)}</span>}
          <Button variant="outline" onClick={() => relevel.mutate(undefined)} disabled={relevel.isPending}>
            {relevel.isPending ? <Spinner /> : <RefreshCw />}Re-level remaining work</Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.team.map((m) => {
          const load = m.load == null ? null : m.load * 100;
          const over = load != null && load > 100;
          return (
            <Card key={m.name} className="p-5">
              <div className="flex items-center gap-3">
                <Avatar name={m.name} size="lg" />
                <div className="min-w-0">
                  <div className="font-semibold">{m.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.role} · {Math.round(m.fte * 40)} h/week</div>
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className={cn("text-2xl font-semibold tabular-nums", over && "text-rose-600 dark:text-rose-400")}>
                  {load == null ? "∞" : `${Math.round(load)}%`}</span>
                <span className="text-xs text-muted-foreground">{m.remaining.toFixed(1)} / {m.capacity.toFixed(1)} pd</span>
              </div>
              <Progress value={Math.min(load ?? 100, 100)} className="mt-2"
                indicatorClassName={over ? "bg-rose-500" : (load ?? 0) > 90 ? "bg-amber-500" : "bg-primary"} />
              <div className="mt-3 text-xs text-muted-foreground">{m.open} open of {m.tasks} tasks</div>
              <div className="mt-3 flex flex-wrap gap-1">{m.skills.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}</div>
            </Card>
          );
        })}
      </div>

      {gaps.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5 p-4 text-sm">
          <span className="font-medium">Skill gaps: </span>nobody on the team lists {gaps.map((g, i) => <span key={g}>{i ? ", " : ""}<Badge variant="amber">{g}</Badge></span>)} — those tasks went to whoever could finish earliest.
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Users className="h-4 w-4" />Weekly utilization</CardTitle>
          <CardDescription>Share of each week a person is booked. Leveling keeps everyone at or below 100%.</CardDescription></CardHeader>
        <CardContent className="overflow-x-auto scrollbar-thin">
          <table className="border-separate border-spacing-1 text-[10px]">
            <thead><tr><th />{weeks.map((w) => <th key={w} className="px-0.5 font-normal text-muted-foreground">{fmtDate(w)}</th>)}</tr></thead>
            <tbody>
              {Object.entries(rows).map(([name, vals]) => (
                <tr key={name}>
                  <td className="whitespace-nowrap pr-3 text-xs font-medium">{name}</td>
                  {vals.map((v, i) => (
                    <td key={i}>
                      <Tip content={`${name}, week of ${fmtDate(weeks[i], true)}: ${Math.round(v)}%`}>
                        <div className={cn("flex h-8 w-11 items-center justify-center rounded tabular-nums", heat(v))}>{v > 0 ? Math.round(v) : ""}</div>
                      </Tip>
                    </td>))}
                </tr>))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
