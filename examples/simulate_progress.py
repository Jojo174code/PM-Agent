"""Simulate N weeks of realistic progress on a saved project (for demos,
status-report testing and evals). Deterministic for a given --seed.

    uv run python examples/simulate_progress.py <project_id> --weeks 6

Simulated one working day at a time: each task gets a random speed factor
(default 0.8x-1.2x of plan); a task can only start once its predecessors are done,
so delays ripple downstream; each assignee works one task at a time. One
critical task gets blocked for a week. A snapshot is saved every week.
"""

from __future__ import annotations

import argparse
import random
from datetime import timedelta

from pm_agent.models import TaskStatus
from pm_agent.scheduling import WorkCalendar
from pm_agent.store import Store
from pm_agent.tracking import summarize, update_task


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("project_id")
    ap.add_argument("--weeks", type=int, default=6)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--block-week", type=int, default=3)
    ap.add_argument("--min-speed", type=float, default=0.8)
    ap.add_argument("--max-speed", type=float, default=1.2)
    args = ap.parse_args()

    rng = random.Random(args.seed)
    store = Store()
    p = store.get(args.project_id)
    if any(t.status != TaskStatus.not_started for t in p.tasks):
        raise SystemExit("Project already has progress; simulate on a fresh copy.")
    speed = {t.id: rng.uniform(args.min_speed, args.max_speed) for t in p.tasks}
    blocked: str | None = None

    cal = WorkCalendar(p.input.start_date, p.input.holidays)
    progress = {t.id: 0.0 for t in p.tasks}   # exact %, unrounded
    fte_of = {m.name: m.hours_per_week / 40 for m in p.input.team}
    day = 0
    for week in range(1, args.weeks + 1):
        as_of = p.input.start_date + timedelta(weeks=week)
        while cal.day(day) < as_of:
            today = cal.day(day)
            done_before = {t.id for t in p.tasks if t.status == TaskStatus.done}
            busy: set[str] = set()   # each person works one task per day
            order = sorted(p.tasks, key=lambda t: (t.status != TaskStatus.in_progress,
                                                   t.baseline_start or as_of, t.id))
            for t in order:
                if t.status == TaskStatus.done or t.id == blocked:
                    continue
                if any(d not in done_before for d in t.depends_on):
                    continue  # predecessors must be finished before today
                if t.assignee:
                    if t.assignee in busy:
                        continue
                    busy.add(t.assignee)
                fte = fte_of.get(t.assignee, 1.0)
                progress[t.id] = min(100.0, progress[t.id]
                                     + 100 * speed[t.id] * fte / t.duration_days)
                start = t.actual_start or today
                if progress[t.id] >= 100 - 1e-9:
                    update_task(p, t.id, as_of=today, status="done", actual_start=start)
                else:
                    pct = max(5, round(progress[t.id] / 5) * 5)
                    update_task(p, t.id, as_of=today, percent=min(pct, 95), actual_start=start)
            day += 1
        finished_by = cal.day(day - 1)

        if week == args.block_week:
            crit = [t for t in p.tasks if t.status == TaskStatus.in_progress
                    and (t.total_float or 0) <= 0.01]
            if crit:
                blocked = crit[0].id
                update_task(p, blocked, as_of=finished_by, status="blocked",
                            note="Waiting on an external dependency (simulated).")
        elif blocked and week == args.block_week + 1:
            update_task(p, blocked, as_of=finished_by, status="in_progress",
                        note="Unblocked (simulated).")
            blocked = None

        s = summarize(p, as_of)
        store.save(p)
        store.snapshot(p, f"status {as_of}")
        print(f"week {week} ({as_of}): {s.percent_complete:5.1f}% done, "
              f"SPI {s.ev.spi or 0:.2f}, forecast {s.forecast_finish} "
              f"({s.slip_workdays:+d} wd), {s.rag.upper()}")


if __name__ == "__main__":
    main()
