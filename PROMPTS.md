# Prompt change log

| Date | Prompt | Change | Why |
|------|--------|--------|-----|
| 2026-11-18 | system_pm, charter, wbs | Initial versions | Phase 1 |
| 2026-11-18 | wbs | Flat item list with parent_id instead of nested tree | Anthropic rejects recursive JSON schemas (400) |
| 2026-11-18 | wbs | One-sentence descriptions | First attempt hit 16k output tokens and was truncated |
| 2026-11-19 | risks | Initial version: mitigations for rule risks + 4-10 new project risks, fixed owner list | Phase 5 |
| 2026-11-19 | status_report | Initial version: narrative only from fact sheet, YYYY-MM-DD dates, no derived numbers | Phase 6; grounding check enforces it |
| 2026-11-19 | agent | Initial agent system prompt (tool use rules, relative dates) | Phase 7 |
| 2026-11-19 | system_pm, agent | Never use emojis | UI has no emoji |
| 2026-11-19 | judge_plan, judge_report | Initial judge rubrics (blind, 1-5) | Phase 8 evals |
| 2026-11-19 | wbs | Estimates as three flat number fields instead of a nested optional object | Gemini returned empty estimates for every work package (8/8 failures) under the nested schema |
| 2026-11-20 | system_design | Initial version: architecture of the product being built (components, connections, WBS links) | System design page |
