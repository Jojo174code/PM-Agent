"""System design: the architecture of the software the *project* is building
(not of PM-Agent itself), drafted by the LLM from the description, scope and
WBS, and rendered as a flowchart in the web UI.

As everywhere else, the model drafts and code checks: component ids must be
unique, every connection must join two known components, every component must
be connected, and WBS references must exist. Problems are fed back to the model.
"""

from __future__ import annotations

from pydantic import BaseModel

from . import llm
from .config import get_settings
from .models import ComponentKind, DesignComponent, DesignConnection, Project, SystemDesign
from .planning import describe, iter_nodes

MIN_COMPONENTS, MAX_COMPONENTS = 4, 16


class DesignDraft(BaseModel):
    """LLM response envelope (no model/created_at)."""
    summary: str
    components: list[DesignComponent]
    connections: list[DesignConnection]


def check_design(d: DesignDraft, wbs_ids: set[str]) -> list[str]:
    issues: list[str] = []
    ids = [c.id for c in d.components]
    known = set(ids)
    if not MIN_COMPONENTS <= len(ids) <= MAX_COMPONENTS:
        issues.append(f"Use {MIN_COMPONENTS}-{MAX_COMPONENTS} components (got {len(ids)}).")
    for dup in sorted({i for i in ids if ids.count(i) > 1}):
        issues.append(f"Duplicate component id {dup!r}.")
    if not any(c.kind == ComponentKind.client for c in d.components):
        issues.append("Add at least one client component (how users reach the system).")
    seen: set[tuple[str, str]] = set()
    for e in d.connections:
        for end in (e.source, e.target):
            if end not in known:
                issues.append(f"Connection {e.source} -> {e.target} uses unknown component {end!r}.")
        if e.source == e.target:
            issues.append(f"Connection {e.source} -> {e.target} connects a component to itself.")
        if (e.source, e.target) in seen:
            issues.append(f"Duplicate connection {e.source} -> {e.target}; merge the labels.")
        seen.add((e.source, e.target))
    linked = {e.source for e in d.connections} | {e.target for e in d.connections}
    for c in d.components:
        if c.id not in linked:
            issues.append(f"Component {c.id!r} has no connections.")
        bad = [w for w in c.wbs_ids if w not in wbs_ids]
        if bad:
            issues.append(f"Component {c.id!r} references unknown WBS ids {bad}.")
    return issues


def _wbs_outline(p: Project) -> str:
    return "\n".join(f"{'  ' * (depth - 1)}- {n.id} {n.name}" for n, depth in iter_nodes(p.wbs))


def generate_design(p: Project, *, model: str | None = None, cache: bool = False) -> SystemDesign:
    scope = ""
    if p.scope:
        scope = ("In scope:\n" + "\n".join(f"- {s}" for s in p.scope.in_scope)
                 + "\nOut of scope:\n" + "\n".join(f"- {s}" for s in p.scope.out_of_scope))
    prompt = llm.load_prompt("system_design.md", project=describe(p.input),
                             scope=scope or "(not available)",
                             wbs=_wbs_outline(p) or "(not available)",
                             kinds=", ".join(k.value for k in ComponentKind))
    wbs_ids = {n.id for n, _ in iter_nodes(p.wbs)}
    messages = [{"role": "system", "content": llm.load_prompt("system_pm.md")},
                {"role": "user", "content": prompt}]
    d = llm.structured(messages, DesignDraft, model=model, cache=cache, tag="system_design",
                       max_tokens=6000, check=lambda d: check_design(d, wbs_ids))
    p.design = SystemDesign(summary=d.summary, components=d.components,
                            connections=d.connections, model=model or get_settings().model)
    return p.design


def design_mermaid(d: SystemDesign) -> str:
    """Mermaid flowchart source (CLI output; pastes into GitHub/Markdown)."""
    shape = {ComponentKind.database: ("[(", ")]"), ComponentKind.cache: ("[(", ")]"),
             ComponentKind.queue: ("[[", "]]"), ComponentKind.external: ("{{", "}}"),
             ComponentKind.client: ("([", "])")}

    def text(s: str) -> str:
        return s.replace('"', "'")

    lines = ["flowchart TD"]
    for c in d.components:
        a, b = shape.get(c.kind, ("[", "]"))
        label = text(c.name) + (f"<br/><small>{text(c.tech)}</small>" if c.tech else "")
        lines.append(f'  {c.id}{a}"{label}"{b}')
    for e in d.connections:
        lines.append(f'  {e.source} -->|"{text(e.label)}"| {e.target}' if e.label
                     else f"  {e.source} --> {e.target}")
    return "\n".join(lines)
