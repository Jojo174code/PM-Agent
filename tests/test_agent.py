import json
from datetime import date

from pm_agent import llm
from pm_agent.agent import TOOLS, AgentSession
from pm_agent.models import Project, Task
from pm_agent.resources import level
from pm_agent.scheduling import set_baseline
from pm_agent.store import Store


def T(id, name, dur, skill="", *deps):
    return Task(id=id, name=name, duration_days=dur, skill=skill, depends_on=list(deps))


def setup(project_input):
    p = Project(input=project_input, tasks=[T("1.1", "SSO login flow", 3, "react-native"),
                                            T("1.2", "Events API", 4, "python", "1.1")])
    level(p)
    set_baseline(p)
    store = Store()
    store.save(p)
    return p, store


def call(name, **args):
    return {"role": "assistant", "content": None, "finish_reason": "tool_calls",
            "tool_calls": [{"id": f"c_{name}", "type": "function",
                            "function": {"name": name, "arguments": json.dumps(args)}}]}


def test_tool_schemas_are_valid():
    names = [t["function"]["name"] for t in TOOLS]
    assert len(names) == len(set(names))
    for t in TOOLS:
        assert t["function"]["parameters"]["type"] == "object"
        assert hasattr(AgentSession, t["function"]["name"])


def test_agent_loop_updates_task(monkeypatch, project_input):
    p, store = setup(project_input)
    script = iter([call("find_tasks", query="sso"),
                   call("update_task", task_id="1.1", status="done", actual_finish="2026-12-03"),
                   {"role": "assistant", "content": "Marked 1.1 done.", "finish_reason": "stop"}])
    seen = []

    def fake_chat(messages, **kw):
        seen.append([m["role"] for m in messages])
        assert kw["tools"] is TOOLS
        return next(script)

    monkeypatch.setattr(llm, "chat", fake_chat)
    s = AgentSession(p.id, as_of=date(2026, 12, 4), store=store)
    assert s.ask("Ben finished the SSO login yesterday") == "Marked 1.1 done."
    t = store.get(p.id).task("1.1")
    assert t.status.value == "done" and t.actual_finish == date(2026, 12, 3)
    assert s.actions and "1.1" in s.actions[0]
    # tool results were fed back, and finish_reason was stripped from history
    assert seen[1][-1] == "tool" and all("finish_reason" not in m for m in s.messages)
    assert "1.1 | SSO login flow" in s.messages[3]["content"]


def test_tool_errors_are_returned_not_raised(monkeypatch, project_input):
    p, store = setup(project_input)
    script = iter([call("update_task", task_id="9.9", percent=50),
                   call("nonexistent_tool"),
                   {"role": "assistant", "content": "Sorry.", "finish_reason": "stop"}])
    monkeypatch.setattr(llm, "chat", lambda m, **kw: next(script))
    s = AgentSession(p.id, as_of=date(2026, 12, 4), store=store)
    assert s.ask("update 9.9") == "Sorry."
    tool_msgs = [m["content"] for m in s.messages if m["role"] == "tool"]
    assert tool_msgs[0].startswith("error:") and "unknown tool" in tool_msgs[1]


def test_read_tools(project_input):
    p, store = setup(project_input)
    s = AgentSession(p.id, as_of=date(2026, 12, 2), store=store)
    assert "Progress as of 2026-12-02" in s.get_overview()
    assert "1.2 | Events API | Ana" in s.find_tasks(assignee="ana")
    assert "No matching" in s.find_tasks(query="zzz")
    assert "| Ana |" in s.get_workload()
    assert "No open risks" in s.get_risks()
