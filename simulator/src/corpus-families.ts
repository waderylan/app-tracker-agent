import { bindings,digest,type Artifact,type Event } from './model.ts';

function bodyTemplate(artifact:Artifact,event:Event) {
  let text=artifact.body
    .replace(/(?:^|\n)\s*(?:Reference|Notice)\s+[A-Za-z0-9-]+[\s\S]*$/i,'')
    .replace(/^\s*(?:(?:hi|hello|good morning|dear)(?:\s+[^,\n]{1,40})?|William),\s*/i,'')
    .replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[a-z]+/gi,' contact ');
  const facts=Object.values(bindings(event)).filter(Boolean).sort((a,b)=>b.length-a.length);
  for(const fact of facts)text=text.split(fact).join(' fact ');
  return text.replace(/\{\{[a-z_]+\}\}/g,' fact ').toLowerCase();
}

export function auditCorpusFamilies(rows:any[],events:Event[],artifacts:Map<string,Artifact>) {
  const byId=new Map(events.map(event=>[event.id,event]));
  const parents=new Map(rows.map(row=>[row.id,row.id]));
  const find=(id:string):string=>{const parent=parents.get(id);if(!parent)throw new Error('Unknown corpus family member');if(parent===id)return id;const root=find(parent);parents.set(id,root);return root;};
  const seen=new Map<string,string>();
  for(const row of rows) {
    const artifact=artifacts.get(row.id),event=byId.get(row.id);
    if(!artifact||!event)throw new Error('Corpus family input is incomplete');
    const body=bodyTemplate(artifact,event);
    const words=body.replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
    const sentences=body.split(/[.!?]\s+|\n+/).map(sentence=>sentence.replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')).filter(sentence=>sentence.split(' ').length>=12);
    for(const key of [`body:${digest(words)}`,...sentences.map(sentence=>`sentence:${digest(sentence)}`)]) {
      const other=seen.get(key);
      if(other)parents.set(find(row.id),find(other));
      else seen.set(key,row.id);
    }
  }
  const grouped=new Map<string,{dev:string[];test:string[]}>();
  for(const row of rows) {
    if(!['dev','test'].includes(row.split))throw new Error('Invalid corpus split');
    const root=find(row.id),group=grouped.get(root)??{dev:[],test:[]};
    group[row.split as 'dev'|'test'].push(row.id);grouped.set(root,group);
  }
  const families=[...grouped.values()].map(group=>({dev:group.dev.sort(),test:group.test.sort()})).sort((a,b)=>(a.dev[0]??a.test[0]).localeCompare(b.dev[0]??b.test[0]));
  const overlaps=families.filter(group=>group.dev.length&&group.test.length);
  const developmentRows=rows.filter(row=>row.split==='dev').length,testRows=rows.filter(row=>row.split==='test').length;
  return {
    method:'normalized-body-long-sentence-v1',
    corpus_sha256:digest({rows,events,artifacts:[...artifacts.entries()].sort(([a],[b])=>a.localeCompare(b))}),
    development_rows:developmentRows,test_rows:testRows,
    family_count:families.length,overlapping_families:overlaps,
    qualification_ready:developmentRows>0&&testRows>0&&overlaps.length===0,
    limitation:'Detects shared normalized bodies and sentences of at least 12 words; does not prove absence of every semantic similarity.',
    families,
  };
}
