import { ChevronDown, ChevronRight, CircleCheck, CircleX, Package, Target } from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import type { Dashboard, WbsNode } from "@/lib/api";
import { fmtDate, money } from "@/lib/utils";

const List = ({ items, icon }: { items: string[]; icon?: React.ReactNode }) => (
  <ul className="space-y-2 text-sm">{items.map((x) => (
    <li key={x} className="flex gap-2">{icon ?? <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />}<span>{x}</span></li>))}</ul>
);

function WbsTree({ nodes, depth = 0 }: { nodes: WbsNode[]; depth?: number }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <div>{nodes.map((n) => {
      const isOpen = open[n.id] ?? depth < 1;
      const leaf = n.children.length === 0;
      const effort = (x: WbsNode): number => x.effort ?? x.children.reduce((a, c) => a + effort(c), 0);
      return (
        <div key={n.id}>
          <button onClick={() => !leaf && setOpen({ ...open, [n.id]: !isOpen })}
            className="flex w-full items-center gap-2 rounded-md py-1.5 pr-2 text-left text-sm hover:bg-accent" style={{ paddingLeft: depth * 20 + 8 }}>
            {leaf ? <span className="w-3.5" /> : isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            <span className="w-12 shrink-0 font-mono text-xs text-muted-foreground">{n.id}</span>
            <span className={leaf ? "" : "font-medium"}>{n.name}</span>
            <span className="ml-auto text-xs tabular-nums text-muted-foreground">{effort(n).toFixed(1)} pd</span>
          </button>
          {!leaf && isOpen && <WbsTree nodes={n.children} depth={depth + 1} />}
        </div>
      );
    })}</div>
  );
}

export function Plan({ data }: { data: Dashboard }) {
  const c = data.charter, s = data.scope;
  if (!c || !s) return <Empty title="No plan">This project has no charter yet.</Empty>;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Project plan</h1>
        <p className="text-sm text-muted-foreground">{money(data.input.budget)} · {fmtDate(data.input.start_date, true)} → {fmtDate(data.input.end_date, true)}</p>
      </div>
      <Tabs defaultValue="charter">
        <TabsList><TabsTrigger value="charter">Charter</TabsTrigger><TabsTrigger value="scope">Scope</TabsTrigger><TabsTrigger value="wbs">Work breakdown</TabsTrigger></TabsList>
        <TabsContent value="charter" className="mt-4 space-y-4">
          <Card className="p-6"><div className="text-xs font-semibold uppercase tracking-wide text-primary">Purpose</div>
            <p className="mt-2 text-sm leading-relaxed">{c.purpose}</p></Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><Target className="h-4 w-4" />Objectives</CardTitle></CardHeader><CardContent><List items={c.objectives} /></CardContent></Card>
            <Card><CardHeader><CardTitle>Success criteria</CardTitle></CardHeader><CardContent><List items={c.success_criteria} icon={<CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />} /></CardContent></Card>
            <Card><CardHeader><CardTitle>Milestones</CardTitle></CardHeader><CardContent className="space-y-3">
              {c.milestones.map((m) => <div key={m.name} className="flex gap-3 text-sm">
                <span className="w-16 shrink-0 text-xs font-medium tabular-nums text-muted-foreground">{fmtDate(m.target_date)}</span>
                <div><div className="font-medium">{m.name}</div><div className="text-xs text-muted-foreground">{m.description}</div></div></div>)}
            </CardContent></Card>
            <Card><CardHeader><CardTitle>Budget</CardTitle></CardHeader><CardContent><p className="text-sm leading-relaxed">{c.budget_summary}</p></CardContent></Card>
            <Card><CardHeader><CardTitle>Stakeholders</CardTitle></CardHeader><CardContent><List items={c.stakeholders} /></CardContent></Card>
            <Card><CardHeader><CardTitle>Assumptions & constraints</CardTitle></CardHeader><CardContent className="space-y-4">
              <List items={c.assumptions} /><div className="border-t" /><List items={c.constraints} /></CardContent></Card>
          </div>
        </TabsContent>
        <TabsContent value="scope" className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card><CardHeader><CardTitle>In scope</CardTitle></CardHeader><CardContent><List items={s.in_scope} icon={<CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />} /></CardContent></Card>
          <Card><CardHeader><CardTitle>Out of scope</CardTitle></CardHeader><CardContent><List items={s.out_of_scope} icon={<CircleX className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />} /></CardContent></Card>
          <Card><CardHeader><CardTitle className="flex items-center gap-2"><Package className="h-4 w-4" />Deliverables</CardTitle></CardHeader><CardContent><List items={s.deliverables} /></CardContent></Card>
          <Card><CardHeader><CardTitle>Acceptance criteria</CardTitle></CardHeader><CardContent><List items={s.acceptance_criteria} /></CardContent></Card>
        </TabsContent>
        <TabsContent value="wbs" className="mt-4">
          <Card className="p-3"><WbsTree nodes={data.wbs} /></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
