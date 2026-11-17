# Interview-prep repair results

- Current local code: **b4c09a9**. Full-set results: **3f0ee6d**. The fix is deployed as part of `317f663` ([DEPLOYMENT.md](../docs/DEPLOYMENT.md#current-deployment)), and the [run closeout](phase6-run-v2.md) owns the original 48-hour results.
- **PASS: all 4/4 interview-prep source cases produce notes.** Coverage includes every source that reached prep generation during v2 and the additional future invitation in its frozen context.
- Search accepts ordinary role, seniority, technology and interview wording without a fixed vocabulary. Prep retains valid candidates from mixed sets when at least two remain.
- Private-data checks, company/person blocks, JSON schemas, query limits, untrusted-result handling and approval gates remain enforced.
- Real NIM and Tavily calls produce 12 successful searches and 4 web-derived prep notes. Outgoing payload canary scans report zero hits.
- Query/privacy and prep regression checks pass on the unchanged repaired code.
- Execution: 2026-11-16T17:19:10.055Z through 2026-11-16T17:19:49.210Z. These are post-run checks of the complete original-source set, using current timestamps, the real test account and the committed local fix. The cloud deployment remains unchanged.
- [Inventory](../evidence/48h-run/v2/post-run-prep/2026-11-16T17-19-09.974Z/inventory.json), [generated notes](../evidence/48h-run/v2/post-run-prep/2026-11-16T17-19-09.974Z/cases.json), [search receipts](../evidence/48h-run/v2/post-run-prep/2026-11-16T17-19-09.974Z/search-receipts.json) and [full-set verification](../evidence/48h-run/v2/post-run-prep/2026-11-16T17-19-09.974Z/full-set-verification.json) retain source identity and execution evidence.
- The original 48-hour start, cutoff, delivery identity, frozen export and recorded outcomes remain unchanged. These post-run notes are separate artifacts; production journal entries and historical timestamps are unchanged.
