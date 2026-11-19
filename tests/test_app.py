"""Smoke test: the Streamlit app renders every tab without exceptions."""
from datetime import date
from pathlib import Path

from streamlit.testing.v1 import AppTest

import pm_agent
from pm_agent.models import Project, Task
from pm_agent.resources import level
from pm_agent.scheduling import set_baseline
from pm_agent.store import Store
from pm_agent.tracking import update_task

APP = str(Path(pm_agent.__file__).with_name("app.py"))


def test_empty_app_renders():
    at = AppTest.from_file(APP, default_timeout=60).run()
    assert not at.exception
    assert any("No projects yet" in i.value for i in at.info)


def test_app_with_project(project_input):
    p = Project(input=project_input, tasks=[
        Task(id="1.1", name="API", duration_days=3, skill="python"),
        Task(id="1.2", name="App", duration_days=4, skill="react-native", depends_on=["1.1"])])
    level(p)
    set_baseline(p)
    update_task(p, "1.1", as_of=date(2026, 12, 3), percent=50)
    Store().save(p)

    at = AppTest.from_file(APP, default_timeout=60)
    at.session_state["as_of"] = date(2026, 12, 4)
    at.run()
    assert not at.exception, at.exception
    assert at.header[0].value == "Campus Events App"
    assert [m.label for m in at.metric][:3] == ["Status", "Complete", "SPI"]
    assert len(at.tabs) == 8
