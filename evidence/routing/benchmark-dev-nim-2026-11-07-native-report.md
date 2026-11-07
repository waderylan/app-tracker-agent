# Performance Comparison

- Run: 2026-11-07T18:27:46.400Z; split: dev; actual adapter calls.
- Frozen corpus/adapter fingerprint: cae184f2265408ac3c12a453049e6d540942dd86ffe64fed63d7183b6f19927e.
- Jev escalation threshold: 0.8.
- Wording families: 76; overlapping development/test families: 54. This automated check does not prove absence of every semantic similarity.
- Raw labels are model outputs; application accuracy includes source validation for every provider. Temporal metrics include deterministic application parsing. Development flags do not qualify a held-out route.

## Routing evidence

| Adapter | Task | Application accuracy | Raw label accuracy | Required bar flag |
| --- | --- | --- | --- | --- |
| nim | T1 | 95.3% | Not applicable | development only |
| nim | T2 | 97.1% | 97.1% | development only |
| nim | T3 | 95.2% | Not applicable | development only |

The route policy remains owned by PRODUCT_SPEC.md. A passing label metric does not replace deadline, privacy or hardware checks.

## Response time

| Adapter | Task | Median ms | p95 ms | Failed calls |
| --- | --- | --- | --- | --- |
| nim | T1 | 2207.0 | 2587.6 | 0 |
| nim | T2 | 2230.1 | 3141.6 | 0 |
| nim | T3 | 2244.3 | 3123.2 | 1 |

## Output quality

| Adapter | Task | Class | Recall | Examples |
| --- | --- | --- | --- | --- |
| nim | T1 | job | 93.0% | 43 |
| nim | T1 | not_job | 100.0% | 21 |
| nim | T2 | application_received | 100.0% | 21 |
| nim | T2 | outreach | 100.0% | 21 |
| nim | T2 | invite | 100.0% | 21 |
| nim | T2 | scheduling_update | 100.0% | 21 |
| nim | T2 | deadline_reminder | 100.0% | 21 |
| nim | T2 | offer | 100.0% | 21 |
| nim | T2 | rejection | 100.0% | 21 |
| nim | T2 | recruiting_event | 100.0% | 21 |
| nim | T2 | info_request | 100.0% | 21 |
| nim | T2 | other_job | 71.4% | 21 |
| nim | T3 | extraction | 95.2% | 21 |

- nim deadline exact match: 100.0% on 55 examples.
- nim invite-stage accuracy: 100.0%.
- nim event_start exact match: 100.0% on 41 applicable source events.
- nim event_end exact match: 100.0% on 41 applicable source events.
- nim emitted time fields copied from source: 117/137; correct normalized UTC does not establish source-copy compliance.
- nim company exact match: 95.2%.
- nim role exact match: 95.2%.
- nim applied_date exact match: 95.2%.

## Cost

| Adapter | Task | Input tokens | Output tokens | Actual billed USD |
| --- | --- | --- | --- | --- |
| nim | T1 | 19687 | 536 | Not measured |
| nim | T2 | 193507 | 10576 | Not measured |
| nim | T3 | 5926 | 731 | Not measured |

- Token and billing coverage is recorded in the JSON. Missing usage is not a zero-cost claim.
- List-price equivalents require verified current provider prices. Full agent turns and Ollama hardware residency require separate captures.
