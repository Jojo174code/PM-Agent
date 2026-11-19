"""Streamlit web UI.  Run with:  uv run pm-agent ui   (or: streamlit run src/pm_agent/app.py)"""

from __future__ import annotations

from datetime import date, timedelta

import pandas as pd
import streamlit as st

from pm_agent import llm
from pm_agent.config import get_settings
from pm_agent.models import Member, ProjectInput, RiskStatus, TaskStatus
from pm_agent.store import Store

st.set_page_config(page_title="PM-Agent", page_icon="📋", layout="wide")
store = Store()
RAG = {"red": "🔴 Red", "amber": "🟠 Amber", "green": "🟢 Green"}


# ---------------------------------------------------------------- sidebar

def new_project_form() -> None:
    with st.form("new_project"):
        name = st.text_input("Project name")
        desc = st.text_area("Description", height=140,
                            placeholder="What are you building, for whom, key features, tech, constraints…")
        c1, c2, c3 = st.columns(3)
        budget = c1.number_input("Budget ($)", min_value=0, value=50_000, step=5_000)
        start = c2.date_input("Start", value=date.today() + timedelta(days=7))
        end = c3.date_input("Deadline", value=date.today() + timedelta(days=98))
        st.caption("Team (skills comma-separated)")
        team = st.data_editor(
            pd.DataFrame([{"name": "", "role": "", "skills": "", "hours_per_week": 40}]),
            num_rows="dynamic", width="stretch", key="team_editor")
        go = st.form_submit_button("Plan project", type="primary")
    if not go:
        return
    try:
        members = [Member(name=r["name"].strip(), role=str(r["role"] or ""),
                          skills=[s.strip() for s in str(r["skills"] or "").split(",") if s.strip()],
                          hours_per_week=float(r["hours_per_week"] or 40))
                   for _, r in team.iterrows() if str(r["name"] or "").strip()]
        inp = ProjectInput(name=name, description=desc, budget=budget, start_date=start,
                           end_date=end, team=members)
    except Exception as e:  # pydantic validation
        st.error(f"Check the form: {e}")
        return
    from pm_agent.planning import plan_project
    from pm_agent.resources import level
    from pm_agent.scheduling import set_baseline
    with st.spinner("Planning: charter, scope, WBS, schedule, resources (2-4 minutes)…"):
        p = plan_project(inp)
        level(p)
        set_baseline(p)
        store.save(p)
        store.snapshot(p, "baseline")
    st.session_state.project_id = p.id
    st.rerun()


with st.sidebar:
    st.title("📋 PM-Agent")
    projects = store.list()
    ids = [pid for pid, _, _ in projects]
    labels = {pid: name for pid, name, _ in projects}
    if ids:
        current = st.session_state.get("project_id")
        pid = st.selectbox("Project", ids, format_func=lambda i: labels[i],
                           index=ids.index(current) if current in ids else 0)
        st.session_state.project_id = pid
    else:
        pid = None
        st.info("No projects yet: create one below.")
    as_of = st.date_input("Status date", value=st.session_state.get("as_of", date.today()),
                          help="Progress cut-off for forecasts, risks and reports")
    st.session_state.as_of = as_of
    model = st.text_input("Model", value=get_settings().model)
    st.caption(f"LLM this session: {llm.STATS['calls']:.0f} calls · ${llm.STATS['cost_usd']:.3f}")
    with st.expander("➕ New project", expanded=not ids):
        new_project_form()

if not pid:
    st.stop()

project = store.get(pid)
has_baseline = any(t.baseline_finish for t in project.tasks)

st.header(project.name)
st.caption(f"${project.input.budget:,.0f} · {project.input.start_date} → {project.input.end_date} "
           f"· {', '.join(m.name for m in project.input.team)}")

tabs = st.tabs(["Overview", "Plan", "Schedule", "Resources", "Tracking", "Risks", "Reports",
                "Assistant"])


# ---------------------------------------------------------------- overview

with tabs[0]:
    if not has_baseline:
        st.warning("No baseline yet. Run resource leveling or `pm-agent baseline`.")
    else:
        from pm_agent.tracking import summarize
        s = summarize(project, as_of)
        store.save(project)
        c = st.columns(5)
        c[0].metric("Status", RAG[s.rag])
        c[1].metric("Complete", f"{s.percent_complete:.1f}%",
                    f"{s.percent_complete - 100 * s.ev.pv / s.ev.bac:+.1f} pts vs plan" if s.ev.bac else None)
        c[2].metric("SPI", f"{s.ev.spi:.2f}" if s.ev.spi is not None else "—")
        c[3].metric("Forecast finish", str(s.forecast_finish),
                    f"{s.slip_workdays:+d} wd vs baseline", delta_color="inverse")
        c[4].metric("Deadline", str(s.deadline))
        st.subheader("Milestones")
        st.dataframe(pd.DataFrame([{"Milestone": m.name, "Target": m.target,
                                    "Forecast": m.forecast, "Status": m.status.replace("_", " "),
                                    "Tasks done": f"{m.tasks_done}/{m.tasks_total}"}
                                   for m in s.milestones]), hide_index=True,
                     width="stretch")
        left, right = st.columns(2)
        with left:
            st.subheader("Needs attention")
            for t in s.blocked:
                st.error(f"**{t.id}** {t.name} — blocked ({t.assignee})")
            for t in s.overdue[:10]:
                st.warning(f"**{t.id}** {t.name} — due {t.baseline_finish}, "
                           f"{t.percent_complete:g}% ({t.assignee})")
            if not (s.blocked or s.overdue):
                st.success("Nothing blocked or overdue.")
        with right:
            st.subheader("Next two weeks")
            st.dataframe(pd.DataFrame([{"Task": f"{t.id} {t.name}", "Who": t.assignee,
                                        "Start": t.early_start} for t in s.upcoming]),
                         hide_index=True, width="stretch")


# ---------------------------------------------------------------- plan

with tabs[1]:
    from pm_agent.planning import project_markdown
    st.markdown(project_markdown(project))


# ---------------------------------------------------------------- schedule

with tabs[2]:
    if project.schedule:
        from pm_agent.gantt import plotly_figure
        sch = project.schedule
        st.caption(f"Finish {sch.finish} · {len(sch.critical_path)} critical tasks · "
                   f"{'resource-leveled' if sch.resource_leveled else 'not leveled'} · "
                   f"red = critical, grey = done")
        st.plotly_chart(plotly_figure(project), width="stretch")
    else:
        st.info("Not scheduled yet.")


# ---------------------------------------------------------------- resources

with tabs[3]:
    from pm_agent.resources import level, member_load, utilization_figure
    if st.button("Re-level remaining work from the status date"):
        r = level(project, as_of=as_of)
        store.save(project)
        st.success(f"Forecast finish {r.finish_after}; {len(r.skill_gaps)} skill gaps.")
    loads = member_load(project, as_of)
    st.dataframe(pd.DataFrame([{"Member": m.name, "Role": m.role, "FTE": m.hours_per_week / 40,
                                "Open tasks": int(loads[m.name]["open"]),
                                "Remaining (pd)": round(loads[m.name]["remaining"], 1),
                                "Capacity to deadline (pd)": round(loads[m.name]["capacity"], 1),
                                "Load %": round(100 * loads[m.name]["load"])
                                if loads[m.name]["load"] != float("inf") else None}
                               for m in project.input.team]), hide_index=True,
                 width="stretch")
    if any(t.assignee for t in project.tasks):
        st.plotly_chart(utilization_figure(project), width="stretch")


# ---------------------------------------------------------------- tracking

with tabs[4]:
    st.caption("Edit status / % complete / dates, then save. Dates default to the status date.")
    statuses = [s.value for s in TaskStatus]
    df = pd.DataFrame([{"id": t.id, "task": t.name, "assignee": t.assignee,
                        "status": t.status.value, "percent": t.percent_complete,
                        "actual_start": t.actual_start, "actual_finish": t.actual_finish,
                        "baseline_finish": t.baseline_finish, "note": ""}
                       for t in project.tasks])
    edited = st.data_editor(
        df, hide_index=True, width="stretch", key=f"tracking_{pid}",
        disabled=["id", "task", "assignee", "baseline_finish"],
        column_config={
            "status": st.column_config.SelectboxColumn(options=statuses, required=True),
            "percent": st.column_config.NumberColumn(min_value=0, max_value=100, step=5),
            "actual_start": st.column_config.DateColumn(),
            "actual_finish": st.column_config.DateColumn(),
            "note": st.column_config.TextColumn(help="Added to the task's notes on save")})
    if st.button("Save updates", type="primary"):
        from pm_agent.tracking import TrackingError, update_task
        changed, msgs = 0, []
        for (_, old), (_, new) in zip(df.iterrows(), edited.iterrows()):
            fields = ["status", "percent", "actual_start", "actual_finish"]
            if all(str(old[f]) == str(new[f]) for f in fields) and not new["note"]:
                continue
            d = lambda v: None if pd.isna(v) or v is None else pd.Timestamp(v).date()
            try:
                status = new["status"] if new["status"] != old["status"] else None
                pct = float(new["percent"]) if new["percent"] != old["percent"] else None
                msgs += update_task(project, new["id"], as_of=as_of, percent=pct, status=status,
                                    actual_start=d(new["actual_start"]),
                                    actual_finish=d(new["actual_finish"]),
                                    note=new["note"] or None)
                changed += 1
            except (TrackingError, ValueError) as e:
                st.error(f"{new['id']}: {e}")
        store.save(project)
        st.success(f"Saved {changed} task update(s).")
        for m in msgs:
            st.warning(m)


# ---------------------------------------------------------------- risks

with tabs[5]:
    from pm_agent.risks import assess, heatmap_markdown, level_of
    c1, c2 = st.columns([1, 3])
    if c1.button("Assess risks (uses the LLM)"):
        with st.spinner("Detecting risks and writing mitigations…"):
            stats = assess(project, as_of=as_of if has_baseline else None, model=model)
            store.save(project)
        c2.success(f"{stats['rule_new']} new rule risks, {stats['rule_closed']} closed, "
                   f"{stats['llm_new']} new AI risks, {stats['mitigated']} mitigations.")
    open_risks = sorted((r for r in project.risks if r.status != RiskStatus.closed),
                        key=lambda r: -r.score)
    if open_risks:
        st.markdown(heatmap_markdown(open_risks))
        st.dataframe(pd.DataFrame([{"Score": r.score, "Level": level_of(r.score), "Risk": r.title,
                                    "Detail": r.evidence or r.description,
                                    "Source": "AI" if r.source == "llm" else r.source,
                                    "Owner": r.owner, "Mitigation": r.mitigation}
                                   for r in open_risks]), hide_index=True,
                     width="stretch")
    else:
        st.info("No open risks yet. Click **Assess risks**.")


# ---------------------------------------------------------------- reports

with tabs[6]:
    if not has_baseline:
        st.info("Reports need a baseline.")
    else:
        if st.button(f"Generate status report for {as_of} (uses the LLM)", type="primary"):
            from pm_agent.reporting import generate_report
            with st.spinner("Computing facts, updating risks, writing narrative…"):
                generate_report(project, as_of, store=store, model=model)
            project = store.get(pid)
        if project.reports:
            reps = sorted(project.reports, key=lambda r: r.as_of, reverse=True)
            pick = st.selectbox("Report", range(len(reps)),
                                format_func=lambda i: f"{reps[i].as_of} — {reps[i].rag.upper()}")
            rep = reps[pick]
            st.download_button("Download Markdown", rep.markdown,
                               file_name=f"status_{rep.as_of}.md", mime="text/markdown")
            st.markdown(rep.markdown)
        else:
            st.info("No reports yet.")


# ---------------------------------------------------------------- assistant

with tabs[7]:
    from pm_agent.agent import AgentSession
    key = f"agent_{pid}_{as_of}_{model}"
    if key not in st.session_state:
        st.session_state[key] = AgentSession(pid, as_of=as_of, model=model, store=store)
    session: AgentSession = st.session_state[key]
    st.caption(f"Status date {as_of}. Try: “Ben finished the SSO login yesterday”, "
               "“who is overloaded?”, “what's slipping on the critical path?”")
    for m in session.messages:
        if m["role"] in ("user", "assistant") and m.get("content"):
            with st.chat_message(m["role"]):
                st.markdown(m["content"])
    if prompt := st.chat_input("Ask or update…"):
        with st.chat_message("user"):
            st.markdown(prompt)
        with st.chat_message("assistant"):
            with st.spinner("Working…"):
                n_before = len(session.actions)
                answer = session.ask(prompt)
            st.markdown(answer)
            for a in session.actions[n_before:]:
                st.caption(f"✔ {a}")
