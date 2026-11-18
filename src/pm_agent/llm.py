"""OpenRouter client.

- `chat()`        plain completion (optionally with tools) -> assistant message
- `structured()`  completion validated against a Pydantic model, retrying with
                  the validation error fed back to the model on failure
- Every call is appended to the JSONL log (model, tokens, cost, latency) and
  counted in STATS. `cache=True` reuses identical earlier requests from disk.
"""

from __future__ import annotations

import hashlib
import json
import time
from pathlib import Path
from typing import Any, TypeVar

from openai import OpenAI
from pydantic import BaseModel, ValidationError

from .config import get_settings

T = TypeVar("T", bound=BaseModel)

STATS: dict[str, float] = {"calls": 0, "prompt_tokens": 0, "completion_tokens": 0,
                           "cost_usd": 0.0, "cache_hits": 0}

PROMPTS_DIR = Path(__file__).resolve().parents[2] / "prompts"

_client: OpenAI | None = None


class LLMError(RuntimeError):
    pass


def client() -> OpenAI:
    global _client
    if _client is None:
        s = get_settings()
        if not s.api_key:
            raise LLMError("OPENROUTER_API_KEY is not set (export it or put it in .env).")
        _client = OpenAI(api_key=s.api_key, base_url=s.base_url, max_retries=3,
                         default_headers={"X-Title": "PM-Agent"})
    return _client


def load_prompt(name: str, **fmt: Any) -> str:
    """Prompts live in prompts/ as files, never inline."""
    text = (PROMPTS_DIR / name).read_text()
    return text.format(**fmt) if fmt else text


def _log(record: dict[str, Any]) -> None:
    path = get_settings().log_path
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a") as f:
        f.write(json.dumps(record) + "\n")


def chat(messages: list[dict[str, Any]], *, model: str | None = None,
         tools: list[dict[str, Any]] | None = None, temperature: float = 0.2,
         max_tokens: int = 4000, response_format: dict[str, Any] | None = None,
         cache: bool = False, tag: str = "") -> dict[str, Any]:
    """One completion. Returns the assistant message as a plain dict
    ({"role", "content", "tool_calls"?})."""
    model = model or get_settings().model
    body: dict[str, Any] = {"model": model, "messages": messages,
                            "temperature": temperature, "max_tokens": max_tokens}
    if tools:
        body["tools"] = tools
    if response_format:
        body["response_format"] = response_format

    slot = None
    if cache:
        key = hashlib.sha256(json.dumps(body, sort_keys=True, default=str).encode()).hexdigest()
        slot = get_settings().cache_dir / f"{key}.json"
        if slot.exists():
            STATS["cache_hits"] += 1
            return json.loads(slot.read_text())

    t0 = time.monotonic()
    try:
        resp = client().chat.completions.create(
            **body, extra_body={"usage": {"include": True}})
    except Exception as e:  # SDK already retried transient errors
        _log({"ts": time.time(), "tag": tag, "model": model, "error": str(e)[:500]})
        raise LLMError(f"OpenRouter call failed ({model}): {e}") from e
    latency = time.monotonic() - t0

    if not resp.choices:
        raise LLMError(f"OpenRouter returned no choices ({model}).")
    msg = resp.choices[0].message.model_dump(exclude_none=True)
    msg.setdefault("content", "")

    usage = resp.usage.model_dump() if resp.usage else {}
    STATS["calls"] += 1
    STATS["prompt_tokens"] += usage.get("prompt_tokens", 0) or 0
    STATS["completion_tokens"] += usage.get("completion_tokens", 0) or 0
    STATS["cost_usd"] += usage.get("cost", 0) or 0
    _log({"ts": time.time(), "tag": tag, "model": model, "latency_s": round(latency, 2),
          "prompt_tokens": usage.get("prompt_tokens"),
          "completion_tokens": usage.get("completion_tokens"),
          "cost_usd": usage.get("cost"), "finish": resp.choices[0].finish_reason})

    if slot is not None:
        slot.parent.mkdir(parents=True, exist_ok=True)
        slot.write_text(json.dumps(msg))
    return msg


def _extract_json(text: str) -> str:
    """Strip markdown fences / prose around a JSON object if the model added any."""
    text = text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[1] if "\n" in text else ""
        text = text.rsplit("```", 1)[0]
    start, end = text.find("{"), text.rfind("}")
    return text[start:end + 1] if start != -1 and end > start else text


def structured(messages: list[dict[str, Any]], schema: type[T], *,
               model: str | None = None, retries: int = 2, cache: bool = False,
               tag: str = "", max_tokens: int = 8000) -> T:
    """Completion parsed into `schema`. On invalid output the validation error
    is sent back to the model and it gets `retries` more attempts."""
    rf = {"type": "json_schema",
          "json_schema": {"name": schema.__name__, "strict": False,
                          "schema": schema.model_json_schema()}}
    convo = list(messages)
    last_err: Exception | None = None
    for attempt in range(retries + 1):
        msg = chat(convo, model=model, response_format=rf, cache=cache and attempt == 0,
                   tag=tag or schema.__name__, max_tokens=max_tokens, temperature=0.2)
        raw = msg.get("content") or ""
        try:
            return schema.model_validate_json(_extract_json(raw))
        except ValidationError as e:
            last_err = e
            convo = convo + [
                {"role": "assistant", "content": raw},
                {"role": "user", "content":
                    "That JSON did not match the required schema. Errors:\n"
                    f"{e}\nReturn only the corrected JSON object."},
            ]
    raise LLMError(f"{schema.__name__}: no valid output after {retries + 1} attempts: {last_err}")
