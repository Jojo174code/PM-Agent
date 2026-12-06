import { useQueryClient } from "@tanstack/react-query";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/misc";
import { api, type Member } from "@/lib/api";
import { useProjectCtx } from "@/lib/context";
import { isoDate } from "@/lib/utils";

const STEPS = ["Writing the project charter", "Defining scope", "Breaking work into a WBS",
  "Validating estimates and dependencies", "Scheduling the critical path", "Assigning the team", "Setting the baseline"];

export function NewProjectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const { openProject } = useProjectCtx();
  const inWeeks = (w: number) => isoDate(new Date(Date.now() + w * 7 * 86_400_000));
  const [form, setForm] = useState({ name: "", description: "", budget: 50000, start_date: inWeeks(1), end_date: inWeeks(14) });
  const [team, setTeam] = useState<(Member & { skillsText: string })[]>([
    { name: "", role: "", skills: [], skillsText: "", hours_per_week: 40 }]);
  const [job, setJob] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!job) return;
    const t0 = Date.now();
    const timer = setInterval(async () => {
      setElapsed((Date.now() - t0) / 1000);
      try {
        const j = await api.job(job);
        if (j.status === "done" && j.result) {
          clearInterval(timer); setJob(null);
          await qc.invalidateQueries({ queryKey: ["projects"] });
          onOpenChange(false);
          openProject(j.result.project_id, form.start_date);
        } else if (j.status === "error") {
          clearInterval(timer); setJob(null); setError(j.error);
        }
      } catch (e) { setError(String(e)); }
    }, 2000);
    return () => clearInterval(timer);
  }, [job]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    setError(null);
    try {
      const members = team.filter((m) => m.name.trim()).map((m) => ({
        name: m.name.trim(), role: m.role, hours_per_week: Number(m.hours_per_week) || 40,
        skills: m.skillsText.split(",").map((s) => s.trim()).filter(Boolean) }));
      const r = await api.createProject({ ...form, name: form.name.trim(), description: form.description.trim(),
        budget: Number(form.budget), team: members });
      setElapsed(0); setJob(r.job_id);
    } catch (e) { setError((e as Error).message); }
  };

  const step = Math.min(STEPS.length - 1, Math.floor(elapsed / 25));
  // Native date inputs accept partial years (typing "6" gives 0006-...), so check
  // the dates here rather than letting the server reject them.
  const year = (d: string) => Number(d.slice(0, 4));
  const dateProblem = !form.start_date || !form.end_date ? "Pick a start date and a deadline."
    : year(form.start_date) < 2000 || year(form.start_date) > 2100 ? `Start year ${year(form.start_date)} looks wrong.`
    : year(form.end_date) < 2000 || year(form.end_date) > 2100 ? `Deadline year ${year(form.end_date)} looks wrong.`
    : form.end_date <= form.start_date ? "The deadline must be after the start date."
    : null;
  const valid = form.name.trim() && form.description.trim().length > 20 && team.some((m) => m.name.trim()) && !dateProblem;

  return (
    <Dialog open={open} onOpenChange={(o) => !job && onOpenChange(o)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" />New project</DialogTitle>
          <DialogDescription>Describe the project; the agent drafts the charter, scope and WBS, then schedules and staffs it.</DialogDescription>
        </DialogHeader>
        {job ? (
          <div className="space-y-4 py-6">
            <div className="text-sm font-medium">{STEPS[step]}…</div>
            <Progress value={Math.min(95, (elapsed / 180) * 100)} />
            <div className="text-xs text-muted-foreground">Usually 2–4 minutes · {Math.round(elapsed)}s elapsed</div>
          </div>
        ) : (
          <div className="grid gap-4">
            <div className="space-y-1.5"><Label>Project name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Campus Events App" /></div>
            <div className="space-y-1.5"><Label>Description</Label>
              <Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What are you building, for whom, key features, tech stack, constraints…" /></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5"><Label>Budget (USD)</Label>
                <Input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} /></div>
              <div className="space-y-1.5"><Label>Start</Label>
                <Input type="date" min="2000-01-01" max="2100-12-31" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Deadline</Label>
                <Input type="date" min={form.start_date || "2000-01-01"} max="2100-12-31" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
            </div>
            {dateProblem && <div className="-mt-2 text-xs text-destructive">{dateProblem}</div>}
            <div className="space-y-2">
              <Label>Team</Label>
              {team.map((m, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_1.4fr_70px_32px] gap-2">
                  <Input placeholder="Name" value={m.name} onChange={(e) => setTeam(team.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
                  <Input placeholder="Role" value={m.role} onChange={(e) => setTeam(team.map((x, j) => j === i ? { ...x, role: e.target.value } : x))} />
                  <Input placeholder="Skills, comma separated" value={m.skillsText} onChange={(e) => setTeam(team.map((x, j) => j === i ? { ...x, skillsText: e.target.value } : x))} />
                  <Input type="number" title="Hours per week" value={m.hours_per_week} onChange={(e) => setTeam(team.map((x, j) => j === i ? { ...x, hours_per_week: Number(e.target.value) } : x))} />
                  <Button variant="ghost" size="icon" onClick={() => setTeam(team.filter((_, j) => j !== i))} disabled={team.length === 1}><Trash2 /></Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => setTeam([...team, { name: "", role: "", skills: [], skillsText: "", hours_per_week: 40 }])}>
                <Plus />Add member</Button>
            </div>
          </div>
        )}
        {error && <div className="rounded-md bg-destructive/10 p-3 text-xs text-destructive">{error}</div>}
        {!job && (
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={submit} disabled={!valid}><Sparkles />Plan project</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
