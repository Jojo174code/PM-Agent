"""Command-line interface. Grows a command per phase."""

from __future__ import annotations

import json

import typer

from . import llm
from .config import get_settings
from .store import Store

app = typer.Typer(help="PM-Agent: AI project manager for software projects.",
                  no_args_is_help=True)


@app.command()
def ping(model: str = typer.Option(None, help="OpenRouter model slug")) -> None:
    """Smoke test: one round trip to OpenRouter."""
    msg = llm.chat([{"role": "user", "content": "Reply with exactly: pong"}],
                   model=model, max_tokens=20, tag="ping")
    typer.echo(f"{model or get_settings().model}: {msg['content'].strip()}")
    typer.echo(json.dumps(llm.STATS))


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
