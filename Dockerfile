# syntax=docker/dockerfile:1

# ---- 1. Build the React frontend ----
FROM node:20-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# ---- 2. Install the Python app with uv ----
FROM ghcr.io/astral-sh/uv:python3.12-trixie-slim AS app
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_NO_DEV=1 \
    UV_PYTHON_DOWNLOADS=0
WORKDIR /app

# Dependencies first, so code changes don't reinstall them
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    uv sync --locked --no-install-project

COPY pyproject.toml uv.lock README.md ./
COPY src ./src
COPY prompts ./prompts
COPY examples ./examples
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --locked

# api.py serves the frontend from <repo>/web/dist
COPY --from=web /web/dist ./web/dist

RUN useradd --create-home --uid 1000 app \
    && mkdir -p /data && chown app:app /data
USER app

ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    PM_DATA_DIR=/data
VOLUME ["/data"]
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/meta')"

CMD ["uvicorn", "pm_agent.api:app", "--host", "0.0.0.0", "--port", "8000"]
