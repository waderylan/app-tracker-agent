import { Type } from 'typebox';
import { Check } from 'typebox/value';
import { productionService } from './runtime.ts';

const text = Type.String({ minLength: 1 });
const opt = (schema: any) => Type.Optional(schema);
const fields = (props: Record<string, any>) => Type.Object(props, { additionalProperties: false });
const range = { since: opt(text), until: opt(text) };
const definitions = {
  jobs_list: ['List structured job records without email bodies.', fields({ status: opt(text), stage: opt(text), origin: opt(text), company: opt(text), since: opt(text) })],
  jobs_get: ['Read a job record, stage history, deadlines and pending action IDs.', fields({ record_id: text })],
  jobs_stats: ['Compute application counts, response rate and stage funnel.', fields(range)],
  email_list: ['List redacted metadata of job emails only; non-job content is unavailable.', fields({ label: opt(text), since: opt(text), record_id: opt(text) })],
  email_get: ['Re-fetch one job email and return redacted text; non-job references are refused.', fields({ message_ref: text })],
  email_draft: ['Prepare a pending reply for human review. Never sends. Owner must type /approve <id>.', fields({ record_id: text, to: text, subject: text, body: text })],
  calendar_list: ['Read the calendar snapshot and schedule gaps.', fields(range)],
  calendar_propose: ['Propose an event and report conflicts. Never creates an event; requires /approve <id>.', fields({ title: text, start: text, end: text, record_id: text })],
  kb_propose: ['Propose a bounded preference explicitly stated by the owner. Cannot grant permissions.', fields({ key: text, value: Type.Union([text, Type.Array(text)]) })],
  weather_forecast: ['Read Los Angeles weather from Open-Meteo.', fields({ days: Type.Integer({ minimum: 1, maximum: 7 }) })],
  research_search: ['Search technologies and interview types only. Never include email content, names or addresses.', fields({ query: Type.String({ minLength: 1, maxLength: 200 }) })],
} as const;

export function registerTools(api: { registerTool: (tool: any) => void; registerCommand: (command: any) => void }, factory=productionService) {
  let service: ReturnType<typeof productionService>;
  const get=()=>service ??=factory();
  for (const [name, [description, parameters]] of Object.entries(definitions)) {
    api.registerTool({ name, description, parameters, async execute(_id:string,input:any) {
      try {
        if(!Check(parameters,input))throw new Error('Invalid tool input');
        const result=await get().tool(name,input);
        return { content: [{type:'text',text:JSON.stringify(result)}] };
      } catch { return {isError:true,content:[{type:'text',text:'Request refused or unavailable. No success is confirmed.'}]}; }
    } });
  }
  for (const name of ['approve', 'reject', 'pending', 'jobstatus', 'forget']) {
    api.registerCommand({ name, description: `Human command: ${name}`, acceptsArgs: true, requireAuth: true,
      async handler(context:any) {
        try{return {text:await get().command(name,context)};}
        catch{return {text:'Command refused or unavailable. No success is confirmed.'};}
      },
    });
  }
}
