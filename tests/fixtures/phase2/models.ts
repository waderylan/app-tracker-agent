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
export const fixtureBodies={
 technical:'TECHNICAL_INVITE Fable invites you to a technical interview. It starts 2026-11-05T18:00:00Z and ends 2026-11-05T19:00:00Z. All timestamps UTC.',
 offer:'OFFER_DECISION Fable is pleased to offer you the AI Engineer position. Your offer decision deadline is 2026-11-10T18:00:00Z UTC.',
 rejection:'REJECTED_APPLICATION Fable will not proceed with your application. We selected another candidate.',
};
export const extraction={company:'Fable',role:'AI Engineer',applied_date:'2026-11-02'};
