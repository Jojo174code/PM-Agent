"""PM-Agent evaluation harness.

    uv run python evals/run_eval.py --out evals/results/run1
    uv run python evals/run_eval.py --out evals/results/run1 --suites agent --models anthropic/claude-haiku-5.5

Suites
  plan    10 sample projects -> charter/scope/WBS; automatic checks + blind LLM judge
  report  fixed fact sheet -> status narrative; grounding + blind LLM judge (3 repeats)
  agent   12 scripted chat scenarios on the simulated project; pass/fail on resulting state (3 repeats)

Every model call is logged with a run id, so cost/tokens/latency are attributed per run.
Results append to <out>/runs.jsonl; finished runs are skipped, so the harness is resumable.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import tempfile
import threading
import time
import traceback
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "evals"))

# Cheap models by default; Opus/Sonnet results from 2026-11-19 are kept, and they can
# still be run explicitly with --models.
MODELS = ["anthropic/claude-haiku-5.5", "google/gemini-3.8-flash"]
JUDGE = "openai/gpt-6.1-sol"
REPORT_REPEATS = 3
AGENT_REPEATS = 3

# Appended to every run id so a re-run of the same case (after a failure or a fix)
# is not credited with the calls, cost and attempts of earlier invocations.
SESSION = time.strftime("%Y%m%dT%H%M%S")

_write_lock = threading.Lock()
_stop = threading.Event()

# Errors that say nothing about the model (billing, rate limits, outages): such runs
# are not counted as done, so a resumed run retries them.
INFRA_MARKERS = ("Error code: 402", "Error code: 429", "Error code: 502", "Error code: 503",
                 "unreachable", "timed out", "Connection error")


def infra_error(rec: dict) -> bool:
    return any(m in str(rec.get("error", "")) for m in INFRA_MARKERS)


def _err(e: Exception) -> dict:
    out = {"error": str(e)[:500]}
    if getattr(e, "raw", ""):
        out["raw_tail"] = e.raw[-2000:]
    if "Error code: 402" in str(e):
        _stop.set()   # out of credits: stop starting new runs
    return out


def slug(model: str) -> str:
    return model.split("/")[-1]


# ---------------------------------------------------------------- per-run usage

def usage(log_path: Path, run_id: str) -> dict:
    calls = errors = 0
    cost = latency = 0.0
    tokens_in = tokens_out = 0
    tags: dict[str, int] = {}
    if log_path.exists():
        for line in log_path.read_text().splitlines():
            r = json.loads(line)
            if r.get("run") != run_id:
                continue
            if "error" in r:
                errors += 1
                continue
            calls += 1
            tags[r.get("tag", "")] = tags.get(r.get("tag", ""), 0) + 1
            cost += r.get("cost_usd") or 0
            latency += r.get("latency_s") or 0
            tokens_in += r.get("prompt_tokens") or 0
            tokens_out += r.get("completion_tokens") or 0
    return {"calls": calls, "errors": errors, "cost_usd": round(cost, 6),
            "llm_seconds": round(latency, 2), "prompt_tokens": tokens_in,
            "completion_tokens": tokens_out, "calls_by_tag": tags}


# ---------------------------------------------------------------- judge

def judge_plan(inp, project, run_id: str) -> dict:
    from pydantic import BaseModel, Field

    from pm_agent import llm
    from pm_agent.planning import describe, project_markdown

    class PlanScores(BaseModel):
        specificity: int = Field(ge=1, le=5)
        completeness: int = Field(ge=1, le=5)
        realism: int = Field(ge=1, le=5)
        measurability: int = Field(ge=1, le=5)
        consistency: int = Field(ge=1, le=5)
        overall: int = Field(ge=1, le=5)
        strengths: str
        weaknesses: str

    llm.RUN_ID.set(run_id)
    prompt = llm.load_prompt("judge_plan.md", project=describe(inp), plan=project_markdown(project))
    s = llm.structured([{"role": "user", "content": prompt}], PlanScores, model=JUDGE,
                       tag="judge_plan", max_tokens=4000)
    return s.model_dump()


def judge_report(facts: str, narrative: str, run_id: str) -> dict:
    from pydantic import BaseModel, Field

    from pm_agent import llm

    class ReportScores(BaseModel):
        accuracy: int = Field(ge=1, le=5)
        clarity: int = Field(ge=1, le=5)
        actionability: int = Field(ge=1, le=5)
        concision: int = Field(ge=1, le=5)
        overall: int = Field(ge=1, le=5)
        comment: str

    llm.RUN_ID.set(run_id)
    prompt = llm.load_prompt("judge_report.md", facts=facts, narrative=narrative)
    s = llm.structured([{"role": "user", "content": prompt}], ReportScores, model=JUDGE,
                       tag="judge_report", max_tokens=3000)
    return s.model_dump()


# ---------------------------------------------------------------- suites

def run_plan(model: str, project_file: Path, out: Path, log_path: Path) -> dict:
    from pm_agent import llm
    from pm_agent.models import ProjectInput
    from pm_agent.planning import iter_nodes, leaves, plan_project, team_capacity, total_effort
    from pm_agent.resources import level
    from pm_agent.scheduling import set_baseline

    run_id = f"plan|{model}|{project_file.stem}#{SESSION}"
    llm.RUN_ID.set(run_id)
    inp = ProjectInput.model_validate_json(project_file.read_text())
    rec: dict = {"suite": "plan", "model": model, "case": project_file.stem}
    t0 = time.monotonic()
    try:
        p = plan_project(inp, model=model)
    except Exception as e:  # validation never passed, provider error, ...
        rec.update(ok=False, **_err(e), wall_s=round(time.monotonic() - t0, 1),
                   usage=usage(log_path, run_id))
        return rec
    rec["wall_s"] = round(time.monotonic() - t0, 1)
    rec["usage"] = usage(log_path, run_id)
    lv = level(p)
    set_baseline(p)
    cap = team_capacity(inp)
    lvs = leaves(p.wbs)
    team_skills = {s.lower() for m in inp.team for s in m.skills}
    rec.update(
        ok=True,
        charter_attempts=rec["usage"]["calls_by_tag"].get("charter", 0),
        wbs_attempts=rec["usage"]["calls_by_tag"].get("wbs", 0),
        work_packages=len(lvs),
        wbs_depth=max(d for _, d in iter_nodes(p.wbs)),
        top_level_branches=len(p.wbs),
        effort_pd=round(total_effort(p.wbs), 1),
        capacity_pd=cap,
        load_ratio=round(total_effort(p.wbs) / cap, 3),
        deps_per_wp=round(sum(len(n.depends_on) for n in lvs) / max(len(lvs), 1), 2),
        skill_match=round(sum(n.skill.lower() in team_skills for n in lvs) / max(len(lvs), 1), 3),
        milestones=len(p.charter.milestones),
        objectives=len(p.charter.objectives),
        finish_unleveled=str(lv.finish_before),
        finish_leveled=str(lv.finish_after),
        deadline=str(inp.end_date),
        overrun_workdays=p.schedule.overrun_workdays,
        fits_deadline=p.schedule.overrun_workdays == 0,
        skill_gaps=len(lv.skill_gaps),
    )
    plans = out / "plans"
    plans.mkdir(exist_ok=True)
    (plans / f"{slug(model)}__{project_file.stem}.json").write_text(p.model_dump_json(indent=1))
    try:
        rec["judge"] = judge_plan(inp, p, f"judge|{run_id}")
    except Exception as e:
        rec["judge_error"] = str(e)[:300]
    return rec


def run_report(model: str, rep: int, out: Path, log_path: Path) -> dict:
    from pm_agent import llm
    from pm_agent.reporting import write_narrative

    run_id = f"report|{model}|{rep}#{SESSION}"
    llm.RUN_ID.set(run_id)
    facts = (ROOT / "evals/fixtures/status_facts_2027-02-22.txt").read_text()
    rec: dict = {"suite": "report", "model": model, "case": f"rep{rep}"}
    t0 = time.monotonic()
    try:
        narrative, issues = write_narrative(facts, model=model)
    except Exception as e:
        rec.update(ok=False, **_err(e), usage=usage(log_path, run_id))
        return rec
    rec["wall_s"] = round(time.monotonic() - t0, 1)
    rec["usage"] = usage(log_path, run_id)
    attempts = rec["usage"]["calls_by_tag"].get("status_report", 1)
    text = narrative.all_text()
    rec.update(ok=True, attempts=attempts, grounded_first_try=attempts == 1,
               final_issues=len(issues), issues=issues, words=len(text.split()),
               decisions=len(narrative.decisions_needed))
    (out / "reports").mkdir(exist_ok=True)
    (out / "reports" / f"{slug(model)}__rep{rep}.json").write_text(narrative.model_dump_json(indent=1))
    try:
        rec["judge"] = judge_report(facts, text, f"judge|{run_id}")
    except Exception as e:
        rec["judge_error"] = str(e)[:300]
    return rec


def run_agent(model: str, scenario, rep: int, out: Path, log_path: Path) -> dict:
    from pm_agent import llm
    from pm_agent.agent import AgentSession
    from pm_agent.models import Project
    from pm_agent.store import Store

    from agent_scenarios import AS_OF

    run_id = f"agent|{model}|{scenario.id}|{rep}#{SESSION}"
    llm.RUN_ID.set(run_id)
    rec: dict = {"suite": "agent", "model": model, "case": scenario.id, "rep": rep}
    base = Project.model_validate_json((ROOT / "evals/fixtures/campus_sim.json").read_text())
    with tempfile.TemporaryDirectory() as tmp:
        store = Store(Path(tmp) / "eval.db")
        store.save(base)
        before = store.get(base.id)
        session = AgentSession(base.id, as_of=AS_OF, model=model, store=store)
        t0 = time.monotonic()
        try:
            answer = session.ask(scenario.message)
        except Exception as e:
            rec.update(ok=False, passed=False, **_err(e), usage=usage(log_path, run_id))
            return rec
        after = store.get(base.id)
    passed, why = scenario.check(before, after, answer)
    tools = [c["function"]["name"] for m in session.messages if m.get("role") == "assistant"
             for c in (m.get("tool_calls") or [])]
    rec.update(ok=True, passed=bool(passed), reason=why, tool_calls=len(tools), tools=tools,
               answer=answer[:1500], wall_s=round(time.monotonic() - t0, 1),
               usage=usage(log_path, run_id))
    return rec


# ---------------------------------------------------------------- driver

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--models", nargs="*", default=MODELS)
    ap.add_argument("--suites", default="plan,report,agent")
    ap.add_argument("--projects", nargs="*", help="Project file stems (default: all)")
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()

    out = Path(args.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    log_path = out / "llm_calls.jsonl"
    os.environ["PM_LLM_LOG"] = str(log_path)
    os.environ["PM_DATA_DIR"] = str(out / "data")
    runs_path = out / "runs.jsonl"
    done = set()
    if runs_path.exists():
        for line in runs_path.read_text().splitlines():
            r = json.loads(line)
            if not infra_error(r):
                done.add((r["suite"], r["model"], r["case"], r.get("rep")))

    from agent_scenarios import SCENARIOS

    jobs = []
    suites = set(args.suites.split(","))
    projects = sorted((ROOT / "evals/projects").glob("*.json"))
    if args.projects:
        projects = [p for p in projects if p.stem in args.projects]
    for model in args.models:
        if "plan" in suites:
            jobs += [(("plan", model, p.stem, None), run_plan, (model, p, out, log_path)) for p in projects]
        if "report" in suites:
            jobs += [(("report", model, f"rep{i}", None), run_report, (model, i, out, log_path))
                     for i in range(REPORT_REPEATS)]
        if "agent" in suites:
            jobs += [(("agent", model, s.id, r), run_agent, (model, s, r, out, log_path))
                     for s in SCENARIOS for r in range(AGENT_REPEATS)]
    todo = [j for j in jobs if j[0] not in done]
    print(f"{len(jobs)} runs, {len(jobs) - len(todo)} already done, {len(todo)} to go", flush=True)
    # long planning runs first so the pool stays busy
    todo.sort(key=lambda j: j[0][0] != "plan")

    t_start = time.monotonic()
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        def guarded(fn, *a):
            if _stop.is_set():
                return None
            return fn(*a)

        futs = {pool.submit(guarded, fn, *a): key for key, fn, a in todo}
        for i, fut in enumerate(as_completed(futs), 1):
            key = futs[fut]
            try:
                rec = fut.result()
                if rec is None:   # skipped after running out of credits
                    continue
            except Exception:
                rec = {"suite": key[0], "model": key[1], "case": key[2], "rep": key[3], "ok": False,
                       "error": traceback.format_exc()[-800:]}
            with _write_lock, runs_path.open("a") as f:
                f.write(json.dumps(rec, default=str) + "\n")
            status = ("PASS" if rec.get("passed") else "FAIL") if key[0] == "agent" else \
                ("ok" if rec.get("ok") else "ERROR")
            print(f"[{i}/{len(todo)} {time.monotonic() - t_start:6.0f}s] {key[0]:6} {slug(key[1]):18} "
                  f"{key[2]:22} {status} ${rec.get('usage', {}).get('cost_usd', 0):.3f}", flush=True)
    if _stop.is_set():
        print("STOPPED: OpenRouter credits exhausted (402). Add credits and re-run the same "
              "command; finished runs are kept.", flush=True)
    print("done", flush=True)


if __name__ == "__main__":
    main()
