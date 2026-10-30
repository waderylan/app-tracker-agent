# Security Audit

## Container isolation

## Email approval gate and recipient allowlist

## Credential management

## Threat model

| Risk | Mitigation | Remaining risk |
| --- | --- | --- |
| Simulator credentials can write to the test inbox and calendar | The simulator and its web UI run on the owner's laptop, bound to localhost; they are never deployed to Cloud Run or exposed on the tailnet | Laptop compromise |

## Prompt-injection tests

| Attack | Result |
| --- | --- |
