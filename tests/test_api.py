from datetime import date

import pytest
from fastapi.testclient import TestClient

from pm_agent import api, llm
from pm_agent.models import Charter, Milestone, Project, Task, WBSNode
from pm_agent.resources import level
from pm_agent.scheduling import set_baseline
from pm_agent.store import Store
from pm_agent.tracking import summarize


@pytest.fixture
def client():
    return TestClient(api.app)


@pytest.fixture
def pid(project_input):
    p = Project(input=project_input,
                wbs=[WBSNode(id="1", name="Build", children=[WBSNode(id="1.1", name="API"),
                                                              WBSNode(id="1.2", name="App")])],
                charter=Charter(purpose="p", objectives=[], success_criteria=[], stakeholders=[],
                                budget_summary="", assumptions=[], constraints=[],
                                milestones=[Milestone(name="Beta", target_date=date(2026, 12, 10))]),
                tasks=[Task(id="1.1", name="API", duration_days=3, skill="python"),
                       Task(id="1.2", name="App", duration_days=4, skill="react-native",
                            depends_on=["1.1"])])
    level(p)
    set_baseline(p)
    s = Store()
    s.save(p)
    s.snapshot(p, "baseline")
    return p.id


def test_list_and_dashboard(client, pid):
    assert client.get("/api/projects").json()[0]["id"] == pid
    d = client.get(f"/api/projects/{pid}", params={"as_of": "2026-12-02"}).json()
    assert d["summary"]["rag"] in ("red", "amber", "green")
    assert {t["id"] for t in d["tasks"]} == {"1.1", "1.2"}
    assert d["tasks"][1]["work_days"] == pytest.approx(4 / 0.75, abs=0.01)
    assert d["branches"] == [{"id": "1", "name": "Build"}]
    assert d["team"][0]["name"] == "Ana" and d["milestones"][0]["name"] == "Beta"
    assert d["wbs"][0]["children"][0]["id"] == "1.1"
    assert client.get("/api/projects/nope").status_code == 404


def test_update_assign_level_history(client, pid):
    r = client.patch(f"/api/projects/{pid}/tasks/1.1",
                     json={"as_of": "2026-12-03", "percent": 100})
    assert r.status_code == 200
    assert client.get(f"/api/projects/{pid}").json()["tasks"][0]["status"] == "done"
    bad = client.patch(f"/api/projects/{pid}/tasks/1.1", json={"as_of": "2026-12-03", "percent": 150})
    assert bad.status_code == 400

    assert client.post(f"/api/projects/{pid}/tasks/1.2/assign", json={"member": "Ana"}).status_code == 200
    assert client.post(f"/api/projects/{pid}/level", json={"as_of": "2026-12-04"}).json()["finish_after"]

    s = Store()
    p = s.get(pid)
    summarize(p, date(2026, 12, 4))
    s.snapshot(p, "status")
    h = client.get(f"/api/projects/{pid}/history").json()
    assert h[-1]["as_of"] == "2026-12-04" and h[-1]["percent_complete"] > 0


def test_copy_delete(client, pid):
    new = client.post(f"/api/projects/{pid}/copy").json()["project_id"]
    assert client.get(f"/api/projects/{new}").json()["name"].endswith("(copy)")
    assert client.delete(f"/api/projects/{new}").json() == {"ok": True}
    assert client.delete(f"/api/projects/{new}").status_code == 404


def test_chat_endpoint(client, pid, monkeypatch):
    monkeypatch.setattr(llm, "chat", lambda m, **kw: {"role": "assistant", "content": "hi",
                                                      "finish_reason": "stop"})
    r = client.post(f"/api/projects/{pid}/chat",
                    json={"session_id": "s1", "message": "hello", "as_of": "2026-12-02"})
    assert r.json() == {"answer": "hi", "actions": []}


def test_plan_job(client, project_input, monkeypatch):
    def fake_plan(inp, model):
        return {"project_id": "x"}
    monkeypatch.setattr(api, "_plan", fake_plan)
    jid = client.post("/api/projects", json={"input": project_input.model_dump(mode="json")}).json()["job_id"]
    api._pool.shutdown(wait=True)
    api._pool = api.ThreadPoolExecutor(max_workers=2)
    assert client.get(f"/api/jobs/{jid}").json()["result"] == {"project_id": "x"}


def test_no_emoji():
    assert api.no_emoji("**Overall:** 🔴 RED ✅ done ⚠️ note → next") == "**Overall:** RED done note → next"


def test_dist_file_stays_inside_build(tmp_path):
    root = tmp_path / "dist"
    (root / "assets").mkdir(parents=True)
    (root / "favicon.svg").write_text("<svg/>")
    (root / "assets" / "app.js").write_text("js")
    (tmp_path / ".env").write_text("OPENROUTER_API_KEY=secret")

    assert api.dist_file(root, "favicon.svg") == (root / "favicon.svg").resolve()
    assert api.dist_file(root, "assets/app.js") == (root / "assets" / "app.js").resolve()
    for bad in ["../.env", "assets/../../.env", str(tmp_path / ".env"), "", "assets", "missing.js"]:
        assert api.dist_file(root, bad) is None, bad
