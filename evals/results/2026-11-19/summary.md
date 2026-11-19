# Evaluation results

80 runs · total spend $9.45 (judge $0.64) · 116 runs excluded for infrastructure errors (credits/rate limits). Judge scores are 1-5 from a blind LLM judge of a different model family.

## Planning (10 projects per model)

| Model | Success | First-pass valid | Judge overall | Specificity | Completeness | Realism | Measurability | Consistency | Work packages | Effort/capacity | Fits deadline (leveled) | Cost/plan | Median time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| claude-opus-5.5 | 100% | 90% | **3.20** | 5.00 | 4.00 | 2.50 | 4.10 | 3.00 | 57.3 | 0.77 | 20% | $0.384 | 179 s |
| claude-sonnet-5.5 | 100% | 60% | **3.30** | 5.00 | 4.00 | 2.40 | 4.10 | 3.10 | 61.5 | 0.83 | 10% | $0.279 | 932 s |
| claude-haiku-5.5 | 100% | 90% | **2.80** | 4.90 | 3.60 | 2.20 | 4.00 | 2.80 | 51.5 | 0.79 | 20% | $0.010 | 67 s |
| gemini-3.8-flash | 0% | — | **—** | — | — | — | — | — | — | — | — | $— | — |

## Status reports (same fact sheet, 3 repeats)

| Model | Grounded first try | Residual issues | Words | Judge overall | Accuracy | Clarity | Actionability | Concision | Cost | Median time |
|---|---|---|---|---|---|---|---|---|---|---|
| claude-opus-5.5 | 100% | 0.00 | 684 | **3.67** | 3.67 | 4.00 | 4.67 | 2.67 | $0.0580 | 22 s |
| claude-sonnet-5.5 | — | — | — | **—** | — | — | — | — | $— | — |
| claude-haiku-5.5 | 100% | 0.00 | 700 | **3.00** | 3.00 | 4.00 | 4.00 | 2.00 | $0.0010 | 8 s |
| gemini-3.8-flash | — | — | — | **—** | — | — | — | — | $— | — |

## Agent tool use (12 scenarios x 3 repeats)

| Model | Pass rate | Tool calls/turn | Cost/turn | Median time |
|---|---|---|---|---|
| claude-opus-5.5 | **100.0%** | 3.2 | $0.0550 | 11.7 s |
| claude-sonnet-5.5 | **100.0%** | 2.3 | $0.0210 | 7.4 s |
| claude-haiku-5.5 | **100.0%** | 2.1 | $0.0010 | 5.0 s |
| gemini-3.8-flash | **100.0%** | 2.5 | $0.0060 | 8.3 s |

| Scenario | claude-opus-5.5 | claude-sonnet-5.5 | claude-haiku-5.5 | gemini-3.8-flash |
|---|---|---|---|---|
| already_done_trap | — | 100% | 100% | 100% |
| ambiguous_task | — | — | — | 100% |
| blocked_with_reason | 100% | — | — | — |
| complete_yesterday | 100% | — | 100% | — |
| lowest_load_reassign | 100% | — | 100% | — |
| partial_progress | 100% | — | 100% | — |
| question_forecast | — | — | 100% | — |
| question_workload | 100% | — | 100% | 100% |
| relative_date | — | 100% | 100% | — |
| two_updates | 100% | — | — | 100% |
| unsupported_delete | — | 100% | 100% | — |

## Failures

- plan · gemini-3.8-flash · 03_data_pipeline: WBSResponse: no valid output after 4 attempts: - Work package 1.1.1 has no estimate.
- Work package 1.1.2 has no estimat
- plan · gemini-3.8-flash · 05_internal_tool: WBSResponse: no valid output after 4 attempts: - Work package 1.1.1 has no estimate.
- Work package 1.1.2 has no estimat
- plan · gemini-3.8-flash · 01_ecommerce: WBSResponse: no valid output after 4 attempts: - Work package 1.1.1 has no estimate.
- Work package 1.2.1 has no estimat
- plan · gemini-3.8-flash · 02_mobile_fitness: WBSResponse: no valid output after 4 attempts: - Work package 1.1.1 has no estimate.
- Work package 1.1.2 has no estimat
- plan · gemini-3.8-flash · 04_ml_classifier: WBSResponse: no valid output after 4 attempts: - Work package 1.1.1 has no estimate.
- plan · gemini-3.8-flash · 08_iot_dashboard: WBSResponse: no valid output after 4 attempts: - Work package 1.1.1 has no estimate.
- Work package 1.1.2 has no estimat
- plan · gemini-3.8-flash · 10_tight_deadline: WBSResponse: no valid output after 4 attempts: - Work package 1.1 has no estimate.
- plan · gemini-3.8-flash · 06_saas_api: WBSResponse: no valid output after 4 attempts: output truncated at max_tokens=16000

## Figures

![Plan quality](figures/plan_quality.svg)

![Quality vs cost](figures/quality_vs_cost.svg)

![Agent](figures/agent_scenarios.svg)
