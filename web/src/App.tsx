import { FolderKanban, Plus } from "lucide-react";
import { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/layout";
import { NewProjectDialog } from "@/components/new-project";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { useDashboard, useProjects } from "@/lib/api";
import { useProjectCtx } from "@/lib/context";
import { Architecture } from "@/pages/architecture";
import { Assistant } from "@/pages/assistant";
import { Board } from "@/pages/board";
import { Overview } from "@/pages/overview";
import { Plan } from "@/pages/plan";
import { Reports } from "@/pages/reports";
import { Risks } from "@/pages/risks";
import { Schedule } from "@/pages/schedule";
import { Team } from "@/pages/team";

const PAGES = { overview: Overview, schedule: Schedule, board: Board, team: Team, risks: Risks,
  reports: Reports, plan: Plan, assistant: Assistant, architecture: () => <Architecture /> } as const;

function ProjectPage() {
  const { pid, view, asOf } = useProjectCtx();
  const { data, error, isLoading } = useDashboard(pid, asOf);
  const Page = PAGES[view as keyof typeof PAGES] ?? Overview;
  return (
    <Layout>
      {error ? <div className="text-sm text-destructive">{error.message}</div>
        : isLoading || !data ? (
          <div className="space-y-4"><Skeleton className="h-8 w-1/3" />
            <div className="grid grid-cols-5 gap-4">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
            <Skeleton className="h-72" /></div>
        ) : <Page data={data} />}
    </Layout>
  );
}

function Home() {
  const { data: projects, isLoading } = useProjects();
  const [open, setOpen] = useState(false);
  if (isLoading) return null;
  if (projects && projects.length) {
    const p = projects[0];
    return <Navigate to={`/p/${p.id}/overview?asOf=${p.status_date ?? p.start}`} replace />;
  }
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><FolderKanban className="h-7 w-7" /></div>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome to PM-Agent</h1>
      <p className="max-w-md text-sm text-muted-foreground">Describe a software project and the agent writes the charter, breaks down the work, schedules it, staffs it and tracks it.</p>
      <Button onClick={() => setOpen(true)}><Plus />Create your first project</Button>
      <NewProjectDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/p/:pid/:view?" element={<ProjectPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
