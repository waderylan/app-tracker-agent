# Verified cloud deployment procedure

## Runtime and acceptance

- The deployment target is `csci-599-hw3 / us-west1 / job-assistant`. Its public origin is https://job-assistant-533271794884.us-west1.run.app.
- Build the pinned Docker image, publish it to the HW3 registry, and deploy the immutable linux/amd64 manifest digest. Check the actual `containerStatuses.imageDigest` through the v2 API before interpreting a boot result.
- Resource allocation and health supervision follow [PRODUCT_SPEC.md section 4.8](../../docs/PRODUCT_SPEC.md#48-resources). [cloud-resources.json](cloud-resources.json) records the one-CPU trial and the choice of two CPUs for headroom.
- The public provider-auth SDK seeds the OpenAI OAuth profile in canonical local SQLite. Snapshot recovery preserves the live OpenAI profile. Other credential classes remain excluded.
- The gateway validates its configuration during startup. The supervisor uses one authenticated loopback protocol-4 connection for inspection, OAuth inference and maintenance declarations.
- The startup deadline and managed startup probe both allow ten minutes. Cold RPCs have bounded waits. Initial read-only admission may retry transient unavailability; maintenance registration retries only the recognized SQLite admission rollback with its stable declaration key.
- The explicit model definition and OpenClaw runtime selection in [section 8.2](../../docs/PRODUCT_SPEC.md#82-tool-policy-and-self-check) preserve the custom plugin registry. [openai-tool-inventory-local.json](openai-tool-inventory-local.json) verifies the real provider context without credentials or inference.
- Cloud OAuth, isolation, native Gemma inference through Tailscale, and bucket append visibility have actual deployment evidence. [snapshot-restore-cloud.json](../persistence/snapshot-restore-cloud.json) compares the original database session ID with external gateway readback after fresh-instance recovery.
- [sigterm-cloud.json](../persistence/sigterm-cloud.json) verifies a stop-triggered snapshot, exported logs and database checksums. The supported CLI accepts a 60-second grace request, but that value is absent from API readback. No configurable grace-period value is claimed.
- The application proxy rebuilds forwarded attribution and trusts only its IPv4 loopback hop. Public probes use `/startupz` and `/readyz`; the Google frontend returns 404 for public `/healthz`. Internal liveness uses loopback `/healthz`.
- Browser login requires the password and host-approved device pairing. A remote CLI needs a signed, approved device before it receives administrative scopes. [gateway-browser-cloud.json](gateway-browser-cloud.json) and [gateway-auth-cloud.json](gateway-auth-cloud.json) record successful checks.
- Snapshot recovery clears device pairing. Approve the browser and CLI again after recovery.
- Run `node deploy/local/phase1.ts gate` for the saved-evidence gate. Planning output and local fixtures do not establish cloud acceptance.

## Host access and pairing

From the worktree on the laptop:

```powershell
python deploy/local/gateway-host.py
```

The helper targets only HW3. It quotes certificate and known-host paths and uses Windows argument escaping for OpenSSH's proxy process. The installed SDK files remain unchanged. The host banner identifies the project, instance, container and image.

Cloud Run SSH starts a root administrative shell without the container's application environment. The gateway itself runs as UID 1000. Read the supervisor password into memory and use its loopback client; do not print the environment or RPC approval payload.

List pending requests on the host:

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

Approve only the request ID displayed by the intended browser or CLI. Use the same host snippet with the `try` body replaced by:

```js
const requestId = 'REQUEST_ID_FROM_THE_INTENDED_CLIENT';
await client.request('device.pair.approve', { requestId });
console.log({ requestId, approved: true });
```

The browser reconnects after approval. Close the host shell with `exit`.

## Assignment guidance used

- `Assignment_3_Description.md` 3.1: browser OAuth for USC and separate laptop/cloud grants.
- `Deployment_Reference.pdf` 5: compatible image, native Ollama endpoint and explicit SOCKS forwarding.
- Reference 7: local SQLite, consistent bucket snapshots, non-root bucket access.
- Reference 8.2: several-minute cold starts, bounded startup allowance, stop/start and host-access constraints.
- Reference 8.6 and 9: verify actual image, model inference, Tailscale and persistence independently.
