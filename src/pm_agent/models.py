"""Domain model. The whole project is one Pydantic aggregate (`Project`) that is
stored as JSON; LLM outputs are validated against these same classes."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from enum import Enum

from pydantic import BaseModel, Field, model_validator


def new_id() -> str:
    return uuid.uuid4().hex[:8]


# ---------- inputs ----------

class Member(BaseModel):
    name: str
    role: str = ""
    skills: list[str] = Field(default_factory=list)
    hours_per_week: float = Field(40, gt=0, le=80)


class ProjectInput(BaseModel):
    name: str
    description: str
    budget: float = Field(ge=0, description="Total budget in USD")
    start_date: date
    end_date: date
    team: list[Member] = Field(min_length=1)
    holidays: list[date] = Field(default_factory=list,
                                 description="Non-working weekdays (public holidays, breaks)")

    @model_validator(mode="after")
    def _dates(self) -> ProjectInput:
        if self.end_date <= self.start_date:
            raise ValueError("end_date must be after start_date")
        return self


# ---------- planning outputs (LLM) ----------

class Milestone(BaseModel):
    name: str
    target_date: date | None = None
    description: str = ""


class Charter(BaseModel):
    purpose: str
    objectives: list[str]
    success_criteria: list[str]
    stakeholders: list[str]
    milestones: list[Milestone]
    budget_summary: str
    assumptions: list[str]
    constraints: list[str]


class ScopeStatement(BaseModel):
    in_scope: list[str]
    out_of_scope: list[str]
    deliverables: list[str]
    acceptance_criteria: list[str]


class Estimate(BaseModel):
    """Effort in person-days (PERT three-point)."""
    optimistic: float = Field(gt=0)
    likely: float = Field(gt=0)
    pessimistic: float = Field(gt=0)

    @property
    def expected(self) -> float:
        return (self.optimistic + 4 * self.likely + self.pessimistic) / 6


class WBSNode(BaseModel):
    id: str = Field(description="Hierarchical code, e.g. '1', '1.2', '1.2.3'")
    name: str
    description: str = ""
    children: list[WBSNode] = Field(default_factory=list)
    # work-package fields (leaves only)
    estimate: Estimate | None = None
    skill: str = ""
    depends_on: list[str] = Field(default_factory=list,
                                  description="IDs of work packages that must finish first")

    @property
    def is_leaf(self) -> bool:
        return not self.children


# ---------- execution ----------

class TaskStatus(str, Enum):
    not_started = "not_started"
    in_progress = "in_progress"
    blocked = "blocked"
    done = "done"


class Task(BaseModel):
    """A scheduled, trackable work package (created from a WBS leaf)."""
    id: str
    name: str
    duration_days: float
    depends_on: list[str] = Field(default_factory=list)
    skill: str = ""
    assignee: str | None = None
    assignment_locked: bool = Field(False, description="Manually assigned; leveling keeps it")
    resource_after: list[str] = Field(
        default_factory=list,
        description="Task the same assignee does just before this one (set by leveling)")
    # schedule (computed by CPM)
    early_start: date | None = None
    early_finish: date | None = None
    late_start: date | None = None
    late_finish: date | None = None
    total_float: float | None = None
    # baseline (frozen copy of the approved plan, for planned-vs-actual)
    baseline_start: date | None = None
    baseline_finish: date | None = None
    # tracking
    status: TaskStatus = TaskStatus.not_started
    percent_complete: float = Field(0, ge=0, le=100)
    actual_start: date | None = None
    actual_finish: date | None = None
    notes: str = ""


class RiskStatus(str, Enum):
    open = "open"
    mitigating = "mitigating"
    closed = "closed"


class Risk(BaseModel):
    id: str = Field(default_factory=new_id)
    title: str
    description: str
    category: str = ""
    probability: int = Field(ge=1, le=5)
    impact: int = Field(ge=1, le=5)
    mitigation: str = ""
    owner: str = ""
    source: str = Field("llm", description="'llm' or the name of the rule that raised it")
    status: RiskStatus = RiskStatus.open
    evidence: str = Field("", description="Facts that triggered a rule-based risk")
    updated: date | None = None

    @property
    def score(self) -> int:
        return self.probability * self.impact


class StatusReport(BaseModel):
    as_of: date
    rag: str = Field(pattern="^(red|amber|green)$")
    markdown: str
    model: str = ""
    grounding_issues: list[str] = Field(default_factory=list,
                                        description="Unverified claims left after retries")
    created_at: datetime = Field(default_factory=datetime.now)


class ScheduleSummary(BaseModel):
    """Result of the last CPM run (task-level dates live on each Task)."""
    computed_at: datetime = Field(default_factory=datetime.now)
    start: date
    finish: date
    duration_workdays: float
    critical_path: list[str] = Field(description="Critical task IDs, in topological order")
    overrun_workdays: float = Field(0, description="> 0 when finish is after the deadline")
    status_date: date | None = Field(None, description="Progress cut-off this forecast uses")
    baseline_finish: date | None = None
    resource_leveled: bool = False


class ComponentKind(str, Enum):
    client = "client"        # browser / mobile / desktop app, admin console
    edge = "edge"            # CDN, load balancer, API gateway
    service = "service"      # backend service or API
    worker = "worker"        # background job, scheduler, stream processor
    database = "database"
    cache = "cache"
    queue = "queue"          # message queue, event bus
    storage = "storage"      # object / file storage
    external = "external"    # third-party API or SaaS (payments, auth, email, maps, LLM)


class DesignComponent(BaseModel):
    id: str = Field(description="Short snake_case id, e.g. 'web_app', 'orders_db'")
    name: str
    kind: ComponentKind
    tech: str = Field("", description="Concrete technology, e.g. 'React Native', 'PostgreSQL'")
    responsibility: str = Field("", description="One sentence: what this component does")
    wbs_ids: list[str] = Field(default_factory=list,
                               description="WBS items that build this component")


class DesignConnection(BaseModel):
    source: str = Field(description="Component id that initiates the call or sends the data")
    target: str
    label: str = Field("", description="What flows, e.g. 'REST /orders', 'order.created event'")


class SystemDesign(BaseModel):
    """High-level architecture of the software the project is building (LLM-drafted)."""
    summary: str = Field(description="2-3 sentences describing the architecture")
    components: list[DesignComponent]
    connections: list[DesignConnection]
    model: str = ""
    created_at: datetime = Field(default_factory=datetime.now)


# ---------- aggregate ----------

class Project(BaseModel):
    id: str = Field(default_factory=new_id)
    input: ProjectInput
    charter: Charter | None = None
    scope: ScopeStatement | None = None
    wbs: list[WBSNode] = Field(default_factory=list)
    tasks: list[Task] = Field(default_factory=list)
    schedule: ScheduleSummary | None = None
    risks: list[Risk] = Field(default_factory=list)
    reports: list[StatusReport] = Field(default_factory=list)
    design: SystemDesign | None = None
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)

    @property
    def name(self) -> str:
        return self.input.name

    def task(self, task_id: str) -> Task:
        for t in self.tasks:
            if t.id == task_id:
                return t
        raise KeyError(f"No task {task_id!r}")
