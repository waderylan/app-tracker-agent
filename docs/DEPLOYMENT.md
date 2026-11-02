# Deployed instance

This is the authoritative document for the current deployment and how to operate it. [PRODUCT_SPEC.md](PRODUCT_SPEC.md) owns the product design; [SCOPE.md](../SCOPE.md) owns phase status. Evidence files record individual checks.

Last live check: **2026-11-02 17:38 UTC**. The Instance reports Running, generation 2, with the image below. Public `/startupz` and `/readyz` return 200. Full Phase 1 acceptance is recorded at 2026-11-02 09:13 UTC; this later read-only check does not rerun model or recovery tests.

## Current resources

| Resource | Deployed value |
| --- | --- |
| Google Cloud project | `csci-599-hw3` |
| Region | `us-west1` |
| Resource type and name | Cloud Run **Instance**, `job-assistant` |
| Container | `assistant` |
| Public gateway | https://job-assistant-533271794884.us-west1.run.app |
| Allocation | 2 configured vCPUs, 2 GiB RAM |
| Restart policy | `OnFailure` |
| Runtime identity | `agent-runtime@csci-599-hw3.iam.gserviceaccount.com` |
| Process user | `node`, UID/GID 1000; effective Linux capabilities zero |
| State bucket | `gs://csci-599-hw3-agent-state` |
| Image repository | `us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant` |
| OpenClaw base | `2026.10.9`, pinned by digest in [Dockerfile](../deploy/Dockerfile) |
| Tailscale | `v1.102.4`, userspace networking |
| Implementation checkout | `main`, with Phase 1 merged. Phase 1 completion commit `8284750`; future phase branches inherit the current `main`. |
| Latest verified healthy boot | `4d64edbd-65d9-4d6c-985f-36fc39541360` |

Running application image:

```text
us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant@sha256:f94d0dc8a8bf0bc2a37eb105af4f54f6efbcb74cfd60b8eb0e54df6ce7c93812
```

The image digest identifies deployed code. A local Git commit, image tag or successful update request does not identify the running container. Documentation-only commits do not require a new image.

The instance runs continuously, including idle time. Google describes its CPU allocation as shared capacity with bursting; configured CPU count does not measure continuously available dedicated cores. See [CPU allocation](https://docs.cloud.google.com/run/docs/configuring/instances/cpu) and the **Instances** section of [pricing](https://cloud.google.com/run/pricing).

## Available interfaces

| Interface | How to use it |
| --- | --- |
| Telegram | Message the configured bot from an allowed owner account. Bot identity and sender IDs are in the ignored account registry. |
| Browser | Open the gateway URL, enter the gateway password, and approve this browser from the host. |
| Host shell | Run `python deploy/local/gateway-host.py` from this checkout. |
| External administrative CLI | Use a signed device identity and obtain host approval for the requested operator scopes. |
| Read-only public checks | GET `/startupz` and `/readyz`; the transport probe below also checks WebSocket upgrade. |

Phase 1 supplies the connected gateway, model access, restricted plugin skeleton, persistence and maintenance jobs. The eleven tool definitions and `/approve`, `/reject`, `/pending`, `/jobstatus`, `/forget` commands are explicit stubs. They perform no job actions. Mail/calendar adapters belong to P2-6, and poll/briefing/recap registration belongs to P4-5.

## Credentials and local dependencies

- `docs/ACCOUNTS.md` in the main checkout owns account identities, bot details and private credential locations. It is gitignored and absent from worktrees. Use `git worktree list` to locate the main checkout; do not copy the registry into committed docs.
- The runtime service account reads named Secret Manager secrets through environment references and mounted files. [cloud.ts](../deploy/cloud.ts) defines those bindings; [cloud-secret-delivery.json](../evidence/checks/cloud-secret-delivery.json) records verification.
- The cloud OpenAI OAuth grant uses the USC identity in the account registry. Laptop and cloud use separate grants. A refresh-token grant runs in one runtime at a time.
- On initial boot, [auth.ts](../deploy/auth.ts) writes the OpenAI profile through OpenClaw's public provider-auth SDK into canonical local SQLite. Restored boots use the profile retained in the snapshot.
- The cloud receives a tagged Tailscale auth key. The Tailscale administration API token stays on the laptop.
- Laptop Tailscale and Ollama remain running and the laptop remains awake for Gemma access. Use the tailnet target in the account registry and runtime configuration; changing physical Wi-Fi does not require changing that target.

## Model and network configuration

| Route | Active configuration |
| --- | --- |
| Primary | `openai/gpt-5.6-sol`, ChatGPT OAuth transport, OpenClaw agent runtime |
| Local fallback | `ollama/gemma4:e4b`, native Ollama API, 29,000-token context |
| OpenAI endpoint | `https://chatgpt.com/backend-api/codex`, adapter `openai-chatgpt-responses` |
| Gateway-facing Ollama endpoint | `http://127.0.0.1:11435` |

[openclaw.template.json](../deploy/openclaw.template.json) explicitly declares the OpenAI model metadata and `agentRuntime.id: "openclaw"`. Keep that configuration together when changing models; [config.ts](../deploy/config.ts) validates it. The local integration check exercises the actual OpenAI provider context as well as the recording stub.

The local-model connection is:

```text
cloud gateway -> loopback forwarder :11435 -> Tailscale SOCKS :1055
              -> laptop tailnet :11434 -> Tailscale Serve -> loopback Ollama :11434
```

The tailnet policy permits the cloud agent tag to the laptop's Ollama TCP port. Ollama listens on laptop loopback. The configured provider uses the native API, without a `/v1` suffix.

## Gateway and startup

- Public port 8080 is the application gate. OpenClaw listens on loopback port 18789. The gate opens access after startup checks pass.
- Cloud Run terminates HTTPS. The gateway's public origin and Control UI allowed origin are the public URL in the resource table. The browser terminal is disabled.
- The gate removes incoming proxy and Tailscale identity headers and rebuilds forwarded attribution from its socket peer and configured public origin. The gateway trusts only `127.0.0.1` for this proxy hop.
- The managed startup probe and supervisor allow ten minutes. Individual cold gateway RPC waits are bounded at up to 120 seconds within the startup budget. Cold startup takes several minutes.
- The supervisor validates static policy and starts the gateway, which performs native config validation. It uses one authenticated protocol-4 loopback connection to inspect jobs, ensure the main session, inspect effective tools and perform real OpenAI OAuth inference.
- Effective tools must equal the eleven named plugin tools in the template. Minimal profile, explicit tool names and denied runtime/filesystem/web tools remain enforced. Heartbeat, dreaming and background memory writers are disabled. Disabled monitor rows may exist.
- The supervisor converges two active hourly command jobs: `snapshot` and `logexport`. Stable declaration keys prevent duplicate maintenance jobs.
- Initial read-only admission retries eligible transient unavailability within the startup deadline. Maintenance registration retries the recognized SQLite admission rollback with its declaration key. Other mutation and permission errors fail the check.
- The supervisor writes an isolation report, emits `healthy`, opens the gate and monitors loopback `/healthz` every 30 seconds. Three consecutive failures with a five-second request timeout stop the process nonzero for `OnFailure` recovery.
- Automatic cloud checks then test bucket append visibility and actual Gemma inference. `cloud_probes_complete` records their completion. Public readiness alone does not prove current Gemma availability.

## Check the live instance

These commands are read-only and target HW3 explicitly.

```powershell
gcloud beta run instances describe job-assistant --project=csci-599-hw3 --region=us-west1 --format=json
```

Use v2 readback to check the actual imported image, resource limits and restart policy. The access token stays in a shell variable:

```powershell
$deploymentToken = gcloud auth print-access-token --project=csci-599-hw3
$deploymentState = Invoke-RestMethod -Uri 'https://run.googleapis.com/v2/projects/csci-599-hw3/locations/us-west1/instances/job-assistant' -Headers @{ Authorization = "Bearer $deploymentToken" }
$deploymentState | Select-Object generation,observedGeneration,restartPolicy,terminalCondition,containerStatuses | ConvertTo-Json -Depth 8
$deploymentState.containers | Select-Object name,resources,startupProbe | ConvertTo-Json -Depth 8
Remove-Variable deploymentToken
```

Check public health directly; both commands should print `200`:

```powershell
(Invoke-WebRequest -UseBasicParsing 'https://job-assistant-533271794884.us-west1.run.app/startupz').StatusCode
(Invoke-WebRequest -UseBasicParsing 'https://job-assistant-533271794884.us-west1.run.app/readyz').StatusCode
```

Check readiness and WebSocket transport together:

```powershell
node deploy/cloud-probes.ts run --execute --probe gateway --base-url https://job-assistant-533271794884.us-west1.run.app
```

This checks transport, not authenticated pairing. Public `/healthz` receives a Google Frontend 404; internal liveness uses loopback `/healthz`.

Read lifecycle events without dumping credentials or model payloads:

```powershell
gcloud logging read 'resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND jsonPayload.event:*' --project=csci-599-hw3 --limit=30 --order=desc --format='table(timestamp,jsonPayload.boot_id,jsonPayload.event,jsonPayload.stage,jsonPayload.error,jsonPayload.detail,jsonPayload.rpc_code,jsonPayload.rpc_detail_code)'
```

Use the boot ID and stage to identify a check. Save raw diagnostic output in ignored `scratch/`; inspect and redact it before copying excerpts into evidence or chat. Record actual running-image readback before interpreting code changes.

### Read failures

List recent boot, watchdog and flush failures:

```powershell
gcloud logging read 'resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND (jsonPayload.event="boot_failed" OR jsonPayload.event="gateway_unhealthy" OR jsonPayload.event="flush_failed" OR jsonPayload.event="cloud_probe_failed")' --project=csci-599-hw3 --freshness=24h --limit=20 --order=desc --format='table(timestamp,jsonPayload.boot_id,jsonPayload.event,jsonPayload.stage,jsonPayload.error,jsonPayload.detail,jsonPayload.rpc_code,jsonPayload.rpc_detail_code)'
```

Read the lifecycle for one boot; replace `BOOT_ID` with the ID from the failure or latest startup:

```powershell
gcloud logging read 'resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND jsonPayload.boot_id="BOOT_ID"' --project=csci-599-hw3 --limit=60 --order=asc --format='table(timestamp,jsonPayload.event,jsonPayload.stage,jsonPayload.error,jsonPayload.detail,jsonPayload.rpc_code,jsonPayload.rpc_detail_code)'
```

Read platform errors that may occur before application lifecycle logging starts:

```powershell
gcloud logging read 'resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND severity>=ERROR' --project=csci-599-hw3 --freshness=24h --limit=20 --order=desc --format='table(timestamp,severity,logName,textPayload,jsonPayload.message)'
```

Inspect platform output locally and redact it before sharing. A failure row identifies its own boot; check the current boot and current public health before treating that row as a present outage.

## Browser and CLI pairing

1. Open the public gateway and enter its password from the account registry's credential location.
2. Record the request ID displayed by the intended browser or signed CLI.
3. Open the host shell from this checkout:

   ```powershell
   python deploy/local/gateway-host.py
   ```

4. Confirm the host banner names the expected project, instance, container and image.
5. List requests and approve the matching request using the loopback client below.
6. Confirm the browser is connected or the signed CLI has its approved scopes. Exit the host shell when finished.

The helper handles Windows certificate, known-host and proxy-command path quoting within its process. It does not modify the installed SDK. Host SSH starts a root administrative shell without the application environment; the gateway process remains UID 1000.

Run this on the host to list pending requests. It reads the supervisor password into memory and prints only request IDs and client types:

```sh
/usr/local/bin/node --input-type=module <<'NODE'
import { readFileSync } from 'node:fs';
import { connectGateway } from '/opt/a3/deploy/gateway.ts';
const prefix = 'GATEWAY_PASSWORD=';
const password = readFileSync('/proc/1/environ', 'utf8')
  .split('\0').find(value => value.startsWith(prefix))?.slice(prefix.length);
if (!password) throw new Error('Supervisor password is unavailable');
const client = await connectGateway(password);
try {
  const result = await client.request('device.pair.list', {});
  console.log(result.pending.map(({ requestId, clientId }) => ({ requestId, clientId })));
} finally { client.close(); }
NODE
```

To approve, replace that snippet's `try` body with:

```js
const requestId = 'REQUEST_ID_FROM_THE_INTENDED_CLIENT';
await client.request('device.pair.approve', { requestId });
console.log({ requestId, approved: true });
```

A password authenticates the connection; approved device identity supplies the remote operator scopes. Snapshot recovery clears device pairing. Re-enter the gateway password if the browser retains a device token, then approve the new request. Keep device approval enabled.

## State and restart

| Data | Location |
| --- | --- |
| Live OpenClaw SQLite | `/home/node/.openclaw` on local container storage |
| Bucket mount | `/mnt/agent-state` |
| Workspace | `/mnt/agent-state/workspace` |
| Completed snapshots | Bucket `snapshots/` |
| Lifecycle and exported logs | Bucket `logs/<boot-id>/` |
| Startup reports | Bucket `isolation/startup-<boot-id>.json` |
| Cloud probes | Bucket `checks/<boot-id>/` |

Snapshots use consistent SQLite backup, a file manifest and completion checksums. Restore selects a complete validated snapshot. The retained OpenAI OAuth profile is the explicit credential exception; device pairing and other credential classes are filtered. Workspace files persist in the bucket.

For an authorized restart, capture the UTC request time, stop, wait for Stopped and inspect the shutdown receipt before starting. Check `logs/<boot-id>/shutdown.json` and its referenced completed snapshot. The tested flush completes in about 7.5 seconds after a stop request; a configurable 60-second grace value is not verified in API readback.

```powershell
gcloud beta run instances stop job-assistant --project=csci-599-hw3 --region=us-west1 --quiet
gcloud beta run instances start job-assistant --project=csci-599-hw3 --region=us-west1 --quiet
```

These are two ordered operations. Inspect the receipt between them. After start, check the new boot ID, `state_restored`, `healthy`, public readiness and model probes. Approve devices again when recovery clears their pairing.

## Deploy a change

1. Read the account registry and current live readback. Preserve the bucket, secrets and runtime identity.
2. Install locked local dependencies with `npm ci --ignore-scripts`, then run checks relevant to the change. The integration commands are `node deploy/local/phase1.ts plugin` and `node deploy/local/phase1.ts system`; these use local fixtures. The system check uses the `a3-phase1:local` image.
3. Build and publish the image to the repository in the resource table. Use [cloud.ts](../deploy/cloud.ts) to render `instanceManifest` with the current origin and private Ollama target. Its planner prints commands and executes no deployment.
4. Keep rendered manifests and build output in ignored `scratch/`. Quote comma-delimited CLI flags in PowerShell, or use the JSON manifest.
5. Apply the reviewed manifest with explicit project and region:

   ```powershell
   gcloud beta run instances replace scratch/phase1/instance.json --project=csci-599-hw3 --region=us-west1
   ```

6. Compare v2 `containerStatuses.imageDigest` with the published linux/amd64 manifest. Inspect lifecycle events and wait through the configured startup allowance.
7. Verify authenticated access, actual OAuth and Gemma inference, effective tool inventory and any affected recovery behavior. The saved-evidence gate is `node deploy/local/phase1.ts gate`; its PASS is a record of those saved checks, not a fresh live test.
8. Update this document's verification time, image, resource table and changed operating instructions. Update the corresponding evidence and phase review; keep credentials out of both.

If a fresh Instance is needed, first obtain a verified snapshot and save its configuration. Recreation targets only `job-assistant`; retain its existing bucket, secrets, runtime identity and registry. Read back the resolved image after creation.

## Evidence and maintenance

- [cloud-deployment.json](../evidence/checks/cloud-deployment.json): full acceptance readback and immutable image.
- [cloud-oauth-probe.json](../evidence/checks/cloud-oauth-probe.json): actual OAuth inference.
- [startup-report-cloud.json](../evidence/isolation/startup-report-cloud.json): runtime user, capabilities and effective tools.
- [first-gemma-call.json](../evidence/routing/first-gemma-call.json): real inference from the cloud through the private local-model route.
- [gateway-browser-cloud.json](../evidence/checks/gateway-browser-cloud.json), [gateway-auth-cloud.json](../evidence/checks/gateway-auth-cloud.json), [gateway-wrong-password-cloud.json](../evidence/checks/gateway-wrong-password-cloud.json): pairing, approved access and authentication rejection.
- [sigterm-cloud.json](../evidence/persistence/sigterm-cloud.json), [snapshot-restore-cloud.json](../evidence/persistence/snapshot-restore-cloud.json): flush checksums and retained session identity after recovery.
- [phase1-gate.txt](../evidence/checks/phase1-gate.txt): saved-evidence gate.

Future agents maintain this document when deployment state changes. Raw evidence remains timestamped proof; the product spec and review packets link here for present operating state. Phase 1 credentials, account identities and private connection details stay in the ignored account registry.
