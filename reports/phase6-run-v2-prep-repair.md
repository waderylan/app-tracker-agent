# Interview-prep repair results

- Fix commit **b4c09a9**; full-set results committed at **3f0ee6d**. The fix is deployed as part of `317f663` ([DEPLOYMENT.md](../docs/DEPLOYMENT.md#current-deployment)). The [run report](phase6-run-v2.md) holds the original 48-hour results.
- During the run, all 640 rejected prep-query responses came from the query filter and were logged under outcome `invalid_json`; every rejection now also logs a named `reject:<reason>` signal (L77).
- **PASS: all 4/4 interview-prep source cases produce notes.** Coverage includes every source that reached prep generation during the run and one additional future invitation in its frozen context.
- Search accepts ordinary role, seniority, technology and interview wording without a fixed vocabulary (L76). Prep keeps valid candidates from mixed sets when at least two remain.
- Private-data checks, company/person blocks, JSON schemas, query limits, untrusted-result handling and approval gates stay enforced.
- Real NIM and Tavily calls produce 12 successful searches and 4 web-derived prep notes. Outgoing payload canary scans report zero hits.
- Query/privacy and prep regression checks pass.
- Execution: 2026-11-16T17:19:10.055Z through 2026-11-16T17:19:49.210Z, against the real test account with post-run timestamps. Production journal entries and the frozen 48-hour export are unchanged.
- [Full-set verification](../evidence/48h-run/v2/post-run-prep/2026-11-16T17-19-09.974Z/full-set-verification.json).
