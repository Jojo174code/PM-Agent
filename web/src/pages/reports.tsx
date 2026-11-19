import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Download, FileText, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { RagBadge } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, Skeleton, Spinner } from "@/components/ui/misc";
import { api, type Dashboard, useProjectMutation } from "@/lib/api";
import { cn, fmtDate } from "@/lib/utils";

export function Reports({ data }: { data: Dashboard }) {
  const [sel, setSel] = useState<string | null>(data.reports[0]?.as_of ?? null);
  useEffect(() => { if (!sel && data.reports[0]) setSel(data.reports[0].as_of); }, [data.reports, sel]);
  const report = useQuery({ queryKey: ["report", data.id, sel], queryFn: () => api.report(data.id, sel!), enabled: !!sel });
  const gen = useProjectMutation(() => api.createReport(data.id, data.as_of));
  useEffect(() => { if (gen.data) setSel(gen.data.as_of); }, [gen.data]);
  const exists = data.reports.some((r) => r.as_of === data.as_of);

  const download = () => {
    if (!report.data) return;
    const url = URL.createObjectURL(new Blob([report.data.markdown], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `status-report-${report.data.as_of}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Status reports</h1>
          <p className="text-sm text-muted-foreground">Figures computed from project data; the narrative is written by the model and checked against them.</p>
        </div>
        <Button className="ml-auto" onClick={() => gen.mutate(undefined)} disabled={gen.isPending || !data.summary}>
          {gen.isPending ? <Spinner /> : <Sparkles />}
          {gen.isPending ? "Writing report… (~40s)" : `${exists ? "Regenerate" : "Generate"} report for ${fmtDate(data.as_of)}`}
        </Button>
      </div>
      {gen.error && <div className="text-sm text-destructive">{gen.error.message}</div>}

      {data.reports.length === 0 && !gen.isPending ? (
        <Empty icon={<FileText className="h-5 w-5" />} title="No reports yet">Pick a status date in the top bar and generate the weekly report.</Empty>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <div className="space-y-1">
            {data.reports.map((r) => (
              <button key={r.as_of} onClick={() => setSel(r.as_of)}
                className={cn("flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm hover:bg-accent",
                  sel === r.as_of && "bg-accent font-medium")}>
                <span>{fmtDate(r.as_of, true)}</span>
                <span className={cn("h-2 w-2 rounded-full", r.rag === "red" ? "bg-rose-500" : r.rag === "amber" ? "bg-amber-500" : "bg-emerald-500")} />
              </button>))}
          </div>
          <Card className="p-8">
            {report.isLoading || gen.isPending ? (
              <div className="space-y-3"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-40 w-full" /></div>
            ) : report.data ? (<>
              <div className="mb-6 flex items-center gap-3 border-b pb-4">
                <RagBadge rag={report.data.rag} large />
                <span className="text-xs text-muted-foreground">Narrative by {report.data.model}</span>
                {report.data.grounding_issues.length > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs text-amber-600"><AlertTriangle className="h-3.5 w-3.5" />
                    {report.data.grounding_issues.length} unverified claims</span>)}
                <Button variant="outline" size="sm" className="ml-auto" onClick={download}><Download />Markdown</Button>
              </div>
              <article className="markdown max-w-none"><ReactMarkdown remarkPlugins={[remarkGfm]}>{report.data.markdown}</ReactMarkdown></article>
            </>) : null}
          </Card>
        </div>
      )}
    </div>
  );
}
