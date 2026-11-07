# Phase 5 deployment verification: November 7, 2026

- Result: **PASS**. PR #1 is merged into remote main as `60040767fa4b463f8ec154176f0c2bcb86e65480`. That merged implementation is deployed and verified.
- Running image: `us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant@sha256:6dcbd66df9a95a46c41a5280d16fda6cfb0dc3c09a3921b1a6141b9fde21bfb8`. Boot: `78aff435-1c0e-486d-835c-ff5dc95396f8`; generation 21. [Authoritative deployment state](../docs/DEPLOYMENT.md).
- Scope: merge, deploy and verify the running version. The official 48-hour run and remaining Phase 6 acceptance checks stay open.

## Verification

| Check | Result |
| --- | --- |
| Local plugin / packaged-image restart checks | Native exits 0 / 0; six original fixture artifacts are captured separately and restored byte-for-byte |
| Build and registry publish | Native exits 0 / 0; clean tracked-file context excludes ignored credentials and scratch output |
| Image update | Native exit 0; actual imported linux/amd64 digest matches the published digest |
| Running source | Six source-file hashes match merged commit `6004076` |
| State | Old shutdown and snapshot completion checksum pass; new boot records restored state |
| Resources | Identity, storage, secrets/environment, allocation, ports, startup probe, SSH and ingress settings are preserved |
| Public transport | Startup and readiness return 200; WebSocket upgrade succeeds |
| Runtime access | Authenticated reads pass; exactly eleven allowed tools and five active scheduled jobs |
| Providers | Real cloud OAuth and cloud-to-laptop Gemma inference pass |
| Isolation | Runtime UID 1000; no effective Linux capabilities |

## Rollout record

- Image update request: 2026-11-07T20:50:29.010837+00:00; old shutdown completes: 2026-11-07T20:51:43.118Z; new boot is healthy: 2026-11-07T20:58:07.012Z. All times are UTC. Readiness is temporarily unavailable during replacement/startup.
- The existing bounded startup retry handles an admission delay. Startup completes within its configured allowance.
- The Windows SDK host path emits certificate/known-key warnings while completing its read command. Authenticated Cloud Run API and Cloud Storage readbacks independently verify the image and startup results. No SSH trust settings change.
- Jev remains disabled. No benchmark, model download, operator-triggered Gmail/Calendar write or Telegram send occurs. Existing scheduled jobs resume. Browser re-pairing, full cold/warm tool turns and broad production scenarios remain separate.

## Evidence

- [Deployment checks](../evidence/checks/phase6-deployment-2026-11-07.json), [local checks and restored originals](../evidence/checks/phase6-deployment-2026-11-07-local-validation.json), [image/source receipt](../evidence/checks/phase6-deployment-2026-11-07-image.json), [update receipt](../evidence/checks/phase6-deployment-2026-11-07-update.json), [shutdown/snapshot](../evidence/checks/phase6-deployment-2026-11-07-shutdown.json).
- [Live readback](../evidence/checks/phase6-deployment-2026-11-07-live.json), [public transport](../evidence/checks/phase6-deployment-2026-11-07-gateway.json), [independent startup readback](../evidence/checks/phase6-deployment-2026-11-07-independent-startup.json), [runtime isolation](../evidence/isolation/phase6-deployment-2026-11-07-startup.json), [Gemma inference](../evidence/routing/phase6-deployment-2026-11-07-gemma.json).
- [Handoff validation](../evidence/checks/phase6-deployment-2026-11-07-validation.json). Raw administrative output and operational snapshots remain excluded from shared evidence.
