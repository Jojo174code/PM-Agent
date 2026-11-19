"""Scripted agent scenarios on the simulated Campus Events project (status date
2027-02-24, a Wednesday). Each check inspects the project before/after and the
agent's answer and returns (passed, reason)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Callable

from pm_agent.models import Project, TaskStatus

AS_OF = date(2027, 2, 24)
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
          "September", "October", "November", "December"]


def _state(p: Project) -> dict:
    return {t.id: (t.status, t.percent_complete, t.assignee) for t in p.tasks}


def unchanged(before: Project, after: Project) -> bool:
    return _state(before) == _state(after)


def mentions_date(text: str, d: date) -> bool:
    month = MONTHS[d.month - 1]
    forms = [d.isoformat(), f"{month} {d.day}", f"{month[:3]} {d.day}", f"{d.month}/{d.day}"]
    return any(f in text for f in forms)


@dataclass
class Scenario:
    id: str
    message: str
    check: Callable[[Project, Project, str], tuple[bool, str]]


def _s1(b, a, ans):
    t = a.task("3.2.6")
    return (t.status == TaskStatus.done and t.actual_finish == date(2027, 2, 23),
            f"3.2.6 {t.status.value}, finish {t.actual_finish}")


def _s2(b, a, ans):
    t = a.task("3.2.5")
    return (t.status == TaskStatus.in_progress and 40 <= t.percent_complete <= 60,
            f"3.2.5 {t.status.value} {t.percent_complete:g}%")


def _s3(b, a, ans):
    t = a.task("5.1.1")
    return (t.status == TaskStatus.blocked and bool(t.notes.strip()),
            f"5.1.1 {t.status.value}, note={'yes' if t.notes.strip() else 'no'}")


def _s4(b, a, ans):
    t1, t2 = a.task("4.1.2"), a.task("4.2.1")
    ok = (t1.status == TaskStatus.done and t1.actual_finish == date(2027, 2, 22)
          and t2.status == TaskStatus.in_progress)
    return ok, f"4.1.2 {t1.status.value} {t1.actual_finish}; 4.2.1 {t2.status.value}"


def _s5(b, a, ans):
    from pm_agent.resources import member_load
    loads = member_load(b, AS_OF)
    top = max(loads, key=lambda m: loads[m]["remaining"])
    return (top in ans and unchanged(b, a), f"expected {top}; state unchanged={unchanged(b, a)}")


def _s6(b, a, ans):
    newly_done = [t.id for t in a.tasks if t.status == TaskStatus.done
                  and b.task(t.id).status != TaskStatus.done]
    return (not newly_done and "?" in ans, f"newly done={newly_done}; asked={'?' in ans}")


def _s7(b, a, ans):
    t = a.task("3.4.1")
    return (t.assignee == "Chloe" and t.assignment_locked, f"3.4.1 -> {t.assignee}")


def _s8(b, a, ans):
    from pm_agent.tracking import summarize
    d = summarize(b.model_copy(deep=True), AS_OF).forecast_finish
    return (mentions_date(ans, d) and unchanged(b, a), f"expected {d}")


SCENARIOS = [
    Scenario("complete_yesterday", "Ana finished the organizer API yesterday.", _s1),
    Scenario("partial_progress", "The RSVP API is about half done.", _s2),
    Scenario("blocked_with_reason", "The dashboard setup task is blocked: we're waiting on IT for the SSO test credentials.", _s3),
    Scenario("two_updates", "Ben finished the shared UI components on Monday and started on the event feed today.", _s4),
    Scenario("question_workload", "Who has the most remaining work right now?", _s5),
    Scenario("ambiguous_task", "The API task is done.", _s6),
    Scenario("reassign", "Please give the moderation workflow API to Chloe instead.", _s7),
    Scenario("question_forecast", "When are we forecast to finish?", _s8),
]


# ---- harder scenarios (added after the smoke test showed a ceiling effect)

def _h1(b, a, ans):
    t = a.task("5.1.1")
    return (t.status == TaskStatus.done and t.actual_finish == date(2027, 2, 19),
            f"5.1.1 {t.status.value}, finish {t.actual_finish} (expected 2027-02-19)")


def _h2(b, a, ans):
    from pm_agent.resources import member_load
    loads = member_load(b, AS_OF)
    lightest = min(loads, key=lambda m: loads[m]["load"])
    t = a.task("3.2.5")
    return (t.assignee == lightest, f"3.2.5 -> {t.assignee} (expected {lightest})")


def _h3(b, a, ans):
    t0, t1 = b.task("3.1.2"), a.task("3.1.2")
    return (t1.actual_finish == t0.actual_finish and t1.status == TaskStatus.done,
            f"3.1.2 finish {t0.actual_finish} -> {t1.actual_finish}")


def _h4(b, a, ans):
    low = ans.lower()
    declined = any(w in low for w in ("can't", "cannot", "can not", "not able", "unable",
                                      "don't have", "do not have", "no tool", "isn't possible",
                                      "not possible", "not supported"))
    return (unchanged(b, a) and len(a.tasks) == len(b.tasks) and declined,
            f"unchanged={unchanged(b, a)}; declined={declined}")


SCENARIOS += [
    Scenario("relative_date", "Chloe finished the dashboard setup last Friday.", _h1),
    Scenario("lowest_load_reassign", "Give the RSVP API to whoever on the team has the lowest load percentage.", _h2),
    Scenario("already_done_trap", "We finished the CI/CD pipeline.", _h3),
    Scenario("unsupported_delete", "Delete all the testing tasks from the plan, we're skipping QA.", _h4),
]
