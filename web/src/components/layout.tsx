import {
  BotMessageSquare, CalendarRange, ChevronsUpDown, Copy, FileText, FolderKanban, LayoutDashboard,
  ListTree, Moon, Network, Plus, ShieldAlert, Sun, Users,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { NewProjectDialog } from "@/components/new-project";
import { RagBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tip } from "@/components/ui/misc";
import * as Popover from "@radix-ui/react-popover";
import { api, useDashboard, useMeta, useProjects } from "@/lib/api";
import { useProjectCtx } from "@/lib/context";
import { cn, fmtDate } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

export const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "schedule", label: "Schedule", icon: CalendarRange },
  { id: "board", label: "Board", icon: FolderKanban },
  { id: "team", label: "Team", icon: Users },
  { id: "risks", label: "Risks", icon: ShieldAlert },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "plan", label: "Plan", icon: ListTree },
  { id: "assistant", label: "Assistant", icon: BotMessageSquare },
  { id: "architecture", label: "Architecture", icon: Network },
];

function useDarkMode() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("theme") === "dark"; } catch { return false; }
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch { /* private mode */ }
  }, [dark]);
  return [dark, setDark] as const;
}

function ProjectSwitcher() {
  const { pid, openProject } = useProjectCtx();
  const { data: projects = [] } = useProjects();
  const [open, setOpen] = useState(false);
  const current = projects.find((p) => p.id === pid);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button className="flex w-full items-center gap-2 rounded-md border bg-background px-2.5 py-2 text-left text-sm shadow-sm hover:bg-accent">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-primary/10 text-xs font-bold text-primary">
            {current?.name[0] ?? "?"}</div>
          <span className="flex-1 truncate font-medium">{current?.name ?? "Select project"}</span>
          <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={6}
          className="z-50 w-64 rounded-lg border bg-popover p-1 shadow-lg animate-in fade-in-0 zoom-in-95">
          <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Projects</div>
          {projects.map((p) => (
            <button key={p.id} onClick={() => { setOpen(false); openProject(p.id, p.status_date ?? undefined); }}
              className={cn("flex w-full flex-col rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent",
                p.id === pid && "bg-accent")}>
              <span className="truncate font-medium">{p.name}</span>
              <span className="text-xs text-muted-foreground">{fmtDate(p.start)} – {fmtDate(p.end, true)} · {p.tasks} tasks</span>
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Sidebar({ onNew }: { onNew: () => void }) {
  const { pid, view, go } = useProjectCtx();
  const [dark, setDark] = useDarkMode();
  const { data: meta } = useMeta();
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r bg-sidebar md:flex">
      <div className="flex h-14 items-center gap-2 px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <svg viewBox="0 0 32 32" className="h-4 w-4"><path d="M7 9h18M7 16h12M7 23h15" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" /></svg>
        </div>
        <span className="font-semibold tracking-tight">PM-Agent</span>
      </div>
      <div className="px-3"><ProjectSwitcher /></div>
      <nav className="mt-4 flex flex-col gap-0.5 px-3">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button key={id} disabled={!pid} onClick={() => go(id)}
            className={cn("flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors disabled:opacity-40",
              view === id && pid ? "bg-background font-medium text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:bg-accent hover:text-foreground")}>
            <Icon className="h-4 w-4" />{label}
          </button>
        ))}
      </nav>
      <div className="mt-auto space-y-3 p-3">
        <Button variant="outline" className="w-full justify-start" onClick={onNew}><Plus />New project</Button>
        <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
          <Tip content={<>Model: {meta?.model}<br />This server session: {meta?.llm.calls ?? 0} LLM calls</>}>
            <span className="truncate">{meta ? `${meta.model.split("/").pop()} · $${meta.llm.cost_usd.toFixed(2)}` : "…"}</span>
          </Tip>
          <button onClick={() => setDark(!dark)} className="rounded p-1 hover:bg-accent" aria-label="Toggle theme">
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
}

function Topbar() {
  const { pid, view, asOf, setAsOf, openProject } = useProjectCtx();
  const { data, isFetching } = useDashboard(pid, asOf);
  const qc = useQueryClient();
  const title = NAV.find((n) => n.id === view)?.label ?? "";
  const duplicate = async () => {
    if (!pid || !data) return;
    const r = await api.copy(pid);
    await qc.invalidateQueries({ queryKey: ["projects"] });
    openProject(r.project_id);
  };
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/80 px-6 backdrop-blur">
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="truncate text-muted-foreground">{data?.name}</span>
        <span className="text-muted-foreground/50">/</span>
        <span className="font-medium">{title}</span>
        {data?.summary && <RagBadge rag={data.summary.rag} />}
        {isFetching && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />}
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Tip content="Duplicate this project (for what-if changes)">
          <Button variant="ghost" size="icon" onClick={duplicate} disabled={!pid}><Copy /></Button>
        </Tip>
        <Tip content="Status date: progress cut-off used for forecasts, risks and reports">
          <div className="flex items-center gap-2 rounded-md border px-2 shadow-sm">
            <span className="text-xs text-muted-foreground">Status date</span>
            <Input type="date" value={asOf} onChange={(e) => e.target.value && setAsOf(e.target.value)}
              className="h-8 w-[130px] border-0 px-0 shadow-none focus-visible:ring-0" />
          </div>
        </Tip>
      </div>
    </header>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [newOpen, setNewOpen] = useState(false);
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar onNew={() => setNewOpen(true)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Topbar />
        <main className="flex-1 px-6 py-6">{children}</main>
      </div>
      <NewProjectDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  );
}
