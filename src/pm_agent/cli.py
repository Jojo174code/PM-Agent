"""Command-line interface. Grows a command per phase."""

from __future__ import annotations

import json

import typer

from . import llm
from .config import get_settings
from .store import Store

app = typer.Typer(help="PM-Agent: AI project manager for software projects.",
                  no_args_is_help=True)


def full_markdown(project) -> str:
    from .gantt import mermaid
    from .planning import project_markdown
    from .scheduling import schedule_markdown

    md = project_markdown(project)
    if project.schedule:
        md += "\n" + schedule_markdown(project) + "\n\n### Gantt chart\n\n" + mermaid(project) + "\n"
    return md


@app.command()
def schedule(project_id: str,
             html: str = typer.Option(None, help="Write an interactive Gantt chart (HTML)"),
             out: str = typer.Option(None, help="Write schedule + Mermaid Gantt as Markdown")) -> None:
    """(Re)compute the CPM schedule and render the Gantt chart."""
    from .gantt import mermaid, write_html
    from .scheduling import schedule_markdown, schedule_project

    store = Store()
    project = store.get(project_id)
    s = schedule_project(project)
    store.save(project)
    md = schedule_markdown(project) + "\n\n" + mermaid(project) + "\n"
    if out:
        with open(out, "w") as f:
            f.write(md)
        typer.echo(f"Wrote {out}")
    if html:
        write_html(project, html)
        typer.echo(f"Wrote {html}")
    if not (out or html):
        typer.echo(md)
    typer.echo(f"Finish {s.finish} ({s.duration_workdays:g} working days), "
               f"{len(s.critical_path)} critical tasks, overrun {s.overrun_workdays:g} days.")


@app.command()
def ping(model: str = typer.Option(None, help="OpenRouter model slug")) -> None:
    """Smoke test: one round trip to OpenRouter."""
    msg = llm.chat([{"role": "user", "content": "Reply with exactly: pong"}],
                   model=model, max_tokens=20, tag="ping")
    typer.echo(f"{model or get_settings().model}: {msg['content'].strip()}")
    typer.echo(json.dumps(llm.STATS))


@app.command()
def new(input_file: str = typer.Argument(..., help="Project input JSON (see examples/)"),
        model: str = typer.Option(None, help="OpenRouter model slug"),
        out: str = typer.Option(None, help="Also write the plan as Markdown to this file")) -> None:
    """Plan a new project: charter, scope statement and WBS."""
    from .planning import load_input, plan_project

    inp = load_input(input_file)
    typer.echo(f"Planning {inp.name!r} with {model or get_settings().model} ...")
    project = plan_project(inp, model=model)
    from .scheduling import schedule_project
    schedule_project(project)
    store = Store()
    store.save(project)
    store.snapshot(project, "baseline")
    md = full_markdown(project)
    if out:
        with open(out, "w") as f:
            f.write(md)
        typer.echo(f"Wrote {out}")
    else:
        typer.echo(md)
    typer.echo(f"\nSaved as project {project.id}.  "
               f"LLM: {llm.STATS['calls']:.0f} calls, ${llm.STATS['cost_usd']:.4f}")


@app.command()
def show(project_id: str, out: str = typer.Option(None, help="Write Markdown to this file")) -> None:
    """Show a saved project's charter, scope and WBS."""
    md = full_markdown(Store().get(project_id))
    if out:
        with open(out, "w") as f:
            f.write(md)
        typer.echo(f"Wrote {out}")
    else:
        typer.echo(md)


@app.command("list")
def list_projects() -> None:
    """List saved projects."""
    rows = Store().list()
    if not rows:
        typer.echo("No projects yet.")
    for pid, name, updated in rows:
        typer.echo(f"{pid}  {name}  (updated {updated[:16]})")


if __name__ == "__main__":
    app()
