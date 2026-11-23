from datetime import date

import pytest
from pydantic import ValidationError

from pm_agent import llm
from pm_agent.models import Estimate, Project, ProjectInput, Risk, Task, WBSNode
from pm_agent.store import Store


def test_project_input_rejects_bad_dates(project_input):
    data = project_input.model_dump()
    data["end_date"] = date(2026, 11, 1)
    with pytest.raises(ValidationError):
        ProjectInput.model_validate(data)


def test_pert_and_risk_score():
    assert Estimate(optimistic=2, likely=4, pessimistic=12).expected == pytest.approx(5)
    assert Risk(title="t", description="d", probability=3, impact=4).score == 12


def test_wbs_is_recursive():
    root = WBSNode(id="1", name="Backend", children=[
        WBSNode(id="1.1", name="API", estimate=Estimate(optimistic=1, likely=2, pessimistic=3))])
    assert not root.is_leaf and root.children[0].is_leaf


def test_store_roundtrip_and_snapshots(project_input):
    store = Store()
    p = Project(input=project_input, tasks=[Task(id="1.1", name="API", duration_days=3)])
    store.save(p)
    p.task("1.1").percent_complete = 50
    store.snapshot(p, "week 1")
    store.save(p)

    loaded = store.get(p.id)
    assert loaded.task("1.1").percent_complete == 50
    assert [r[0] for r in store.list()] == [p.id]
    snaps = store.snapshots(p.id)
    assert len(snaps) == 1 and snaps[0][1] == "week 1"

    store.delete(p.id)
    assert store.list() == [] and store.snapshots(p.id) == []


def test_structured_retries_on_invalid_json(monkeypatch):
    replies = iter(['```json\n{"title": "x"}\n```',
                    '{"title": "x", "description": "y", "probability": 2, "impact": 3}'])
    seen = []

    def fake_chat(messages, **kw):
        seen.append(messages)
        return {"role": "assistant", "content": next(replies)}

    monkeypatch.setattr(llm, "chat", fake_chat)
    risk = llm.structured([{"role": "user", "content": "go"}], Risk)
    assert risk.score == 6
    assert "did not match" in seen[1][-1]["content"]  # error fed back on retry


def test_structured_gives_up(monkeypatch):
    monkeypatch.setattr(llm, "chat", lambda m, **kw: {"content": "not json"})
    with pytest.raises(llm.LLMError):
        llm.structured([{"role": "user", "content": "go"}], Risk, retries=1)


@pytest.mark.live
def test_live_openrouter_structured():
    from pydantic import BaseModel

    class Answer(BaseModel):
        city: str
        country: str

    a = llm.structured([{"role": "user", "content": "Capital of France as JSON {city, country}."}],
                       Answer)
    assert a.city.lower() == "paris"
    assert llm.STATS["calls"] >= 1


def test_structured_handles_truncation(monkeypatch):
    calls = []

    def fake_chat(messages, **kw):
        calls.append(kw["max_tokens"])
        if len(calls) == 1:
            return {"content": '{"title": "x", "desc', "finish_reason": "length"}
        return {"content": '{"title":"x","description":"y","probability":1,"impact":2}',
                "finish_reason": "stop"}

    monkeypatch.setattr(llm, "chat", fake_chat)
    assert llm.structured([{"role": "user", "content": "go"}], Risk, max_tokens=100).score == 2
    assert calls == [100, 200]


def test_response_schema_requires_defaulted_fields():
    from pm_agent import llm
    from pm_agent.planning import WBSResponse
    s = llm.response_schema(WBSResponse)
    item = s["$defs"]["WBSItem"]
    assert {"optimistic", "likely", "pessimistic", "depends_on"} <= set(item["required"])
    assert s["required"] == ["items"]
