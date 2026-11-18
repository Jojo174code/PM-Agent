# PM-Agent

AI project-management agent for small-to-medium software projects: charters,
WBS, CPM schedules and Gantt charts, progress tracking, risk registers, weekly
status reports and workload balancing. LLM calls go through OpenRouter.

See [PLAN.md](PLAN.md) for the design and build schedule.

## Setup

```bash
uv sync
cp .env.example .env      # add your OPENROUTER_API_KEY
uv run pm-agent ping      # smoke test against OpenRouter
uv run pytest             # offline tests
uv run pytest -m live     # tests that call OpenRouter
```
