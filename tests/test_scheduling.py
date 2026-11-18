from datetime import date

import pytest

from pm_agent import gantt
from pm_agent.models import Charter, Milestone, Project, Task, WBSNode
from pm_agent.scheduling import ScheduleError, WorkCalendar, cpm, schedule_project


def T(id, dur, *deps):
    return Task(id=id, name=f"task {id}", duration_days=dur, depends_on=list(deps))


def test_calendar_skips_weekends_and_holidays():
    cal = WorkCalendar(date(2026, 11, 20), holidays=[date(2026, 11, 26)])  # Fri; Thanksgiving
    assert [cal.day(i) for i in range(6)] == [
        date(2026, 11, 20), date(2026, 11, 23), date(2026, 11, 24),
        date(2026, 11, 25), date(2026, 11, 27), date(2026, 11, 30)]
    assert cal.workdays_between(date(2026, 11, 20), date(2026, 11, 30)) == 6
    assert WorkCalendar(date(2026, 11, 21)).day(0) == date(2026, 11, 23)  # Sat -> Mon


def test_fractional_dates():
    cal = WorkCalendar(date(2026, 11, 16))  # Monday
    assert cal.start_date(2.5) == date(2026, 11, 18)
    assert cal.finish_date(3.0) == date(2026, 11, 18)   # occupies days 0..2
    assert cal.finish_date(3.5) == date(2026, 11, 19)


def test_cpm_textbook_network():
    #   A(3) -> B(2) -> D(4)
    #   A(3) -> C(5) -> D
    tasks = [T("A", 3), T("B", 2, "A"), T("C", 5, "A"), T("D", 4, "B", "C")]
    r = cpm(tasks)
    assert r["D"]["ef"] == 12
    assert r["B"]["float"] == 3 and r["B"]["ls"] == 6
    assert {k for k, v in r.items() if v["float"] == 0} == {"A", "C", "D"}


def test_cpm_errors():
    with pytest.raises(ScheduleError, match="unknown"):
        cpm([T("A", 1, "Z")])
    with pytest.raises(ScheduleError, match="cycle"):
        cpm([T("A", 1, "B"), T("B", 1, "A")])


@pytest.fixture
def scheduled(project_input):
    p = Project(input=project_input,
                wbs=[WBSNode(id="1", name="Design"), WBSNode(id="2", name="Build")],
                charter=Charter(purpose="p", objectives=[], success_criteria=[], stakeholders=[],
                                budget_summary="", assumptions=[], constraints=[],
                                milestones=[Milestone(name="Beta: done", target_date=date(2027, 1, 15))]),
                tasks=[T("1.1", 3), T("1.2", 2, "1.1"), T("2.1", 5, "1.1"), T("2.2", 4, "1.2", "2.1")])
    schedule_project(p)
    return p


def test_schedule_project(scheduled):
    s = scheduled.schedule
    assert s.start == date(2026, 12, 1)            # Tuesday
    assert s.duration_workdays == 12
    assert s.finish == date(2026, 12, 16)          # 12th working day
    assert s.critical_path == ["1.1", "2.1", "2.2"]
    assert s.overrun_workdays == 0
    t = scheduled.task("1.2")
    assert (t.early_start, t.early_finish, t.total_float) == (date(2026, 12, 4), date(2026, 12, 7), 3)


def test_overrun(project_input):
    p = Project(input=project_input, tasks=[T("1", 200)])
    assert schedule_project(p).overrun_workdays > 100


def test_mermaid_and_plotly(scheduled, tmp_path):
    m = gantt.mermaid(scheduled)
    assert "section 1 Design" in m and "crit, t2_1, 2026-12-04, 2026-12-11" in m
    assert ":milestone, m0, 2027-01-15, 0d" in m and "Beta  done" in m
    out = tmp_path / "g.html"
    gantt.write_html(scheduled, str(out))
    assert out.stat().st_size > 1000
