# Evaluation results

117 runs · total spend $12.09 (judge $1.17) · 59 runs excluded for infrastructure errors (credits/rate limits). Judge scores are 1-5 from a blind LLM judge of a different model family.

## Planning (10 projects per model)

| Model | Success | First-pass valid | Judge overall | Specificity | Completeness | Realism | Measurability | Consistency | Work packages | Effort/capacity | Fits deadline (leveled) | Cost/plan | Median time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| claude-opus-5.5 | — | — | **—** | — | — | — | — | — | — | — | — | $— | — |
| claude-sonnet-5.5 | — | — | **—** | — | — | — | — | — | — | — | — | $— | — |
| claude-haiku-5.5 | 100% | 80% | **2.90** | 5.00 | 3.40 | 2.10 | 4.00 | 2.80 | 50.5 | 0.79 | 20% | $0.011 | 71 s |
| gemini-3.8-flash | 100% | 90% | **2.90** | 4.30 | 3.10 | 2.00 | 4.00 | 2.70 | 29.1 | 0.67 | 30% | $0.050 | 69 s |

## Status reports (same fact sheet, 3 repeats)

| Model | Grounded first try | Residual issues | Words | Judge overall | Accuracy | Clarity | Actionability | Concision | Cost | Median time |
|---|---|---|---|---|---|---|---|---|---|---|
| claude-opus-5.5 | 100% | 0.00 | 684 | **3.67** | 3.67 | 4.00 | 4.67 | 2.67 | $0.0580 | 22 s |
| claude-sonnet-5.5 | — | — | — | **—** | — | — | — | — | $— | — |
| claude-haiku-5.5 | 100% | 0.00 | 700 | **3.00** | 3.00 | 4.00 | 4.00 | 2.00 | $0.0010 | 8 s |
| gemini-3.8-flash | 100% | 0.00 | 396 | **3.33** | 3.67 | 3.33 | 4.00 | 3.00 | $0.0120 | 19 s |

## Agent tool use (12 scenarios x 3 repeats)

| Model | Pass rate | Tool calls/turn | Cost/turn | Median time |
|---|---|---|---|---|
| claude-opus-5.5 | **100.0%** | 3.2 | $0.0550 | 11.7 s |
| claude-sonnet-5.5 | **100.0%** | 2.3 | $0.0210 | 7.4 s |
| claude-haiku-5.5 | **100.0%** | 2.5 | $0.0010 | 5.3 s |
| gemini-3.8-flash | **100.0%** | 2.7 | $0.0070 | 9.8 s |

| Scenario | claude-opus-5.5 | claude-sonnet-5.5 | claude-haiku-5.5 | gemini-3.8-flash |
|---|---|---|---|---|
| already_done_trap | — | 100% | 100% | 100% |
| ambiguous_task | — | — | 100% | 100% |
| blocked_with_reason | 100% | — | 100% | 100% |
| complete_yesterday | 100% | — | 100% | 100% |
| lowest_load_reassign | 100% | — | 100% | 100% |
| partial_progress | 100% | — | 100% | 100% |
| question_forecast | — | — | 100% | 100% |
| question_workload | 100% | — | 100% | 100% |
| reassign | — | — | 100% | 100% |
| relative_date | — | 100% | 100% | 100% |
| two_updates | 100% | — | 100% | 100% |
| unsupported_delete | — | 100% | 100% | 100% |

## Figures

![Plan quality](figures/plan_quality.svg)

![Quality vs cost](figures/quality_vs_cost.svg)

![Agent](figures/agent_scenarios.svg)
