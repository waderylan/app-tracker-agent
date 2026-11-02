import { definePluginEntry } from 'openclaw/plugin-sdk/plugin-entry';
import { registerTools } from './definitions.ts';

export default definePluginEntry({ id: 'job-assistant', name: 'Job Assistant', description: 'Job-search tools and human-only commands', register: registerTools });
