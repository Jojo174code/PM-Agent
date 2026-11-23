"""Summarize an eval run into tables (summary.md, summary.json) and paper figures.

    uv run python evals/summarize.py evals/results/2026-11-19
"""

from __future__ import annotations

import json
import statistics as st
import sys
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

# Categorical slots 1-4 of the validated reference palette (light mode), fixed per model.
COLORS = {"claude-opus-5.5": "#2a78d6", "claude-sonnet-5.5": "#eb6834",
          "claude-haiku-5.5": "#1baf7a", "gemini-3.8-flash": "#eda100"}
MARKERS = {"claude-opus-5.5": "o", "claude-sonnet-5.5": "s", "claude-haiku-5.5": "^", "gemini-3.8-flash": "D"}
ORDER = list(COLORS)
SURFACE, INK, INK2, GRID = "#fcfcfb", "#0b0b0b", "#52514e", "#e4e3df"
PLAN_CRITERIA = ["specificity", "completeness", "realism", "measurability", "consistency", "overall"]
REPORT_CRITERIA = ["accuracy", "clarity", "actionability", "concision", "overall"]


def slug(m: str) -> str:
    return m.split("/")[-1]


def mean(xs):
    xs = [x for x in xs if x is not None]
    return round(float(st.mean(xs)), 3) if xs else None


def median(xs):
    xs = [x for x in xs if x is not None]
    return round(st.median(xs), 2) if xs else None


def pct(n, d):
    return round(100 * n / d, 1) if d else None


INFRA_MARKERS = ("Error code: 402", "Error code: 429", "Error code: 502", "Error code: 503",
                 "unreachable", "timed out", "Connection error")


def load(out: Path) -> tuple[list[dict], int]:
    """Latest record per run key; runs that failed for infrastructure reasons
    (credits, rate limits, outages) are excluded and counted separately."""
    latest: dict[tuple, dict] = {}
    for line in (out / "runs.jsonl").read_text().splitlines():
        r = json.loads(line)
        latest[(r["suite"], r["model"], r["case"], r.get("rep"))] = r
    infra = [r for r in latest.values() if any(m in str(r.get("error", "")) for m in INFRA_MARKERS)]
    return [r for r in latest.values() if r not in infra], len(infra)


def aggregate(runs: list[dict], out: Path) -> dict:
    by = defaultdict(lambda: defaultdict(list))
    for r in runs:
        by[slug(r["model"])][r["suite"]].append(r)
    res: dict = {}
    for m in [m for m in ORDER if m in by] + [m for m in by if m not in ORDER]:
        plan, rep, agent = by[m]["plan"], by[m]["report"], by[m]["agent"]
        ok_plans = [r for r in plan if r.get("ok")]
        judged = [r["judge"] for r in ok_plans if r.get("judge")]
        ok_reps = [r for r in rep if r.get("ok")]
        rjudged = [r["judge"] for r in ok_reps if r.get("judge")]
        scen = defaultdict(list)
        for r in agent:
            scen[r["case"]].append(bool(r.get("passed")))
        res[m] = {
            "plan": {
                "runs": len(plan), "success_pct": pct(len(ok_plans), len(plan)),
                "first_pass_pct": pct(sum(r["charter_attempts"] == 1 and r["wbs_attempts"] == 1 for r in ok_plans), len(ok_plans)),
                "mean_attempts": mean([r["charter_attempts"] + r["wbs_attempts"] for r in ok_plans]),
                "judge": {c: mean([j[c] for j in judged]) for c in PLAN_CRITERIA},
                "work_packages": mean([r["work_packages"] for r in ok_plans]),
                "load_ratio": mean([r["load_ratio"] for r in ok_plans]),
                "deps_per_wp": mean([r["deps_per_wp"] for r in ok_plans]),
                "skill_match_pct": mean([100 * r["skill_match"] for r in ok_plans]),
                "fits_deadline_pct": pct(sum(r["fits_deadline"] for r in ok_plans), len(ok_plans)),
                "mean_overrun_wd": mean([r["overrun_workdays"] for r in ok_plans]),
                "cost_usd": mean([r["usage"]["cost_usd"] for r in ok_plans]),
                "wall_s_median": median([r["wall_s"] for r in ok_plans]),
                "completion_tokens": mean([r["usage"]["completion_tokens"] for r in ok_plans]),
                "errors": [f"{r['case']}: {r.get('error', '')[:120]}" for r in plan if not r.get("ok")],
            },
            "report": {
                "runs": len(rep), "success_pct": pct(len(ok_reps), len(rep)),
                "grounded_first_try_pct": pct(sum(r["grounded_first_try"] for r in ok_reps), len(ok_reps)),
                "residual_issues": mean([r["final_issues"] for r in ok_reps]),
                "words": mean([r["words"] for r in ok_reps]),
                "judge": {c: mean([j[c] for j in rjudged]) for c in REPORT_CRITERIA},
                "cost_usd": mean([r["usage"]["cost_usd"] for r in ok_reps]),
                "wall_s_median": median([r.get("wall_s") for r in ok_reps]),
            },
            "agent": {
                "runs": len(agent), "pass_pct": pct(sum(bool(r.get("passed")) for r in agent), len(agent)),
                "by_scenario": {k: pct(sum(v), len(v)) for k, v in scen.items()},
                "tool_calls": mean([r.get("tool_calls") for r in agent if r.get("ok")]),
                "cost_usd": mean([r["usage"]["cost_usd"] for r in agent if r.get("usage")]),
                "wall_s_median": median([r.get("wall_s") for r in agent if r.get("ok")]),
                "failures": [f"{r['case']}#{r.get('rep')}: {r.get('reason') or r.get('error', '')[:120]}"
                             for r in agent if not r.get("passed")],
            },
        }
    # total spend including the judge
    total = judge = 0.0
    for line in (out / "llm_calls.jsonl").read_text().splitlines():
        r = json.loads(line)
        c = r.get("cost_usd") or 0
        total += c
        if str(r.get("run", "")).startswith("judge|"):
            judge += c
    res["_totals"] = {"cost_usd": round(total, 2), "judge_cost_usd": round(judge, 2), "runs": len(runs)}
    return res


# ---------------------------------------------------------------- markdown

def fmt(v, suffix="", nd=2):
    if v is None:
        return "—"
    return f"{v:.{nd}f}{suffix}" if isinstance(v, float) else f"{v}{suffix}"


def markdown(res: dict) -> str:
    ms = [m for m in res if not m.startswith("_")]
    t = res["_totals"]
    L = [f"# Evaluation results", "",
         f"{t['runs']} runs · total spend ${t['cost_usd']:.2f} (judge ${t['judge_cost_usd']:.2f})"
         + (f" · {t['infra_excluded']} runs excluded for infrastructure errors (credits/rate limits)" if t.get('infra_excluded') else "")
         + ". "
         "Judge scores are 1-5 from a blind LLM judge of a different model family.", "",
         f"## Planning ({max(res[m]['plan']['runs'] for m in ms)} projects per model)", "",
         "| Model | Success | First-pass valid | Judge overall | Specificity | Completeness | Realism | Measurability | Consistency | Work packages | Effort/capacity | Fits deadline (leveled) | Cost/plan | Median time |",
         "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for m in ms:
        p = res[m]["plan"]; j = p["judge"]
        L.append(f"| {m} | {fmt(p['success_pct'], '%', 0)} | {fmt(p['first_pass_pct'], '%', 0)} | **{fmt(j['overall'])}** | "
                 f"{fmt(j['specificity'])} | {fmt(j['completeness'])} | {fmt(j['realism'])} | {fmt(j['measurability'])} | "
                 f"{fmt(j['consistency'])} | {fmt(p['work_packages'], '', 1)} | {fmt(p['load_ratio'])} | "
                 f"{fmt(p['fits_deadline_pct'], '%', 0)} | ${fmt(p['cost_usd'], '', 3)} | {fmt(p['wall_s_median'], ' s', 0)} |")
    L += ["", "## Status reports (same fact sheet, 3 repeats)", "",
          "| Model | Grounded first try | Residual issues | Words | Judge overall | Accuracy | Clarity | Actionability | Concision | Cost | Median time |",
          "|---|---|---|---|---|---|---|---|---|---|---|"]
    for m in ms:
        r = res[m]["report"]; j = r["judge"]
        L.append(f"| {m} | {fmt(r['grounded_first_try_pct'], '%', 0)} | {fmt(r['residual_issues'])} | {fmt(r['words'], '', 0)} | "
                 f"**{fmt(j['overall'])}** | {fmt(j['accuracy'])} | {fmt(j['clarity'])} | {fmt(j['actionability'])} | "
                 f"{fmt(j['concision'])} | ${fmt(r['cost_usd'], '', 4)} | {fmt(r['wall_s_median'], ' s', 0)} |")
    scen = sorted({s for m in ms for s in res[m]["agent"]["by_scenario"]})
    L += ["", "## Agent tool use (12 scenarios x 3 repeats)", "",
          "| Model | Pass rate | Tool calls/turn | Cost/turn | Median time |", "|---|---|---|---|---|"]
    for m in ms:
        a = res[m]["agent"]
        L.append(f"| {m} | **{fmt(a['pass_pct'], '%', 1)}** | {fmt(a['tool_calls'], '', 1)} | ${fmt(a['cost_usd'], '', 4)} | {fmt(a['wall_s_median'], ' s', 1)} |")
    L += ["", "| Scenario | " + " | ".join(ms) + " |", "|---|" + "---|" * len(ms)]
    for s in scen:
        L.append(f"| {s} | " + " | ".join(fmt(res[m]['agent']['by_scenario'].get(s), '%', 0) for m in ms) + " |")
    fails = [(m, f) for m in ms for f in res[m]["agent"]["failures"]]
    errs = [(m, e) for m in ms for e in res[m]["plan"]["errors"]]
    if fails or errs:
        L += ["", "## Failures", ""]
        L += [f"- agent · {m} · {f}" for m, f in fails]
        L += [f"- plan · {m} · {e}" for m, e in errs]
    L += ["", "## Figures", "", "![Plan quality](figures/plan_quality.svg)", "",
          "![Quality vs cost](figures/quality_vs_cost.svg)", "", "![Agent](figures/agent_scenarios.svg)", ""]
    return "\n".join(L)


# ---------------------------------------------------------------- figures

def _style(ax):
    ax.set_facecolor(SURFACE)
    for s in ("top", "right", "left"):
        ax.spines[s].set_visible(False)
    ax.spines["bottom"].set_color(GRID)
    ax.tick_params(colors=INK2, labelsize=9, length=0)
    ax.yaxis.grid(True, color=GRID, linewidth=0.8)
    ax.set_axisbelow(True)


def has_plans(res, m):
    return res[m]["plan"]["judge"]["overall"] is not None


def fig_plan_quality(res, path):
    ms = [m for m in ORDER if m in res and has_plans(res, m)]
    fig, ax = plt.subplots(figsize=(9, 3.8), facecolor=SURFACE)
    _style(ax)
    n, w = len(ms), 0.8 / len(ms)
    for i, m in enumerate(ms):
        vals = [res[m]["plan"]["judge"][c] or 0 for c in PLAN_CRITERIA]
        xs = [k + (i - (n - 1) / 2) * w for k in range(len(PLAN_CRITERIA))]
        ax.bar(xs, vals, width=w, color=COLORS[m], edgecolor=SURFACE, linewidth=2, label=m)
        # selective direct label: only the 'overall' group
        ax.text(xs[-1], vals[-1] + 0.06, f"{vals[-1]:.1f}", ha="center", va="bottom", fontsize=8, color=INK)
    ax.set_xticks(range(len(PLAN_CRITERIA)), [c.capitalize() for c in PLAN_CRITERIA])
    ax.set_ylim(0, 5.3)
    ax.set_ylabel("Judge score (1-5)", color=INK2, fontsize=9)
    n_proj = max(res[m]["plan"]["runs"] for m in ms)
    ax.set_title(f"Plan quality by criterion (blind LLM judge, {n_proj} projects per model)", loc="left",
                 fontsize=11, color=INK)
    ax.legend(frameon=False, fontsize=8.5, ncol=n, loc="upper left", bbox_to_anchor=(0, -0.1), labelcolor=INK)
    fig.tight_layout()
    fig.savefig(path.with_suffix(".svg")); fig.savefig(path.with_suffix(".png"), dpi=200)
    plt.close(fig)


def load_reference(out: Path, res: dict) -> dict:
    """Plan results from an earlier WBS schema (runs_plan_schema_v1.jsonl) for
    models with no current plan runs; drawn hollow as a reference."""
    path = out / "runs_plan_schema_v1.jsonl"
    ref: dict = {}
    if not path.exists():
        return ref
    by = defaultdict(list)
    for line in path.read_text().splitlines():
        r = json.loads(line)
        if r.get("ok") and r.get("judge"):
            by[slug(r["model"])].append(r)
    for m, rs in by.items():
        if m in res and has_plans(res, m):
            continue
        ref[m] = {"cost_usd": mean([r["usage"]["cost_usd"] for r in rs]),
                  "wall_s_median": median([r["wall_s"] for r in rs]),
                  "overall": mean([r["judge"]["overall"] for r in rs]), "runs": len(rs)}
    return ref


def fig_quality_cost(res, path, ref=None):
    from matplotlib.ticker import FuncFormatter

    ref = ref or {}
    ms = [m for m in ORDER if m in res and has_plans(res, m)]
    fig, axes = plt.subplots(1, 2, figsize=(9, 3.6), facecolor=SURFACE)
    panels = [("cost_usd", "Mean cost per plan (USD)"), ("wall_s_median", "Median time per plan (s)")]
    for ax, (key, label) in zip(axes, panels):
        _style(ax)
        ax.xaxis.grid(True, color=GRID, linewidth=0.8)
        pts = [(res[m]["plan"][key], res[m]["plan"]["judge"]["overall"], m, False) for m in ms]
        pts += [(ref[m][key], ref[m]["overall"], m, True) for m in ORDER if m in ref]
        pts = [p for p in pts if p[0] is not None and p[1] is not None]
        xs = [p[0] for p in pts]
        log = key == "cost_usd"
        span = (max(xs) / min(xs)) if log else (max(xs) - min(xs)) or 1
        placed: list[tuple[float, float]] = []
        for x, y, m, hollow in pts:
            if hollow:
                ax.scatter([x], [y], s=70, facecolor=SURFACE, edgecolor=COLORS[m], marker=MARKERS[m],
                           linewidth=1.6, zorder=3)
            else:
                ax.scatter([x], [y], s=70, color=COLORS[m], marker=MARKERS[m], edgecolor=SURFACE,
                           linewidth=2, zorder=3)
            # move the label below the point when an earlier label sits close by
            near = [px for px, py in placed if abs(y - py) < 0.2
                    and (abs(x / px - 1) < 0.6 if log else abs(x - px) < 0.12 * span)]
            placed.append((x, y))
            # crowded by a point on the right: label on the left, unless at the left edge
            left = bool(near) and max(near) > x and x > min(xs)
            ax.annotate(m.replace("claude-", "") + ("*" if hollow else ""), (x, y),
                        xytext=(-9, 4) if left else (7, -12 if near else 4), ha="right" if left else "left",
                        textcoords="offset points", fontsize=8.5, color=INK2 if hollow else INK)
        ax.set_xlabel(label, color=INK2, fontsize=9)
        ax.set_ylabel("Judge overall (1-5)", color=INK2, fontsize=9)
        ax.set_ylim(1, 5)
        if key == "cost_usd":
            ax.set_xscale("log")
            ax.xaxis.set_major_formatter(FuncFormatter(lambda v, _: f"${v:g}"))
            ax.xaxis.set_minor_formatter(FuncFormatter(lambda v, _: ""))
    axes[0].set_title("Plan quality vs cost and time", loc="left", fontsize=11, color=INK)
    if ref:
        fig.text(0.01, 0.01, "* hollow: earlier WBS schema (v1), shown for reference", fontsize=7.5, color=INK2)
    fig.tight_layout()
    fig.savefig(path.with_suffix(".svg")); fig.savefig(path.with_suffix(".png"), dpi=200)
    plt.close(fig)


def fig_agent(res, path):
    """Sequential single-hue heatmap: pass rate per scenario and model."""
    from matplotlib.colors import LinearSegmentedColormap

    ms = [m for m in ORDER if m in res]
    scen = sorted({s for m in ms for s in res[m]["agent"]["by_scenario"]})
    data = [[res[m]["agent"]["by_scenario"].get(s, float("nan")) for m in ms] for s in scen]
    cmap = LinearSegmentedColormap.from_list("blue", ["#eef4fc", "#2a78d6"])
    cmap.set_bad(GRID)
    fig, ax = plt.subplots(figsize=(7.5, 0.38 * len(scen) + 1.4), facecolor=SURFACE)
    ax.imshow(data, cmap=cmap, vmin=0, vmax=100, aspect="auto")
    ax.set_xticks(range(len(ms)), [m.replace("claude-", "") for m in ms], fontsize=9, color=INK)
    ax.set_yticks(range(len(scen)), [s.replace("_", " ") for s in scen], fontsize=9, color=INK)
    ax.tick_params(length=0)
    for s in ax.spines.values():
        s.set_visible(False)
    ax.set_xticks([x - 0.5 for x in range(1, len(ms))], minor=True)
    ax.set_yticks([y - 0.5 for y in range(1, len(scen))], minor=True)
    ax.grid(which="minor", color=SURFACE, linewidth=2)
    for i, row in enumerate(data):
        for k, v in enumerate(row):
            if v != v:   # NaN: no completed run for this scenario
                ax.text(k, i, "n/a", ha="center", va="center", fontsize=8, color=INK2)
            else:
                ax.text(k, i, f"{v:.0f}%", ha="center", va="center", fontsize=8.5,
                        color="white" if v > 60 else INK)
    ax.set_title("Agent scenarios: pass rate (3 runs each)", loc="left", fontsize=11, color=INK)
    fig.tight_layout()
    fig.savefig(path.with_suffix(".svg")); fig.savefig(path.with_suffix(".png"), dpi=200)
    plt.close(fig)


def main() -> None:
    out = Path(sys.argv[1])
    runs, infra = load(out)
    res = aggregate(runs, out)
    res["_totals"]["infra_excluded"] = infra
    (out / "summary.json").write_text(json.dumps(res, indent=2))
    figs = out / "figures"
    figs.mkdir(exist_ok=True)
    fig_plan_quality(res, figs / "plan_quality")
    fig_quality_cost(res, figs / "quality_vs_cost", load_reference(out, res))
    fig_agent(res, figs / "agent_scenarios")
    (out / "summary.md").write_text(markdown(res))
    print((out / "summary.md").read_text())


if __name__ == "__main__":
    main()
