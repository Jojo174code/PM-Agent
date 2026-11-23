# PM-Agent — Implementation Plan

AI project-management agent for small-to-medium software projects
(brief: `docs/project-brief.pdf`).

## Core design principle

**The LLM handles language; deterministic code handles math and state.**

- LLM (via OpenRouter): turn a free-text description into a charter, scope, WBS,
  task estimates and dependencies; write risk narratives and status reports;
  understand chat commands ("mark login API 60% done").
- Code: critical-path scheduling, Gantt rendering, progress roll-ups, workload
  balancing, rule-based risk signals. These must be correct and reproducible,
  so they are never left to the model.

Every LLM output that feeds the system is validated against a Pydantic schema
(retry with the validation error on failure) before it touches the database.

## Stack

| Concern        | Choice                                                        |
|----------------|---------------------------------------------------------------|
| Language       | Python 3.12, managed with `uv`                                |
| LLM            | OpenRouter, OpenAI-compatible API (`openai` SDK, custom `base_url`) |
| Default model  | `anthropic/claude-haiku-5.5` (was Sonnet; switched for cost), override via `PM_MODEL` |
| Schemas        | Pydantic v2                                                   |
| Storage        | SQLite (`sqlite3` / SQLModel), one file per workspace         |
| Scheduling     | Own CPM implementation (forward/backward pass, float)         |
| Gantt          | Plotly timeline (UI) + Mermaid `gantt` export (reports)       |
| UI             | React + FastAPI web app (replaced the planned Streamlit app); Typer CLI |
| Reports        | Markdown → optional PDF/DOCX export                           |
| Tests / evals  | pytest + an eval suite of sample projects                     |

## Architecture

```
               ┌──────────── Streamlit UI / CLI ────────────┐
               │   forms (planning)   +   agent chat panel  │
               └──────────────┬─────────────────────────────┘
                              │
                      ┌───────▼────────┐
                      │  Agent loop    │  tool-calling over OpenRouter
                      └───────┬────────┘
     ┌──────────┬─────────────┼──────────────┬───────────┬────────────┐
 planning    scheduling    tracking      resources     risks      reporting
 (LLM)       (CPM, code)   (code)        (code)        (rules+LLM) (LLM over data)
     └──────────┴─────────────┴──────┬───────┴───────────┴────────────┘
                                     │
                              SQLite store  +  llm_calls.jsonl (observability)
```

### Layout

```
PM-Agent/
├── pyproject.toml
├── .env.example            # OPENROUTER_API_KEY, PM_MODEL
├── prompts/                # all prompts as files, changes logged in PROMPTS.md
├── src/pm_agent/
│   ├── llm.py              # OpenRouter client: retries, cache, token/cost stats, JSON-schema mode
│   ├── models.py           # Pydantic: Project, Charter, Scope, WBSNode, Task, Member, Risk, StatusReport
│   ├── store.py            # SQLite persistence + weekly snapshots
│   ├── planning.py         # charter, scope statement, WBS generation
│   ├── scheduling.py       # CPM, calendar/working days, milestones
│   ├── gantt.py            # Plotly + Mermaid renderers
│   ├── tracking.py         # progress updates, roll-up, earned value (PV/EV/SPI)
│   ├── resources.py        # assignment + greedy workload leveling
│   ├── risks.py            # rule-based signals + LLM mitigation plans
│   ├── reporting.py        # weekly status report from snapshot diff
│   ├── agent.py            # tool definitions + tool-calling loop
│   ├── cli.py
│   └── app.py              # Streamlit
├── evals/                  # sample projects + scoring scripts
└── tests/
```

## Modules (mapped to the brief's 7 objectives)

1. **Charter** (Obj 1): description, budget, timeline, team → `Charter`
   (purpose, objectives, success criteria, stakeholders, high-level milestones,
   budget summary, assumptions, constraints) + `ScopeStatement` (in/out of scope,
   deliverables, acceptance criteria).
2. **WBS** (Obj 2): hierarchical decomposition, 3 levels, work packages carry
   estimate (days, optimistic/likely/pessimistic for PERT), required skill,
   dependencies. Validation: no cycles, unique IDs, every leaf is estimated,
   dependency IDs exist.
3. **Schedule + Gantt** (Obj 3): CPM over work packages → early/late start/finish,
   float, critical path; respects working days and team capacity. Gantt
   highlights the critical path and milestones.
4. **Tracking** (Obj 4): percent-complete / status / actual dates per task,
   via form or natural language through the agent. Roll-up to WBS parents,
   milestone status, planned vs actual, simple earned value (SPI).
5. **Risks** (Obj 5): deterministic signals (task behind plan, zero-float task
   slipping, over-allocated member, budget burn > progress, single point of
   failure on a skill) + LLM-identified risks from the description. Risk register
   with probability × impact score; LLM proposes mitigation and owner.
6. **Weekly status report** (Obj 6): diff this week's snapshot vs last →
   facts (completed, slipped, upcoming, RAG status, risks) computed in code,
   LLM writes the narrative. Every claim in the report is grounded in those facts.
7. **Resources** (Obj 7): match tasks to members by skill and availability;
   greedy leveling that shifts non-critical tasks within float to keep each
   member ≤ 100% load; utilization chart.

## Agent

Tool-calling loop (OpenAI-format tools, works through OpenRouter). Tools:
`create_project`, `generate_plan`, `build_schedule`, `update_task`,
`assign_resources`, `assess_risks`, `generate_status_report`, `query_project`,
`render_gantt`. Guards: max steps per turn, write tools confirm before
destructive changes, all tool args validated by Pydantic.

## Reliability, evals, observability

- `llm.py` logs every call (model, tokens, cost, latency, prompt name) to
  `llm_calls.jsonl`; disk cache for deterministic re-runs.
- Eval set: ~10 sample project descriptions (web app, mobile app, data
  pipeline, …). Automatic checks: schema-valid, WBS acyclic and complete,
  schedule fits the timeline, report facts match DB. LLM-as-judge rubric for
  charter/report quality. Compare 2–3 OpenRouter models on quality vs cost —
  this makes a good results section for the write-up.

## Build order

| Phase | Deliverable                                                  |
|-------|--------------------------------------------------------------|
| 0     | Scaffold: uv project, `llm.py`, models, SQLite store, CLI stub, smoke test hitting OpenRouter |
| 1     | Planning: charter + scope + WBS (Obj 1–2)                    |
| 2     | CPM scheduling + Gantt (Obj 3)                               |
| 3     | Tracking + snapshots (Obj 4)                                 |
| 4     | Resource allocation + leveling (Obj 7)                       |
| 5     | Risk register (Obj 5)                                        |
| 6     | Weekly status reports (Obj 6)                                |
| 7     | Agent chat + Streamlit UI tying everything together          |
| 8     | Eval suite, model comparison, write-up                       |

Each phase ends with tests passing and a commit.

## Schedule (solo, due **2026-12-02**)

| Dates          | Phases                                   |
|----------------|------------------------------------------|
| Nov 18         | 0 — scaffold                             |
| Nov 19–20      | 1 — planning                             |
| Nov 21–22      | 2 — scheduling + Gantt                   |
| Nov 23–24      | 3, 4 — tracking, resources               |
| Nov 25–26      | 5, 6 — risks, status reports             |
| Nov 27–28      | 7 — agent + Streamlit UI                 |
| Nov 29–30      | 8 — evals, model comparison              |
| Dec 1          | Write-up, demo recording, buffer         |
| Dec 2          | Submit                                   |

Eval model comparison (cost not a constraint): `anthropic/claude-opus-5.5`,
`anthropic/claude-sonnet-5.5`, `anthropic/claude-haiku-5.5`,
`google/gemini-3.8-flash`.

## Open questions

- Required deliverables (report? demo? presentation?) — not stated in the brief.
