# Goal Intelligence v2 — Schema Compatibility Report

**Date:** 2026-06-01  
**Scope:** All 12 intelligence tables vs. backend code  
**Source files checked:**
- `backend/services/goal_intelligence_service.py` (all INSERTs)
- `backend/services/supabase_service.py` (all INSERT/UPDATE/SELECT/DELETE methods)

---

## 1. goal_health_history

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1659-1671` | user_id, goal_id, overall_score, savings_rate, sip_consistency, goal_progress, diversification, risk_alignment, inflation_readiness, snapshot_date, breakdown | ✅ ALL MATCH |
| SELECT (filter) | `supabase_service.py:1640-1654` | user_id, goal_id (filters); snapshot_date (order DESC) | ✅ |

**Schema columns:** id, user_id, goal_id, overall_score, savings_rate, sip_consistency, goal_progress, diversification, risk_alignment, inflation_readiness, snapshot_date, breakdown, created_at  
**Extra schema columns** (auto): `id` (PK), `created_at` (DEFAULT) — safe, not referenced by code  
**Result: ✅ COMPATIBLE**

---

## 2. ai_goal_coach

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1473-1486` | user_id, goal_id, current_probability, target_probability, recommended_sip_increase, recommended_goal_delay, recommended_allocation_changes, coach_message, action_priority, impact_score, confidence_score, is_active | ✅ ALL MATCH |
| UPDATE (SET) | `supabase_service.py:1489` | is_active = False | ✅ |
| SELECT (filter) | `supabase_service.py:1452-1468` | goal_id, user_id, is_active (filters); created_at/impact_score (order) | ✅ |

**Schema columns:** id, user_id, goal_id, current_probability, target_probability, recommended_sip_increase, recommended_goal_delay, recommended_allocation_changes, coach_message, action_priority, impact_score, confidence_score, is_active, created_at, updated_at  
**Extra schema columns** (auto): `id`, `created_at`, `updated_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 3. goal_alerts

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1517-1529` | user_id, goal_id, alert_type, severity, title, description, metric_name, metric_value, threshold_value, impact_description, suggested_action | ✅ ALL MATCH |
| UPDATE (SET) | `supabase_service.py:1545,1554` | is_dismissed = True; is_read = True | ✅ |
| SELECT (filter) | `supabase_service.py:1505-1512` | user_id, is_dismissed (filters); created_at (order DESC) | ✅ |

**Schema columns:** id, user_id, goal_id, alert_type, severity, title, description, metric_name, metric_value, threshold_value, impact_description, suggested_action, is_dismissed, is_read, created_at, updated_at  
**Extra schema columns** (auto): `id`, `created_at`, `updated_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 4. goal_milestones

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1576-1585` | user_id, goal_id, milestone_type, milestone_percentage, milestone_label, is_achieved, achieved_date, description | ✅ ALL MATCH |
| SELECT (filter) | `supabase_service.py:1564-1571` | goal_id (filter); milestone_percentage (order ASC) | ✅ |

**Schema columns:** id, user_id, goal_id, milestone_type, milestone_percentage, milestone_label, is_achieved, achieved_date, description, created_at, updated_at  
**Extra schema columns** (auto): `id`, `created_at`, `updated_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 5. goal_simulations

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1196-1207` | user_id, goal_id, simulation_type, parameter_name, parameter_value, original_probability, simulated_probability, probability_delta, projected_corpus, description | ✅ ALL MATCH |
| SELECT (filter) | `supabase_service.py:1184-1191` | goal_id (filter); probability_delta (order DESC) | ✅ |

**Schema columns:** id, user_id, goal_id, simulation_type, parameter_name, parameter_value, original_probability, simulated_probability, probability_delta, projected_corpus, description, created_at  
**Extra schema columns** (auto): `id`, `created_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 6. goal_stress_tests

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1420-1435` | user_id, goal_id, scenario_name, scenario_description, market_decline_pct, inflation_shock_pct, return_reduction_pct, original_probability, stressed_probability, impact_difference, projected_corpus, stressed_corpus, recovery_sip_required, severity | ✅ ALL MATCH |
| SELECT (filter) | `supabase_service.py:1408-1415` | goal_id (filter) | ✅ |

**Schema columns:** id, user_id, goal_id, scenario_name, scenario_description, market_decline_pct, inflation_shock_pct, return_reduction_pct, original_probability, stressed_probability, impact_difference, projected_corpus, stressed_corpus, recovery_sip_required, severity, created_at  
**Extra schema columns** (auto): `id`, `created_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 7. life_events

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1291-1302` | user_id, goal_id, event_type, event_name, expected_date, financial_impact, impact_type, probability_impact, description, is_active | ✅ ALL MATCH |
| UPDATE (SET) | `supabase_service.py:1312-1313` | event_type, event_name, expected_date, financial_impact, impact_type, probability_impact, description, is_active | ✅ |
| SELECT (filter) | `supabase_service.py:1279-1286` | user_id, is_active (filters); expected_date (order ASC) | ✅ |
| DELETE | `supabase_service.py:1320-1327` | id (filter) | ✅ |

**Schema columns:** id, user_id, goal_id, event_type, event_name, expected_date, financial_impact, impact_type, probability_impact, description, is_active, created_at, updated_at  
**Extra schema columns** (auto): `id`, `created_at`, `updated_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 8. goal_dependencies

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1158-1164` | user_id, goal_id, depends_on_goal_id, dependency_type, strength | ✅ ALL MATCH |
| SELECT | `supabase_service.py:1146-1153` | user_id (filter); joins: `depends_on_goal:depends_on_goal_id(*)`, `goal:goal_id(*)` | ✅ |
| DELETE | `supabase_service.py:1171-1178` | id (filter) | ✅ |

**Schema columns:** id, user_id, goal_id, depends_on_goal_id, dependency_type, strength, created_at  
**Extra schema columns** (auto): `id`, `created_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 9. goal_activity_log

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1614-1623` | user_id, goal_id, activity_type, activity_label, description, metadata, old_value, new_value | ✅ ALL MATCH |
| SELECT (filter) | `supabase_service.py:1602-1609` | goal_id (filter); created_at (order DESC); limit 50 | ✅ |

**Schema columns:** id, user_id, goal_id, activity_type, activity_label, description, metadata, old_value, new_value, created_at  
**Extra schema columns** (auto): `id`, `created_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 10. monte_carlo_results

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1245-1262` | user_id, goal_id, simulations_run, success_probability, partial_success_probability, failure_probability, median_outcome, best_case_outcome, worst_case_outcome, percentile_10, percentile_50, percentile_90, confidence_level, std_deviation, expected_return, volatility | ✅ ALL MATCH |
| SELECT (filter) | `supabase_service.py:1224-1240` | user_id OR goal_id (filters); created_at (order DESC) | ✅ |

**Schema columns:** id, user_id, goal_id, simulations_run, success_probability, partial_success_probability, failure_probability, median_outcome, best_case_outcome, worst_case_outcome, percentile_10, percentile_50, percentile_90, confidence_level, std_deviation, expected_return, volatility, created_at, updated_at  
**Extra schema columns** (auto): `id`, `created_at`, `updated_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 11. goal_optimizer_results

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1354-1363` | user_id, total_available_sip, total_required_sip, monthly_gap, overall_success_score, funding_status, optimization_version, metadata | ✅ ALL MATCH |
| SELECT | `supabase_service.py:1333-1349` | user_id (filter); created_at (order DESC, limit 1); also joins `allocations:goal_optimizer_allocations(*)` | ✅ |

**Key observation:** This table has NO `goal_id` column. It stores per-user optimization results, not per-goal.  
**Schema columns:** id, user_id, total_available_sip, total_required_sip, monthly_gap, overall_success_score, funding_status, optimization_version, metadata, created_at, updated_at  
**Extra schema columns** (auto): `id`, `created_at`, `updated_at` — safe  
**Result: ✅ COMPATIBLE**

---

## 12. goal_optimizer_allocations

| Operation | Code Reference | Columns | Schema Match |
|-----------|---------------|---------|:------------:|
| INSERT (keys) | `supabase_service.py:1386-1397` | optimizer_id, goal_id, priority_rank, recommended_sip, current_sip, sip_adjustment, allocation_percentage, success_probability, delay_suggestion, goal_status | ✅ ALL MATCH |
| SELECT | `supabase_service.py:1374-1381` | optimizer_id (filter); priority_rank (order ASC) | ✅ |

**Schema columns:** id, optimizer_id, goal_id, priority_rank, recommended_sip, current_sip, sip_adjustment, allocation_percentage, success_probability, delay_suggestion, goal_status  
**Extra schema columns:** `id` (PK) — safe  
**Result: ✅ COMPATIBLE**

---

## Summary

| # | Table | Code INSERTs | Code UPDATEs | Code SELECTs | Schema Status |
|:-:|-------|:-----------:|:-----------:|:-----------:|:------------:|
| 1 | goal_health_history | 11 cols | — | 4 refs | ✅ |
| 2 | ai_goal_coach | 12 cols | 2 refs | 6 refs | ✅ |
| 3 | goal_alerts | 11 cols | 2 refs | 4 refs | ✅ |
| 4 | goal_milestones | 8 cols | — | 3 refs | ✅ |
| 5 | goal_simulations | 10 cols | — | 3 refs | ✅ |
| 6 | goal_stress_tests | 14 cols | — | 2 refs | ✅ |
| 7 | life_events | 10 cols | 8 cols | 4 refs | ✅ |
| 8 | goal_dependencies | 5 cols | — | 4 refs | ✅ |
| 9 | goal_activity_log | 8 cols | — | 4 refs | ✅ |
| 10 | monte_carlo_results | 16 cols | — | 4 refs | ✅ |
| 11 | goal_optimizer_results | 8 cols | — | 4 refs | ✅ |
| 12 | goal_optimizer_allocations | 10 cols | — | 3 refs | ✅ |

**Total:** 12/12 tables fully compatible.  
**Every column referenced in INSERT, UPDATE, SELECT, and DELETE operations exists in the schema with matching name and compatible type.**
