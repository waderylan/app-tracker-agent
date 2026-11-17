import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { STARTUP_TIMEOUT_MS } from './config.ts';

export type CloudOptions = { project: string; region: string; bucket: string; image: string; instance: string };

export function instanceManifest(options: CloudOptions, connection: { publicOrigin: string; ollamaHost: string; graderOrigin?: string }) {
  deploymentPlan(options);
  const origin = new URL(connection.publicOrigin);
  if (origin.origin !== connection.publicOrigin || origin.protocol !== 'https:' || !origin.hostname.startsWith(options.instance + '-') || !origin.hostname.endsWith(`.${options.region}.run.app`)) throw new Error('Use the instance HTTPS origin');
  if (!/^100\.(?:6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.\d{1,3}\.\d{1,3}$/.test(connection.ollamaHost) && !/^[a-z0-9.-]+\.ts\.net$/.test(connection.ollamaHost)) throw new Error('Use the laptop tailnet address');
  if (connection.graderOrigin !== undefined && !/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(connection.graderOrigin)) throw new Error('Use the tailnet HTTPS origin');
  const secretEnv = {
    GATEWAY_PASSWORD: 'a3-gateway-password', TELEGRAM_BOT_TOKEN: 'a3-telegram-bot-token', TAILSCALE_AUTHKEY: 'a3-tailscale-auth',
    GOG_KEYRING_PASSWORD: 'a3-gog-keyring-password', NVIDIA_API_KEY: 'a3-nvidia-api-key', TAVILY_API_KEY: 'a3-tavily-api-key', AI_GATEWAY_API_KEY: 'a3-ai-gateway-api-key',
  };
  const secretFile = (name: string, secret: string, path: string) => ({ name, secret: { secretName: secret, defaultMode: 292, items: [{ key: 'latest', path }] } });
  return {
    apiVersion: 'run.googleapis.com/v1', kind: 'Instance',
    metadata: { name: options.instance, namespace: options.project, labels: { 'cloud.googleapis.com/location': options.region }, annotations: { 'run.googleapis.com/launch-stage': 'BETA', 'run.googleapis.com/ingress': 'all', 'run.googleapis.com/invoker-iam-disabled': 'true' } },
    spec: {
      serviceAccountName: `agent-runtime@${options.project}.iam.gserviceaccount.com`, restartPolicy: 'OnFailure',
      containers: [{
        name: 'assistant', image: options.image, ports: [{ containerPort: 8080 }], resources: { limits: { cpu: '2', memory: '4Gi' } },
        env: [
          ...Object.entries(secretEnv).map(([name, secret]) => ({ name, valueFrom: { secretKeyRef: { name: secret, key: 'latest' } } })),
          ...Object.entries({ RUNTIME_CONFIG: '/run/secrets/runtime/config.json', OPENAI_AUTH_FILE: '/run/secrets/openai/auth.json', GOOGLE_PIPELINE_FILE: '/run/secrets/google/pipeline.json', PUBLIC_ORIGIN: connection.publicOrigin, OLLAMA_TAILNET_HOST: connection.ollamaHost, ...(connection.graderOrigin ? { GRADER_ORIGIN: connection.graderOrigin } : {}), GOG_KEYRING_BACKEND: 'file', NVIDIA_MODEL_ID: 'nvidia/nemotron-3.5-lightning-30b-a3b', NVIDIA_BACKUP_MODEL_ID: 'nvidia/nemotron-3.5-super-vl-120b-a12b', PHASE1_PROBES: '1' }).map(([name, value]) => ({ name, value })),
        ],
        volumeMounts: [{ name: 'state', mountPath: '/mnt/agent-state' }, { name: 'runtime', mountPath: '/run/secrets/runtime' }, { name: 'openai', mountPath: '/run/secrets/openai' }, { name: 'google', mountPath: '/run/secrets/google' }, { name: 'canaries', mountPath: '/run/secrets/canaries' }],
        startupProbe: { httpGet: { path: '/startupz', port: 8080 }, timeoutSeconds: 3, periodSeconds: 5, failureThreshold: STARTUP_TIMEOUT_MS / 5000 },
      }],
      volumes: [{ name: 'state', csi: { driver: 'gcsfuse.run.googleapis.com', readOnly: false, volumeAttributes: { bucketName: options.bucket, mountOptions: 'uid=1000,gid=1000,file-mode=600,dir-mode=700' } } }, secretFile('runtime', 'a3-runtime', 'config.json'), secretFile('openai', 'a3-openai-auth', 'auth.json'), secretFile('google', 'a3-google-pipeline', 'pipeline.json'),secretFile('canaries','a3-canaries','list.json')],
    },
  };
}

export function deploymentPlan(options: CloudOptions) {
  const { project, region, bucket, image, instance } = options;
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project)) throw new Error('Invalid project ID');
  if (!/^[a-z]+-[a-z]+[0-9]$/.test(region)) throw new Error('Invalid region');
  if (!/^[a-z][a-z0-9-]{1,61}[a-z0-9]$/.test(instance)) throw new Error('Invalid instance name');
  if (!/^[a-z0-9][a-z0-9._-]{1,220}[a-z0-9]$/.test(bucket)) throw new Error('Invalid bucket name');
  if (!image.startsWith(`${region}-docker.pkg.dev/${project}/`) || !/^[a-zA-Z0-9./_:@-]+$/.test(image) || !/[:@]/.test(image.split('/').at(-1)!)) throw new Error('Use a tagged or digest-pinned Artifact Registry image in this project and region');
  const account = `agent-runtime@${project}.iam.gserviceaccount.com`;
  const scope = ['--project', project, '--region', region];
  return {
    v: 1,
    status: 'prepared',
    executed: false,
    options,
    runtime: { account, cpu: 2, memory: '4Gi', port: 8080, mountPath: '/mnt/agent-state', restartPolicy: 'on-failure' },
    steps: [
      { id: 'verify-instance-flags', executable: 'gcloud', argv: ['beta', 'run', 'instances', 'replace', '--help'], effect: 'read-only help', verifiedLocally: true },
      { id: 'build', executable: 'docker', argv: ['build', '-f', 'deploy/Dockerfile', '-t', image, '.'], effect: 'local image build', verifiedLocally: false },
      { id: 'publish-image', executable: 'docker', argv: ['push', image], effect: 'registry write; attended', verifiedLocally: false },
      {
        id: 'deploy', executable: 'gcloud',
        argv: ['beta', 'run', 'instances', 'replace', 'scratch/phase1/instance.json', ...scope],
        effect: 'creates or updates an instance; attended', verifiedLocally: false,
        blockedBy: ['Render instanceManifest with the actual HTTPS origin and laptop tailnet target into scratch/phase1/instance.json', 'Provision named secret versions and runtime accessor bindings (F69)', 'Confirm the manifest image digest, startup probe, bucket and runtime identity before applying'],
      },
      { id: 'inspect', executable: 'gcloud', argv: ['beta', 'run', 'instances', 'describe', instance, ...scope, '--format=json'], effect: 'reads instance configuration; attended', verifiedLocally: false },
      { id: 'stop-for-flush-probe', executable: 'gcloud', argv: ['beta', 'run', 'instances', 'stop', instance, ...scope], effect: 'stops instance; attended after pre-stop timestamp capture', verifiedLocally: false },
      { id: 'start-for-restore-probe', request: { method: 'POST', url: `https://run.googleapis.com/v2/projects/${project}/locations/${region}/instances/${instance}:start`, body: {} }, effect: 'starts instance through v2 after shutdown inspection; follow docs/DEPLOYMENT.md and verify a new healthy boot', executed: false },
    ],
    secretBindings: {
      environment: ['GATEWAY_PASSWORD', 'TELEGRAM_BOT_TOKEN', 'TAILSCALE_AUTHKEY', 'GOG_KEYRING_PASSWORD', 'NVIDIA_API_KEY', 'TAVILY_API_KEY', 'AI_GATEWAY_API_KEY'],
      files: { RUNTIME_CONFIG: '/run/secrets/runtime/config.json', OPENAI_AUTH_FILE: '/run/secrets/openai/auth.json', GOOGLE_PIPELINE_FILE: '/run/secrets/google/pipeline.json',CANARIES:'/run/secrets/canaries/list.json' },
      valuesPrinted: false,
      deliveryMechanism: 'Secret Manager environment references and file volumes; F69',
      bootstrap: 'First boot seeds OpenAI OAuth through the provider-auth SDK; restored boots retain the refreshed profile. The mounted pipeline Google grant is imported into the local encrypted gog keyring at boot.',
    },
    nonSecretEnvironment: { PORT: '8080', GOG_KEYRING_BACKEND: 'file', PUBLIC_ORIGIN: 'owner supplies actual HTTPS instance origin', OLLAMA_TAILNET_HOST: 'owner supplies laptop tailnet IP or .ts.net hostname' },
    permissions: { bucket: `object access on gs://${bucket} only`, secrets: 'secretAccessor on named runtime secrets only', logs: 'logWriter', image: `reader on the image repository in ${project}` },
    attendedChecks: [
      'Laptop Tailscale login, tagged ephemeral key, ACL restricted to laptop tcp:11434, and Tailscale Serve to loopback Ollama',
      'Managed startup probe /startupz with a ten-minute budget; application watchdog checks /healthz after readiness',
      'Actual Gemma request through the instance loopback forwarder; record responding model',
      'Bucket append visibility from separate processes; inspect mount configuration',
      'Capture pre-stop timestamp; stop/start; inspect successful shutdown receipt, restore, and resumed health',
      'Inspect Cloud Logging for container stdout and startup isolation report; exported local logs alone do not prove F55',
      'Gateway WebSocket upgrade, real OpenAI OAuth turn, browser authentication and owner-approved pairing from outside the network',
    ],
    expectedCloudEvidence: ['evidence/isolation/startup-report-cloud.json', 'evidence/routing/first-gemma-call.json', 'evidence/persistence/bucket-config.txt'],
    sources: ['docs/assignment/Deployment_Reference.pdf sections 7-9', 'docs/PRODUCT_SPEC.md sections 4.7, 4.8, 8.9; F55, F57, F67-F69'],
    warning: 'This plan executes nothing. Apply the rendered manifest only after checking its resource references. No cloud evidence is produced by planning.',
  };
}

export function parseCloudArgs(args: string[]): CloudOptions {
  if (args[0] !== 'plan') throw new Error('Only plan is supported; no apply or deploy execution mode exists');
  const allowed = new Set(['project', 'region', 'bucket', 'image', 'instance']);
  const flags: Record<string, string> = {};
  for (let i = 1; i < args.length; i += 2) {
    const name = args[i]?.slice(2), value = args[i + 1];
    if (!args[i]?.startsWith('--') || !allowed.has(name) || !value || value.startsWith('--') || flags[name]) throw new Error('Invalid or duplicate cloud plan argument');
    flags[name] = value;
  }
  if ([...allowed].some(key => !flags[key])) throw new Error('Required: plan --project ID --region REGION --bucket NAME --image IMAGE --instance NAME');
  return flags as CloudOptions;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2);
    const plan = args.length ? deploymentPlan(parseCloudArgs(args)) : { status: 'prepared', executed: false, usage: 'node deploy/cloud.ts plan --project ID --region REGION --bucket NAME --image IMAGE --instance NAME', warning: 'Print-only planner; no deployment execution mode exists' };
    process.stdout.write(JSON.stringify(plan, null, 2) + '\n');
  }
  catch (error: any) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
