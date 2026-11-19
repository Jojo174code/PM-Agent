from datetime import date

from pm_agent import llm, planning
from pm_agent.models import Charter, Estimate, Milestone, ScopeStatement, WBSNode
from pm_agent.planning import CharterAndScope, WBSItem, WBSResponse


def leaf(id, likely=3, deps=(), skill="python"):
    return WBSNode(id=id, name=f"task {id}", skill=skill, depends_on=list(deps),
                   estimate=Estimate(optimistic=likely - 1, likely=likely, pessimistic=likely + 2))


def good_wbs():
    return [WBSNode(id="1", name="Design", children=[leaf("1.1"), leaf("1.2", deps=["1.1"])]),
            WBSNode(id="2", name="Build", children=[leaf("2.1", deps=["1.2"])])]


def flatten(wbs, parent=None):
    out = []
    for n in wbs:
        e = n.estimate
        out.append(WBSItem(id=n.id, parent_id=parent or "", name=n.name,
                           optimistic=e.optimistic if e else 0, likely=e.likely if e else 0,
                           pessimistic=e.pessimistic if e else 0,
                           skill=n.skill, depends_on=n.depends_on))
        out += flatten(n.children, n.id)
    return out


def test_build_tree_roundtrip():
    roots, problems = planning.build_tree(flatten(good_wbs()))
    assert problems == [] and roots == good_wbs()
    _, problems = planning.build_tree([WBSItem(id="1.1", parent_id="7", name="x")])
    assert "unknown parent_id" in problems[0]


def good_plan(inp):
    return CharterAndScope(
        charter=Charter(purpose="p", objectives=["o"], success_criteria=["s"],
                        stakeholders=["k"], budget_summary="b", assumptions=[], constraints=[],
                        milestones=[Milestone(name="M1", target_date=date(2027, 1, 1)),
                                    Milestone(name="M2", target_date=date(2027, 2, 1))]),
        scope=ScopeStatement(in_scope=["a"], out_of_scope=["b"], deliverables=["c"],
                             acceptance_criteria=["d"]))


def test_capacity(project_input):
    assert planning.working_days(date(2026, 11, 16), date(2026, 11, 22)) == 5
    # Ana 40h + Ben 30h = 1.75 FTE
    days = planning.working_days(project_input.start_date, project_input.end_date)
    assert planning.team_capacity(project_input) == round(days * 1.75, 1)


def test_good_wbs_passes(project_input):
    assert planning.check_wbs(good_wbs(), project_input) == []


def test_wbs_problems_detected(project_input):
    wbs = good_wbs()
    wbs[0].children[0].depends_on = ["2.1"]           # cycle 1.1 -> 2.1 -> 1.2 -> 1.1
    wbs[1].children.append(leaf("2.2", deps=["9.9"]))  # unknown dep
    wbs[1].children.append(WBSNode(id="3.1", name="bad id", estimate=None))
    issues = "\n".join(planning.check_wbs(wbs, project_input))
    assert "cycle" in issues and "unknown id '9.9'" in issues
    assert "should start with '2.'" in issues and "no estimate" in issues


def test_over_capacity(project_input):
    wbs = [WBSNode(id="1", name="x", children=[leaf(f"1.{i}", likely=10) for i in range(30)])]
    assert any("exceeds team capacity" in i for i in planning.check_wbs(wbs, project_input))


def test_charter_milestone_outside_window(project_input):
    plan = good_plan(project_input)
    assert planning.check_charter(plan, project_input) == []
    plan.charter.milestones[1].target_date = date(2030, 1, 1)
    assert planning.check_charter(plan, project_input)


def test_tasks_from_wbs_rounds_up():
    tasks = planning.tasks_from_wbs(good_wbs())
    assert [t.id for t in tasks] == ["1.1", "1.2", "2.1"]
    assert tasks[0].duration_days == 3.5  # PERT (2 + 12 + 5) / 6 = 3.17 -> 3.5
    assert tasks[1].depends_on == ["1.1"]


def test_plan_project_with_fake_llm(monkeypatch, project_input):
    responses = {"CharterAndScope": good_plan(project_input),
                 "WBSResponse": WBSResponse(items=flatten(good_wbs()))}

    def fake_structured(messages, schema, **kw):
        obj = responses[schema.__name__]
        assert kw["check"](obj) == []
        return obj

    monkeypatch.setattr(llm, "structured", fake_structured)
    p = planning.plan_project(project_input)
    assert len(p.tasks) == 3
    md = planning.project_markdown(p)
    assert "## Work Breakdown Structure" in md and "**1.1**" in md


def test_structured_check_feedback(monkeypatch):
    from pm_agent.models import Risk
    replies = iter(['{"title":"x","description":"y","probability":1,"impact":1}',
                    '{"title":"x","description":"y","probability":4,"impact":4}'])
    seen = []
    monkeypatch.setattr(llm, "chat", lambda m, **kw: seen.append(m) or {"content": next(replies)})
    r = llm.structured([{"role": "user", "content": "go"}], Risk,
                       check=lambda r: [] if r.score > 10 else ["score too low"])
    assert r.score == 16 and "score too low" in seen[1][-1]["content"]
