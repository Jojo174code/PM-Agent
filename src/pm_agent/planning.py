"""Planning module (objectives 1-2): charter, scope statement, WBS.

The LLM drafts; deterministic checks here validate the result and any problems
are fed back to the model for correction (see `llm.structured(check=...)`)."""

from __future__ import annotations

import json
from collections.abc import Iterator
from datetime import date, timedelta

from pydantic import BaseModel, Field

from . import llm
from .models import Charter, Estimate, Project, ProjectInput, ScopeStatement, Task, WBSNode

MAX_DEPTH = 3


# ---------- LLM response envelopes ----------

class CharterAndScope(BaseModel):
    charter: Charter
    scope: ScopeStatement


class WBSItem(BaseModel):
    """Flat WBS row sent to/from the LLM. Providers reject recursive JSON schemas,
    so the model returns a flat list and `build_tree` assembles the hierarchy.
    Estimates are plain numbers (0 = not a work package) rather than a nested
    optional object: some providers' structured-output modes drop optional
    $ref/anyOf fields, which left every estimate empty."""
    id: str
    parent_id: str = Field("", description="Empty for top-level items")
    name: str
    description: str = ""
    optimistic: float = Field(0, ge=0, description="Person-days; leaves only, else 0")
    likely: float = Field(0, ge=0, description="Person-days; leaves only, else 0")
    pessimistic: float = Field(0, ge=0, description="Person-days; leaves only, else 0")
    skill: str = ""
    depends_on: list[str] = Field(default_factory=list)

    @property
    def estimate(self) -> Estimate | None:
        if self.optimistic > 0 and self.likely > 0 and self.pessimistic > 0:
            return Estimate(optimistic=self.optimistic, likely=self.likely,
                            pessimistic=self.pessimistic)
        return None


class WBSResponse(BaseModel):
    items: list[WBSItem]


def build_tree(items: list[WBSItem]) -> tuple[list[WBSNode], list[str]]:
    """Assemble flat items into a WBS tree. Returns (roots, problems)."""
    nodes = {i.id: WBSNode(id=i.id, name=i.name, description=i.description,
                           estimate=i.estimate, skill=i.skill, depends_on=list(i.depends_on))
             for i in items}
    roots, problems = [], []
    for i in items:
        if not i.parent_id:
            roots.append(nodes[i.id])
        elif i.parent_id not in nodes:
            problems.append(f"{i.id} has unknown parent_id {i.parent_id!r}.")
        elif i.parent_id == i.id:
            problems.append(f"{i.id} is its own parent.")
        else:
            nodes[i.parent_id].children.append(nodes[i.id])
    if len(nodes) != len(items):
        problems.append("Duplicate ids in WBS items.")
    return roots, problems


# ---------- helpers ----------

def working_days(start: date, end: date) -> int:
    """Mon-Fri days in [start, end]."""
    days, d = 0, start
    while d <= end:
        if d.weekday() < 5:
            days += 1
        d += timedelta(days=1)
    return days


def team_capacity(inp: ProjectInput) -> float:
    """Available person-days over the project window (40 h/week = 1.0 FTE)."""
    fte = sum(m.hours_per_week for m in inp.team) / 40
    return round(working_days(inp.start_date, inp.end_date) * fte, 1)


def describe(inp: ProjectInput) -> str:
    team = "\n".join(
        f"  - {m.name}: {m.role or 'team member'}, skills: {', '.join(m.skills) or 'n/a'}, "
        f"{m.hours_per_week:g} h/week" for m in inp.team)
    return (f"Project: {inp.name}\n"
            f"Description: {inp.description}\n"
            f"Budget: ${inp.budget:,.0f}\n"
            f"Timeline: {inp.start_date} to {inp.end_date} "
            f"({working_days(inp.start_date, inp.end_date)} working days)\n"
            f"Team:\n{team}")


def iter_nodes(nodes: list[WBSNode], depth: int = 1) -> Iterator[tuple[WBSNode, int]]:
    for n in nodes:
        yield n, depth
        yield from iter_nodes(n.children, depth + 1)


def leaves(nodes: list[WBSNode]) -> list[WBSNode]:
    return [n for n, _ in iter_nodes(nodes) if n.is_leaf]


def total_effort(nodes: list[WBSNode]) -> float:
    return sum(n.estimate.expected for n in leaves(nodes) if n.estimate)


def find_cycle(edges: dict[str, list[str]]) -> list[str] | None:
    """Return one dependency cycle as a list of IDs, or None."""
    WHITE, GREY, BLACK = 0, 1, 2
    color = {k: WHITE for k in edges}
    stack: list[str] = []

    def visit(u: str) -> list[str] | None:
        color[u] = GREY
        stack.append(u)
        for v in edges.get(u, []):
            if color.get(v) == GREY:
                return stack[stack.index(v):] + [v]
            if color.get(v) == WHITE:
                if cyc := visit(v):
                    return cyc
        stack.pop()
        color[u] = BLACK
        return None

    for k in edges:
        if color[k] == WHITE and (cyc := visit(k)):
            return cyc
    return None


# ---------- semantic checks (fed back to the model) ----------

def check_charter(plan: CharterAndScope, inp: ProjectInput) -> list[str]:
    issues = []
    ms = plan.charter.milestones
    if not ms:
        issues.append("charter.milestones is empty.")
    for m in ms:
        if m.target_date is None:
            issues.append(f"Milestone {m.name!r} has no target_date.")
        elif not inp.start_date <= m.target_date <= inp.end_date:
            issues.append(f"Milestone {m.name!r} date {m.target_date} is outside "
                          f"{inp.start_date}..{inp.end_date}.")
    dated = [m.target_date for m in ms if m.target_date]
    if dated != sorted(dated):
        issues.append("Milestones are not in chronological order.")
    for field in ("objectives", "success_criteria", "stakeholders"):
        if not getattr(plan.charter, field):
            issues.append(f"charter.{field} is empty.")
    for field in ("in_scope", "out_of_scope", "deliverables", "acceptance_criteria"):
        if not getattr(plan.scope, field):
            issues.append(f"scope.{field} is empty.")
    return issues


def check_wbs(wbs: list[WBSNode], inp: ProjectInput) -> list[str]:
    issues: list[str] = []
    if not wbs:
        return ["WBS is empty."]

    ids: dict[str, WBSNode] = {}
    for node, depth in iter_nodes(wbs):
        if node.id in ids:
            issues.append(f"Duplicate WBS id {node.id!r}.")
        ids[node.id] = node
        if depth > MAX_DEPTH:
            issues.append(f"{node.id} is deeper than {MAX_DEPTH} levels.")
        for child in node.children:
            if not child.id.startswith(node.id + "."):
                issues.append(f"Child id {child.id!r} should start with {node.id + '.'!r}.")

    leaf_ids = {n.id for n in leaves(wbs)}
    edges: dict[str, list[str]] = {}
    for n in leaves(wbs):
        e = n.estimate
        if e is None:
            issues.append(f"Work package {n.id} has no estimate.")
        elif not e.optimistic <= e.likely <= e.pessimistic:
            issues.append(f"{n.id}: estimate must satisfy optimistic <= likely <= pessimistic.")
        elif e.likely > 15:
            issues.append(f"{n.id}: likely estimate {e.likely} days is too large; "
                          "split it into smaller work packages.")
        for d in n.depends_on:
            if d == n.id:
                issues.append(f"{n.id} depends on itself.")
            elif d not in ids:
                issues.append(f"{n.id} depends on unknown id {d!r}.")
            elif d not in leaf_ids:
                issues.append(f"{n.id} depends on {d!r}, which is not a leaf work package; "
                              "depend on specific leaves instead.")
        edges[n.id] = [d for d in n.depends_on if d in leaf_ids and d != n.id]

    if cyc := find_cycle(edges):
        issues.append("Dependency cycle: " + " -> ".join(cyc))

    cap = team_capacity(inp)
    effort = total_effort(wbs)
    if effort > cap:
        issues.append(f"Total expected effort {effort:.0f} person-days exceeds team capacity "
                      f"of {cap:.0f} person-days; reduce scope or estimates.")
    return issues


# ---------- generation ----------

def _messages(user: str) -> list[dict[str, str]]:
    return [{"role": "system", "content": llm.load_prompt("system_pm.md")},
            {"role": "user", "content": user}]


def generate_charter(inp: ProjectInput, *, model: str | None = None,
                     cache: bool = False) -> CharterAndScope:
    prompt = llm.load_prompt("charter.md", project=describe(inp), start=inp.start_date,
                             end=inp.end_date, budget=f"${inp.budget:,.0f}")
    return llm.structured(_messages(prompt), CharterAndScope, model=model, cache=cache,
                          tag="charter", check=lambda p: check_charter(p, inp))


def generate_wbs(inp: ProjectInput, plan: CharterAndScope, *, model: str | None = None,
                 cache: bool = False) -> list[WBSNode]:
    skills = sorted({s for m in inp.team for s in m.skills}) or ["general"]
    prompt = llm.load_prompt("wbs.md", project=describe(inp),
                             plan=plan.model_dump_json(indent=1), skills=", ".join(skills),
                             capacity=f"{team_capacity(inp):.0f}", start=inp.start_date,
                             end=inp.end_date)

    def check(r: WBSResponse) -> list[str]:
        roots, problems = build_tree(r.items)
        return problems or check_wbs(roots, inp)

    resp = llm.structured(_messages(prompt), WBSResponse, model=model, cache=cache,
                          tag="wbs", max_tokens=16000, retries=3, check=check)
    return _clean(build_tree(resp.items)[0])


def _clean(wbs: list[WBSNode]) -> list[WBSNode]:
    """Drop work-package fields the model put on non-leaf nodes."""
    for n, _ in iter_nodes(wbs):
        if not n.is_leaf:
            n.estimate, n.skill, n.depends_on = None, "", []
    return wbs


def tasks_from_wbs(wbs: list[WBSNode]) -> list[Task]:
    """One schedulable task per work package; duration = PERT expected effort,
    rounded up to the half day."""
    out = []
    for n in leaves(wbs):
        expected = n.estimate.expected if n.estimate else 1
        out.append(Task(id=n.id, name=n.name, duration_days=max(0.5, -(-expected * 2 // 1) / 2),
                        depends_on=list(n.depends_on), skill=n.skill))
    return out


def plan_project(inp: ProjectInput, *, model: str | None = None,
                 cache: bool = False) -> Project:
    plan = generate_charter(inp, model=model, cache=cache)
    wbs = generate_wbs(inp, plan, model=model, cache=cache)
    return Project(input=inp, charter=plan.charter, scope=plan.scope, wbs=wbs,
                   tasks=tasks_from_wbs(wbs))


# ---------- rendering ----------

def _bullets(items: list[str]) -> str:
    return "\n".join(f"- {i}" for i in items)


def wbs_markdown(wbs: list[WBSNode]) -> str:
    lines = []
    for n, depth in iter_nodes(wbs):
        pad = "  " * (depth - 1)
        if n.is_leaf and n.estimate:
            deps = f", after {', '.join(n.depends_on)}" if n.depends_on else ""
            lines.append(f"{pad}- **{n.id}** {n.name} — {n.estimate.expected:.1f} d "
                         f"[{n.skill or 'any'}{deps}]")
        else:
            lines.append(f"{pad}- **{n.id} {n.name}**")
    return "\n".join(lines)


def project_markdown(p: Project) -> str:
    inp, out = p.input, [f"# {p.name}", ""]
    out += [f"**Budget:** ${inp.budget:,.0f} · **Timeline:** {inp.start_date} → "
            f"{inp.end_date} · **Team:** {', '.join(m.name for m in inp.team)}", ""]
    if c := p.charter:
        out += ["## Project Charter", "", f"**Purpose.** {c.purpose}", "",
                "### Objectives", _bullets(c.objectives), "",
                "### Success criteria", _bullets(c.success_criteria), "",
                "### Stakeholders", _bullets(c.stakeholders), "",
                "### Milestones",
                "\n".join(f"- {m.target_date} — **{m.name}**"
                          + (f": {m.description}" if m.description else "")
                          for m in c.milestones), "",
                "### Budget", c.budget_summary, "",
                "### Assumptions", _bullets(c.assumptions), "",
                "### Constraints", _bullets(c.constraints), ""]
    if s := p.scope:
        out += ["## Scope Statement", "", "### In scope", _bullets(s.in_scope), "",
                "### Out of scope", _bullets(s.out_of_scope), "",
                "### Deliverables", _bullets(s.deliverables), "",
                "### Acceptance criteria", _bullets(s.acceptance_criteria), ""]
    if p.wbs:
        cap = team_capacity(inp)
        eff = total_effort(p.wbs)
        out += ["## Work Breakdown Structure", "",
                f"{len(leaves(p.wbs))} work packages · {eff:.0f} person-days expected · "
                f"{cap:.0f} available ({eff / cap:.0%} load)", "", wbs_markdown(p.wbs), ""]
    return "\n".join(out)


def load_input(path: str) -> ProjectInput:
    with open(path) as f:
        return ProjectInput.model_validate(json.load(f))
