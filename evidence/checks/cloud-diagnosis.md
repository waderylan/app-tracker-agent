# Cloud deployment diagnosis

## Verified

- Project: `csci-599-hw3`; region: `us-west1`; Instance: `job-assistant`.
- Initial boots exit approximately 123 seconds after `state_restored`. Gateway and Tailscale never report starting. The initial error handler suppresses the child-process error, so the exact failing operation is not established.
- Full Doctor repair completes locally but also migrates unrelated state, rewrites configuration and runs checks. The dedicated public provider-auth SDK writes and reads back a synthetic OAuth seed without changing configuration under 1 CPU/2 GiB. `oauth-seed-local.txt` records this check.
- The repaired production image passes startup, graceful shutdown, SQLite chat recovery into fresh local state, and bucket workspace retention. See `boot-local.txt` and `../persistence/snapshot-restore-local.txt`.
- Repaired image index: `sha256:c2bb025a875de0d01308a2f364ad28131e698c332fef72fefa7bcf77f8116ca9`; linux/amd64 manifest: `sha256:2d160377a2a0139b4763637161e41a40d7fbc77de56911f77f38799a1188dd82`.
- Cloud Run accepts image changes in its desired configuration, but its v2 `containerStatuses.imageDigest` remains the old linux/amd64 manifest `sha256:b0e81174d0f1d043d0ed4a711427a4c492d6181b0134d823ffa9df7503d75e8b`. Subsequent boot stack locations also match the old source. Neither the CLI update nor a completed REST patch establishes execution of the repaired image.
- The failed Instance has restart policy `NEVER`. No healthy cloud startup, cloud OAuth inference, cloud isolation report, or cloud Gemma inference is claimed.
- A requested 60-second termination grace does not appear in Instance readback. F68 remains unverified; do not claim that setting is effective.

## Hypotheses

- The initial failure likely occurs at the 120-second Doctor timeout. Timing alone does not prove the cause.
- Updating the failed Instance appears to retain its previously imported image. The backend cause is unknown; the observed mismatch does not establish a general platform limitation.

## Assignment guidance reviewed

- `Assignment_3_Description.md` 3.1: browser OAuth for USC; separate laptop/cloud sign-ins because refresh tokens are single-use.
- `Deployment_Reference.pdf` 5: official compatible image, actual gateway command, native Ollama endpoint and explicit SOCKS forwarding.
- Reference 7: SQLite on local disk, consistent snapshots in Cloud Storage, non-root bucket access.
- Reference 8.2: startup can take several minutes on one CPU; prefer stop then start; SSH requires alpha and OS Login and lacks container environment.
- Reference 8.6 and 9: verify the actual running image, gateway, cloud model, Tailscale, local model, and persistence independently.

## Controlled recovery

- Owner authorizes a fresh deployment, including removing the failed Instance if useful.
- Save its configuration and diagnosis; recreate only this HW3 Instance with the tested linux/amd64 image digest and existing resource references. Preserve the bucket, secrets, registry and identities.
- Verify resolved image digest and startup-stage events before interpreting any authentication or networking result. Keep automatic retries disabled until verified healthy.
- On failure, inspect the identified stage and safe exit/timeout details before changing anything else.

## Fresh-instance result

- Boot `54d866ca-7cd4-4aa2-9653-2449da33f2a0` resolves the repaired digest and passes credential import, Tailscale authentication and native configuration validation.
- At `2026-11-02T07:10:17.947677Z`, Cloud Logging reports: startup HTTP probe fails 48 times, returning 503 `starting`. OpenClaw is still initializing after approximately 171 seconds of gateway startup. This identifies the managed four-minute startup deadline as the fresh boot's failure, rather than a credential rejection.
- The Instance API accepts validation of a ten-minute startup window (`periodSeconds=5`, `failureThreshold=120`). The deployment manifest uses this bounded window; security checks continue to hold public traffic closed until they pass.
- Boot `03aead9a-0c91-452f-a39b-b3c723c468a2` reaches gateway readiness, then its separate automation-inspection CLI hits the 60-second process timeout. Startup checks now use one authenticated loopback protocol-4 WebSocket. Positive and negative authentication, maintenance jobs and fresh-state recovery pass locally.
- Boot `64615852-dbdf-4bfe-bb10-aefc5a26e9ee` hits the same process timeout in the duplicate `config validate` CLI. Startup retains static policy validation and gateway-native configuration validation, and launches no inspection CLI subprocesses. The rebuilt production image passes local startup and fresh-state recovery.

## Primary references

- The OpenAI model context reproduces an empty plugin inventory locally without credentials or inference. Selecting the OpenClaw runtime alone and adding provider activation hints do not resolve it. Declaring the pinned model metadata and ChatGPT OAuth transport restores exactly eleven available tools. The final regression check uses the unchanged plugin manifest; see `openai-tool-inventory-local.json`.

- https://docs.cloud.google.com/run/docs/instances/create-and-manage-instances
- https://docs.cloud.google.com/run/docs/reference/rest/v2/projects.locations.instances
- https://docs.cloud.google.com/run/docs/reference/rest/v2/projects.locations.instances/patch
