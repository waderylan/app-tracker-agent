import type { ModelClient, ModelRequest } from '../../../router/clients.ts';

export function scriptedClient(handler: (request: ModelRequest, call: number) => any | Promise<any>, model='fixture-model'): ModelClient & {requests:ModelRequest[]} {
  const requests:ModelRequest[]=[];
  return {requests,async complete(request) {
    requests.push(request);
    const value=await handler(request,requests.length);
    return {value,model,latency_ms:1,tokens_in:12,tokens_out:4};
  }};
}
export const fixtureDomains={ats:['ats.example'],oa:['assessment.example'],scheduling:['schedule.example'],agency:['agency.example']};
export const fixtureMail={id:'gmail-a',messageId:'<fixture-a@ats.example>',threadId:'thread-a',from:'Fable Talent <fable@ats.example>',subject:'Application for AI Engineer',receivedAt:'2026-11-02T12:00:00.000Z',body:'Fable received your application for AI Engineer on 2026-11-02. Contact jobs@fable.example; compensation $120k.'};
export const classification={label:'application_received',stage:null,deadline:null,event_start:null,event_end:null};
export const extraction={company:'Fable',role:'AI Engineer',applied_date:'2026-11-02'};
