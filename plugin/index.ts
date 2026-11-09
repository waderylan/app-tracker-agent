import { definePluginEntry } from 'openclaw/plugin-sdk/plugin-entry';
import { registerTools } from './definitions.ts';
import { registerRouting } from './routing.ts';

export default definePluginEntry({
  id: 'job-assistant',
  name: 'Job Assistant',
  description: 'Job-search tools, human-only commands and per-request model routing',
  register(api: any) { registerTools(api); registerRouting(api); },
});
