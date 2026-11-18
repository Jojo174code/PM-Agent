# Prompt change log

| Date | Prompt | Change | Why |
|------|--------|--------|-----|
| 2026-11-18 | system_pm, charter, wbs | Initial versions | Phase 1 |
| 2026-11-18 | wbs | Flat item list with parent_id instead of nested tree | Anthropic rejects recursive JSON schemas (400) |
| 2026-11-18 | wbs | One-sentence descriptions | First attempt hit 16k output tokens and was truncated |
