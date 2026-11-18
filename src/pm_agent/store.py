"""SQLite persistence. Each project is stored as one JSON document; weekly
snapshots are kept so status reports can diff week over week."""

from __future__ import annotations

import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path

from .config import get_settings
from .models import Project

_SCHEMA = """
CREATE TABLE IF NOT EXISTS projects (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    data       TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS snapshots (
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    taken_at   TEXT NOT NULL,
    label      TEXT NOT NULL DEFAULT '',
    data       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_snap ON snapshots(project_id, taken_at);
"""


class Store:
    def __init__(self, path: Path | str | None = None):
        self.path = Path(path) if path else get_settings().db_path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self._conn()) as c, c:
            c.executescript(_SCHEMA)

    def _conn(self) -> sqlite3.Connection:
        c = sqlite3.connect(self.path)
        c.execute("PRAGMA foreign_keys = ON")
        return c

    def save(self, project: Project) -> Project:
        project.updated_at = datetime.now()
        with closing(self._conn()) as c, c:
            c.execute(
                "INSERT INTO projects(id, name, updated_at, data) VALUES (?,?,?,?) "
                "ON CONFLICT(id) DO UPDATE SET name=excluded.name, "
                "updated_at=excluded.updated_at, data=excluded.data",
                (project.id, project.name, project.updated_at.isoformat(),
                 project.model_dump_json()))
        return project

    def get(self, project_id: str) -> Project:
        with closing(self._conn()) as c:
            row = c.execute("SELECT data FROM projects WHERE id=?", (project_id,)).fetchone()
        if not row:
            raise KeyError(f"No project {project_id!r}")
        return Project.model_validate_json(row[0])

    def list(self) -> list[tuple[str, str, str]]:
        """(id, name, updated_at), most recent first."""
        with closing(self._conn()) as c:
            return c.execute(
                "SELECT id, name, updated_at FROM projects ORDER BY updated_at DESC").fetchall()

    def delete(self, project_id: str) -> None:
        with closing(self._conn()) as c, c:
            c.execute("DELETE FROM projects WHERE id=?", (project_id,))

    def snapshot(self, project: Project, label: str = "") -> None:
        with closing(self._conn()) as c, c:
            c.execute("INSERT INTO snapshots(project_id, taken_at, label, data) VALUES (?,?,?,?)",
                      (project.id, datetime.now().isoformat(), label,
                       project.model_dump_json()))

    def snapshots(self, project_id: str) -> list[tuple[datetime, str, Project]]:
        """Oldest first."""
        with closing(self._conn()) as c:
            rows = c.execute(
                "SELECT taken_at, label, data FROM snapshots WHERE project_id=? "
                "ORDER BY taken_at", (project_id,)).fetchall()
        return [(datetime.fromisoformat(t), lbl, Project.model_validate_json(d))
                for t, lbl, d in rows]
