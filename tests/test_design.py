from fastapi.testclient import TestClient

from pm_agent import api, llm
from pm_agent.design import DesignDraft, check_design, design_mermaid, generate_design
from pm_agent.models import DesignComponent, DesignConnection, Project, WBSNode
from pm_agent.store import Store


def draft(**kw) -> DesignDraft:
    comps = [DesignComponent(id="mobile", name="Mobile app", kind="client", tech="React Native",
                             wbs_ids=["1.2"]),
             DesignComponent(id="api", name="Events API", kind="service", tech="FastAPI",
                             wbs_ids=["1.1"]),
             DesignComponent(id="db", name="Events DB", kind="database", tech="PostgreSQL"),
             DesignComponent(id="push", name="Push service", kind="external", tech="FCM")]
    conns = [DesignConnection(source="mobile", target="api", label="REST /events"),
             DesignConnection(source="api", target="db", label="SQL"),
             DesignConnection(source="api", target="push", label="RSVP reminder")]
    return DesignDraft(**{"summary": "Mobile client over a REST API.", "components": comps,
                          "connections": conns, **kw})


WBS_IDS = {"1", "1.1", "1.2"}


def test_check_design_ok():
    assert check_design(draft(), WBS_IDS) == []


def test_check_design_problems():
    d = draft()
    d.components.append(DesignComponent(id="api", name="Dup", kind="service", wbs_ids=["9.9"]))
    d.components.append(DesignComponent(id="lonely", name="Cache", kind="cache"))
    d.connections.append(DesignConnection(source="api", target="ghost"))
    d.connections.append(DesignConnection(source="db", target="db"))
    d.connections.append(DesignConnection(source="mobile", target="api"))
    issues = "\n".join(check_design(d, WBS_IDS))
    for needle in ("Duplicate component id 'api'", "unknown component 'ghost'", "to itself",
                   "Duplicate connection mobile -> api", "'lonely' has no connections",
                   "unknown WBS ids ['9.9']"):
        assert needle in issues
    no_client = draft()
    no_client.components[0].kind = "service"
    assert any("client" in i for i in check_design(no_client, WBS_IDS))


def _project(project_input) -> Project:
    return Project(input=project_input,
                   wbs=[WBSNode(id="1", name="Build", children=[WBSNode(id="1.1", name="API"),
                                                                 WBSNode(id="1.2", name="App")])])


def test_generate_design_uses_project(monkeypatch, project_input):
    p = _project(project_input)

    def fake(messages, schema, check, **kw):
        prompt = messages[-1]["content"]
        assert "Campus Events App" in prompt and "1.1 API" in prompt
        assert "PM-Agent" not in prompt
        d = draft()
        assert check(d) == []
        return d

    monkeypatch.setattr(llm, "structured", fake)
    d = generate_design(p, model="m")
    assert p.design is d and d.model == "m" and len(d.components) == 4
    src = design_mermaid(d)
    assert src.startswith("flowchart TD") and 'db[("Events DB' in src
    assert 'mobile -->|"REST /events"| api' in src


def test_design_endpoint(monkeypatch, project_input):
    p = _project(project_input)
    Store().save(p)
    monkeypatch.setattr(llm, "structured", lambda *a, **kw: draft())
    client = TestClient(api.app)
    assert client.get(f"/api/projects/{p.id}").json()["design"] is None
    r = client.post(f"/api/projects/{p.id}/design", json={})
    assert r.status_code == 200 and r.json()["components"][0]["id"] == "mobile"
    assert client.get(f"/api/projects/{p.id}").json()["design"]["connections"][1]["label"] == "SQL"
