# Performance Comparison

- Run: 2026-11-07T18:55:17.173Z; split: test; actual adapter calls.
- Frozen corpus/adapter fingerprint: 2071575efe0ac604fd3137f131479224ec4c02d9a90d141dba39963dc4f68998.
- Jev escalation threshold: 0.8.
- Wording families: 619; overlapping development/test families: 0. This automated check does not prove absence of every semantic similarity.
- Raw labels are model outputs; application accuracy includes source validation for every provider. Temporal metrics include deterministic application parsing. Development flags do not qualify a held-out route.

## Routing evidence

| Adapter | Task | Application accuracy | Raw label accuracy | Required bar flag |
| --- | --- | --- | --- | --- |
| nim | T1 | 91.1% | Not applicable | no |
| nim | T2 | 93.9% | 93.1% | no |
| nim | T3 | 82.4% | Not applicable | no |

The route policy remains owned by PRODUCT_SPEC.md. A passing label metric does not replace deadline, privacy or hardware checks.

## Response time

| Adapter | Task | Median ms | p95 ms | Failed calls |
| --- | --- | --- | --- | --- |
| nim | T1 | 2203.7 | 2540.3 | 0 |
| nim | T2 | 2221.7 | 2933.5 | 0 |
| nim | T3 | 2230.7 | 2904.3 | 7 |

## Output quality

| Adapter | Task | Class | Recall | Examples |
| --- | --- | --- | --- | --- |
| nim | T1 | job | 86.8% | 106 |
| nim | T1 | not_job | 100.0% | 51 |
| nim | T2 | application_received | 98.0% | 51 |
| nim | T2 | outreach | 98.0% | 51 |
| nim | T2 | invite | 94.1% | 51 |
| nim | T2 | scheduling_update | 98.0% | 51 |
| nim | T2 | deadline_reminder | 100.0% | 51 |
| nim | T2 | offer | 100.0% | 51 |
| nim | T2 | rejection | 100.0% | 51 |
| nim | T2 | recruiting_event | 100.0% | 51 |
| nim | T2 | info_request | 52.9% | 51 |
| nim | T2 | other_job | 98.0% | 51 |
| nim | T3 | extraction | 82.4% | 51 |

- nim deadline exact match: 96.1% on 127 examples.
- nim invite-stage accuracy: 94.1%.
- nim event_start exact match: 95.8% on 95 applicable source events.
- nim event_end exact match: 95.8% on 95 applicable source events.
- nim emitted time fields copied from source: 288/311; correct normalized UTC does not establish source-copy compliance.
- nim company exact match: 84.3%.
- nim role exact match: 84.3%.
- nim applied_date exact match: 86.3%.

## Cost

| Adapter | Task | Input tokens | Output tokens | Actual billed USD |
| --- | --- | --- | --- | --- |
| nim | T1 | 43920 | 1321 | Not measured |
| nim | T2 | 452828 | 24509 | Not measured |
| nim | T3 | 11601 | 1531 | Not measured |

- Token and billing coverage is recorded in the JSON. Missing usage is not a zero-cost claim.
- List-price equivalents require verified current provider prices. Full agent turns and Ollama hardware residency require separate captures.
