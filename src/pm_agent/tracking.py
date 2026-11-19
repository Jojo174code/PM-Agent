"""Progress tracking (objective 4): task updates, WBS roll-up, earned value,
milestone status and the progress summary that status reports build on.
Pure code, no LLM."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, timedelta

from .models import Project, Task, TaskStatus
from .planning import iter_nodes
from .scheduling import EPS, WorkCalendar, schedule_project


class TrackingError(ValueError):
    pass


# ---------- updates ----------

def update_task(project: Project, task_id: str, *, as_of: date,
                percent: float | None = None, status: TaskStatus | str | None = None,
                actual_start: date | None = None, actual_finish: date | None = None,
                note: str | None = None) -> list[str]:
    """Apply a progress update, keeping status / percent / actual dates
    consistent. Returns warnings (the update is still applied)."""
    t = project.task(task_id)
    status = TaskStatus(status) if status else None
    warnings: list[str] = []
    if percent is not None and not 0 <= percent <= 100:
        raise TrackingError("percent must be between 0 and 100")

    if status == TaskStatus.not_started or (percent == 0 and status is None):
        t.status, t.percent_complete = TaskStatus.not_started, 0
        t.actual_start = t.actual_finish = None
    elif status == TaskStatus.done or percent == 100:
        t.status, t.percent_complete = TaskStatus.done, 100
        t.actual_finish = actual_finish or t.actual_finish or as_of
        t.actual_start = actual_start or t.actual_start or min(
            t.baseline_start or t.actual_finish, t.actual_finish)
    else:
        if percent is not None:
            t.percent_complete = percent
        t.status = status or (TaskStatus.in_progress if t.status != TaskStatus.blocked
                              else TaskStatus.blocked)
        if t.status == TaskStatus.in_progress and t.percent_complete == 0:
            warnings.append(f"{t.id} is in progress but 0% complete.")
        t.actual_start = actual_start or t.actual_start or as_of
        t.actual_finish = None

    if t.actual_start and t.actual_finish and t.actual_finish < t.actual_start:
        raise TrackingError(f"{t.id}: actual finish {t.actual_finish} is before start "
                            f"{t.actual_start}")
    if t.status != TaskStatus.not_started:
        open_preds = [d for d in t.depends_on if project.task(d).status != TaskStatus.done]
        if open_preds:
            warnings.append(f"{t.id} started before its predecessors finished: "
                            f"{', '.join(open_preds)}.")
    if note:
        t.notes = (t.notes + "\n" if t.notes else "") + f"[{as_of}] {note}"
    return warnings


# ---------- metrics ----------

def planned_percent(t: Task, as_of: date, cal: WorkCalendar) -> float:
    """How complete the baseline says the task should be at the start of
    `as_of` (the status date is start-of-day, matching scheduling)."""
    if t.baseline_start is None or t.baseline_finish is None:
        return 0.0
    if as_of <= t.baseline_start:
        return 0.0
    if as_of > t.baseline_finish:
        return 100.0
    total = cal.workdays_between(t.baseline_start, t.baseline_finish)
    elapsed = cal.workdays_between(t.baseline_start, as_of - timedelta(days=1))
    return 100.0 * min(elapsed, total) / total if total else 100.0


def rollup(project: Project) -> dict[str, float]:
    """Effort-weighted percent complete for every WBS node (and leaves)."""
    tasks = {t.id: t for t in project.tasks}
    out: dict[str, float] = {}

    def visit(node) -> tuple[float, float]:
        if node.is_leaf:
            t = tasks.get(node.id)
            if t is None:
                return 0.0, 0.0
            out[node.id] = t.percent_complete
            return t.duration_days, t.duration_days * t.percent_complete / 100
        total = done = 0.0
        for c in node.children:
            w, d = visit(c)
            total, done = total + w, done + d
        out[node.id] = 100 * done / total if total else 0.0
        return total, done

    for root in project.wbs:
        visit(root)
    return out


@dataclass
class EarnedValue:
    bac: float          # budget at completion, person-days
    pv: float           # planned value to date
    ev: float           # earned value to date
    usd_per_day: float  # budget / BAC, to express values in dollars

    @property
    def spi(self) -> float | None:
        return self.ev / self.pv if self.pv > EPS else None

    @property
    def sv(self) -> float:
        return self.ev - self.pv

    @property
    def percent_complete(self) -> float:
        return 100 * self.ev / self.bac if self.bac else 0.0


def earned_value(project: Project, as_of: date) -> EarnedValue:
    """Schedule-based earned value. Value is measured in person-days of effort
    and converted to dollars pro rata to the budget (no actual-cost tracking,
    so CPI is not computed)."""
    cal = WorkCalendar(project.input.start_date, project.input.holidays)
    bac = sum(t.duration_days for t in project.tasks)
    pv = sum(t.duration_days * planned_percent(t, as_of, cal) / 100 for t in project.tasks)
    ev = sum(t.duration_days * t.percent_complete / 100 for t in project.tasks)
    return EarnedValue(bac, pv, ev, project.input.budget / bac if bac else 0.0)


@dataclass
class MilestoneStatus:
    name: str
    target: date | None
    forecast: date | None
    status: str          # done | done_late | on_track | late | missed | no_tasks
    tasks_done: int
    tasks_total: int


def milestone_status(project: Project, as_of: date) -> list[MilestoneStatus]:
    """A milestone covers every task the baseline planned to finish by its
    target date; the final milestone (delivery) covers all tasks, so work the
    baseline planned after the last target is not lost. A milestone's forecast
    is the latest forecast finish of its tasks."""
    if not project.charter:
        return []
    dated = [m for m in project.charter.milestones if m.target_date]
    last = max(dated, key=lambda m: m.target_date) if dated else None
    out = []
    for m in dated:
        ts = [t for t in project.tasks
              if m is last or (t.baseline_finish and t.baseline_finish <= m.target_date)]
        if not ts:
            out.append(MilestoneStatus(m.name, m.target_date, None, "no_tasks", 0, 0))
            continue
        done = sum(t.status == TaskStatus.done for t in ts)
        forecast = max((t.actual_finish if t.status == TaskStatus.done else t.early_finish)
                       or m.target_date for t in ts)
        if done == len(ts):
            status = "done" if forecast <= m.target_date else "done_late"
        elif as_of > m.target_date:
            status = "missed"
        elif forecast > m.target_date:
            status = "late"
        else:
            status = "on_track"
        out.append(MilestoneStatus(m.name, m.target_date, forecast, status, done, len(ts)))
    return out


# ---------- summary ----------

@dataclass
class ProgressSummary:
    as_of: date
    percent_complete: float
    ev: EarnedValue
    forecast_finish: date
    baseline_finish: date | None
    slip_workdays: int
    deadline: date
    done: list[Task] = field(default_factory=list)
    in_progress: list[Task] = field(default_factory=list)
    blocked: list[Task] = field(default_factory=list)
    overdue: list[Task] = field(default_factory=list)      # baseline finish passed, not done
    slipping: list[Task] = field(default_factory=list)     # forecast finish after baseline
    upcoming: list[Task] = field(default_factory=list)     # due to start in next 10 workdays
    milestones: list[MilestoneStatus] = field(default_factory=list)

    @property
    def rag(self) -> str:
        """Red/amber/green: red if the deadline is at risk or SPI < 0.8."""
        spi = self.ev.spi
        if self.forecast_finish > self.deadline or (spi is not None and spi < 0.8) \
                or any(m.status == "missed" for m in self.milestones):
            return "red"
        if self.slip_workdays > 0 or (spi is not None and spi < 0.95) or self.blocked \
                or any(m.status == "late" for m in self.milestones):
            return "amber"
        return "green"


def summarize(project: Project, as_of: date) -> ProgressSummary:
    """Re-forecast the schedule from progress as of `as_of` and summarize."""
    if not any(t.baseline_finish for t in project.tasks):
        raise TrackingError("No baseline; run `pm-agent baseline` first.")
    sched = schedule_project(project, as_of=as_of)
    cal = WorkCalendar(project.input.start_date, project.input.holidays)
    ev = earned_value(project, as_of)
    slip = (cal.index_of(sched.finish) - cal.index_of(sched.baseline_finish)
            if sched.baseline_finish else 0)
    horizon = cal.day(cal.index_of(as_of) + 10)
    ts = project.tasks
    return ProgressSummary(
        as_of=as_of, percent_complete=ev.percent_complete, ev=ev,
        forecast_finish=sched.finish, baseline_finish=sched.baseline_finish,
        slip_workdays=slip, deadline=project.input.end_date,
        done=[t for t in ts if t.status == TaskStatus.done],
        in_progress=[t for t in ts if t.status == TaskStatus.in_progress],
        blocked=[t for t in ts if t.status == TaskStatus.blocked],
        overdue=[t for t in ts if t.status != TaskStatus.done and t.baseline_finish
                 and t.baseline_finish < as_of],
        slipping=[t for t in ts if t.status != TaskStatus.done and t.baseline_finish
                  and t.early_finish and t.early_finish > t.baseline_finish],
        upcoming=sorted([t for t in ts if t.status == TaskStatus.not_started and t.early_start
                         and as_of <= t.early_start <= horizon], key=lambda t: t.early_start),
        milestones=milestone_status(project, as_of),
    )


_LABEL = {"done": "Done", "done_late": "Done late", "on_track": "On track", "late": "Late",
          "missed": "Missed", "no_tasks": "-"}


def progress_markdown(project: Project, s: ProgressSummary) -> str:
    spi = f"{s.ev.spi:.2f}" if s.ev.spi is not None else "n/a"
    lines = [
        f"## Progress as of {s.as_of} — {s.rag.upper()}", "",
        f"- **Complete:** {s.percent_complete:.1f}% "
        f"(earned {s.ev.ev:.1f} of {s.ev.bac:.1f} person-days, "
        f"${s.ev.ev * s.ev.usd_per_day:,.0f} of ${project.input.budget:,.0f})",
        f"- **Planned by now:** {100 * s.ev.pv / s.ev.bac if s.ev.bac else 0:.1f}% · "
        f"**SPI:** {spi} · **SV:** {s.ev.sv:+.1f} person-days",
        f"- **Forecast finish:** {s.forecast_finish} (baseline {s.baseline_finish}, "
        f"{'+' if s.slip_workdays >= 0 else ''}{s.slip_workdays} working days) · "
        f"**Deadline:** {s.deadline}",
        f"- **Tasks:** {len(s.done)} done · {len(s.in_progress)} in progress · "
        f"{len(s.blocked)} blocked · {len(project.tasks)} total", "",
        "### Milestones", "",
        "| Status | Milestone | Target | Forecast | Tasks done |",
        "|--------|-----------|--------|----------|-----------:|",
    ]
    for m in s.milestones:
        lines.append(f"| {_LABEL[m.status]} | {m.name} | {m.target} | {m.forecast or '—'} | "
                     f"{m.tasks_done}/{m.tasks_total} |")

    def section(title: str, tasks: list[Task], extra) -> None:
        if tasks:
            lines.extend(["", f"### {title}", ""])
            lines.extend(f"- **{t.id}** {t.name} — {extra(t)}" for t in tasks)

    section("Blocked", s.blocked, lambda t: t.notes.splitlines()[-1] if t.notes else "no note")
    section("Overdue", s.overdue, lambda t: f"due {t.baseline_finish}, {t.percent_complete:g}% done")
    section("Slipping vs baseline", [t for t in s.slipping if t not in s.overdue],
            lambda t: f"forecast {t.early_finish} vs baseline {t.baseline_finish}")
    section("In progress", s.in_progress,
            lambda t: f"{t.percent_complete:g}%, forecast finish {t.early_finish}")
    section("Starting in the next two weeks", s.upcoming, lambda t: f"starts {t.early_start}")

    roll = rollup(project)
    lines.extend(["", "### WBS roll-up", ""])
    lines.extend(f"- {n.id} {n.name}: {roll.get(n.id, 0):.0f}%"
                 for n, depth in iter_nodes(project.wbs) if depth == 1)
    return "\n".join(lines)
