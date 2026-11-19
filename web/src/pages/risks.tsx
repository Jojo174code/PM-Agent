import { Bot, Cpu, ShieldAlert, Sparkles } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, Empty, Spinner } from "@/components/ui/misc";
import { api, type Dashboard, type Risk, useProjectMutation } from "@/lib/api";
import { cn } from "@/lib/utils";

const cellColor = (p: number, i: number) => {
  const s = p * i;
  return s >= 15 ? "bg-rose-500/90 text-white" : s >= 8 ? "bg-amber-400/90 text-amber-950" : "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300";
};
const levelBadge = (r: Risk) => <Badge variant={r.level === "high" ? "red" : r.level === "medium" ? "amber" : "green"}>{r.score} · {r.level}</Badge>;

export function Risks({ data }: { data: Dashboard }) {
  const assess = useProjectMutation((refresh: boolean) => api.assess(data.id, data.as_of, refresh));
  const [cell, setCell] = useState<[number, number] | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const open = data.risks.filter((r) => r.status !== "closed");
  const shown = cell ? open.filter((r) => r.probability === cell[0] && r.impact === cell[1]) : open;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Risks</h1>
          <p className="text-sm text-muted-foreground">Rule-based detection from schedule, staffing and progress, plus AI-identified project risks.</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {assess.data && <span className="text-xs text-muted-foreground">
            +{assess.data.rule_new} rule · {assess.data.rule_closed} closed · +{assess.data.llm_new} AI · {assess.data.mitigated} mitigations</span>}
          <Button onClick={() => assess.mutate(false)} disabled={assess.isPending}>
            {assess.isPending ? <Spinner /> : <Sparkles />}{assess.isPending ? "Assessing… (~30s)" : "Assess risks"}</Button>
        </div>
      </div>
      {assess.error && <div className="text-sm text-destructive">{assess.error.message}</div>}

      {open.length === 0 ? (
        <Empty icon={<ShieldAlert className="h-5 w-5" />} title="No risks assessed yet">Run an assessment to detect schedule, staffing and project-specific risks.</Empty>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <Card className="h-fit">
            <CardHeader><CardTitle>Heat map</CardTitle><CardDescription>Probability × impact · click a cell to filter</CardDescription></CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <div className="flex flex-col justify-between py-1 text-[10px] text-muted-foreground [writing-mode:vertical-rl] rotate-180">Probability →</div>
                <div className="flex-1">
                  <div className="grid grid-cols-5 gap-1">
                    {[5, 4, 3, 2, 1].flatMap((p) => [1, 2, 3, 4, 5].map((i) => {
                      const n = open.filter((r) => r.probability === p && r.impact === i).length;
                      const sel = cell && cell[0] === p && cell[1] === i;
                      return (
                        <button key={`${p}${i}`} onClick={() => setCell(sel ? null : [p, i])} disabled={!n}
                          className={cn("flex aspect-square items-center justify-center rounded-md text-sm font-semibold transition",
                            n ? cellColor(p, i) : "bg-muted/60", sel && "ring-2 ring-foreground ring-offset-2 ring-offset-card")}>
                          {n || ""}</button>
                      );
                    }))}
                  </div>
                  <div className="mt-1.5 text-center text-[10px] text-muted-foreground">Impact →</div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                {(["high", "medium", "low"] as const).map((lv) => (
                  <div key={lv} className="rounded-md bg-muted/60 py-2">
                    <div className="text-lg font-semibold">{open.filter((r) => r.level === lv).length}</div>
                    <div className="capitalize text-muted-foreground">{lv}</div>
                  </div>))}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-2">
            {cell && <button className="text-xs text-primary" onClick={() => setCell(null)}>Clear filter (P{cell[0]} × I{cell[1]})</button>}
            {shown.map((r) => (
              <Card key={r.id} className="cursor-pointer p-4 transition hover:shadow-md" onClick={() => setExpanded(expanded === r.id ? null : r.id)}>
                <div className="flex items-start gap-3">
                  {levelBadge(r)}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{r.title}</span>
                      <Badge variant="outline" className="gap-1 font-normal text-muted-foreground">
                        {r.source === "llm" ? <><Bot className="h-3 w-3" />AI</> : <><Cpu className="h-3 w-3" />{r.source.replace(/_/g, " ")}</>}</Badge>
                      <Badge variant="secondary" className="font-normal">{r.category}</Badge>
                    </div>
                    <p className={cn("mt-1 text-sm text-muted-foreground", expanded !== r.id && "line-clamp-2")}>{r.evidence || r.description}</p>
                    {expanded === r.id && r.mitigation && (
                      <div className="mt-3 rounded-md border-l-2 border-primary bg-primary/5 p-3 text-sm">
                        <div className="mb-1 text-xs font-semibold text-primary">Mitigation</div>{r.mitigation}</div>)}
                  </div>
                  {r.owner && <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                    {data.team.some((m) => m.name === r.owner) ? <Avatar name={r.owner} size="sm" /> : null}{r.owner}</div>}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
