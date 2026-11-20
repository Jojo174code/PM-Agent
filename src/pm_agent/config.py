"""Runtime configuration, read from environment (and an optional .env file)."""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

# Haiku: ~$0.01 per full plan vs ~$0.28 for Sonnet, with 100% plan success and
# 90% first-pass validity in the evals (evals/results/2026-11-19/summary.md).
DEFAULT_MODEL = "anthropic/claude-haiku-5.5"


@dataclass(frozen=True)
class Settings:
    api_key: str
    base_url: str
    model: str
    db_path: Path
    log_path: Path
    cache_dir: Path


def get_settings() -> Settings:
    data_dir = Path(os.environ.get("PM_DATA_DIR", ".pm-agent"))
    return Settings(
        api_key=os.environ.get("OPENROUTER_API_KEY", ""),
        base_url=os.environ.get("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1"),
        model=os.environ.get("PM_MODEL", DEFAULT_MODEL),
        db_path=Path(os.environ.get("PM_DB", data_dir / "pm.db")),
        log_path=Path(os.environ.get("PM_LLM_LOG", data_dir / "llm_calls.jsonl")),
        cache_dir=data_dir / "cache",
    )
