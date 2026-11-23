# PM-Agent

AI project-management agent for small-to-medium software projects: charters,
WBS, CPM schedules and Gantt charts, progress tracking, risk registers, weekly
status reports and workload balancing. LLM calls go through OpenRouter.

See [REPORT.md](REPORT.md) for the project report and evaluation results, and
[PLAN.md](PLAN.md) for the design and build schedule.

## Setup

```bash
uv sync
cd web && npm ci && cd ..   # frontend dependencies
cp .env.example .env      # add your OPENROUTER_API_KEY
uv run pm-agent ping      # smoke test against OpenRouter
uv run pytest             # offline tests
uv run pytest -m live     # tests that call OpenRouter
```

## Usage

### Web app

```bash
uv run pm-agent ui        # builds the frontend on first run (needs Node 20+), opens the browser
```

React + TypeScript frontend (`web/`, Vite, Tailwind, shadcn/ui, Recharts) served by a
FastAPI backend (`src/pm_agent/api.py`). Pages: Overview · Schedule (Gantt) · Board ·
Team · Risks · Reports · Plan · Assistant · System design. Frontend dev mode with hot reload:

```bash
uv run uvicorn pm_agent.api:app --port 8000   # API
cd web && npm run dev                          # http://localhost:5173 (proxies /api)
```

### Chat with the agent

```bash
uv run pm-agent chat <id> --as-of 2027-02-24 "Ana finished the organizer API yesterday"
uv run pm-agent chat <id>          # interactive
```

### Command line

```bash
# Plan: charter, scope, WBS, CPM schedule, baseline
uv run pm-agent new examples/campus_events.json --out plan.md
uv run pm-agent list
uv run pm-agent show <id>

# Schedule + Gantt
uv run pm-agent schedule <id> --html gantt.html --out schedule.md

# Resources: assign by skill + level workloads (done automatically by `new`)
uv run pm-agent level <id> --html charts.html --out resources.md
uv run pm-agent assign <id> 3.2.2 Ana      # manual, kept on re-level

# Track progress
uv run pm-agent update <id> 3.2.1 --pct 60 --as-of 2027-02-01
uv run pm-agent update <id> 3.2.2 --status blocked --note "Waiting on IT for SSO tenant"
uv run pm-agent update <id> 1.1.1 --status done --finish 2027-01-13
uv run pm-agent progress <id> --as-of 2027-02-01 --snapshot

# Risks: rule-based detection + AI-identified risks and mitigations
uv run pm-agent risks <id> --as-of 2027-02-22 --out risks.md

# System design of the software being built (Mermaid flowchart)
uv run pm-agent design <id> --out design.md

# Weekly status report (facts from data, narrative by the LLM, grounding-checked)
uv run pm-agent report <id> --as-of 2027-02-22 --out status.md

# Demo data: simulate 6 weeks of progress on a copy
uv run pm-agent copy <id> --name "Demo"
uv run python examples/simulate_progress.py <copy-id> --weeks 6
```

Status dates are start-of-day: "as of 2027-02-01" means work done through Jan 31.
