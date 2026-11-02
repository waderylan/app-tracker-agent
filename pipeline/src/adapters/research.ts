import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { clock,localDate } from '../core/clock.ts';
import { jsonl } from '../core/jsonl.ts';
import { acquirePollLock } from '../core/lock.ts';
import { redact } from '../core/redaction.ts';
import { boundedJson,cached,saveCache } from './weather.ts';

const vocabulary=new Set(('python go golang typescript javascript java c c++ c# rust ruby swift kotlin scala sql r matlab julia bash powershell html css react vue angular svelte next.js node.js node express fastapi flask django spring rails .net dotnet kafka postgres postgresql mysql sqlite mongodb redis dynamodb elasticsearch pytorch tensorflow keras hugging face transformers transformer rag retrieval augmented generation vector database databases embeddings llm nlp ai ml machine learning deep neural networks distributed systems docker kubernetes aws azure gcp cloud linux git github cicd ci cd grpc rest graphql websocket websockets tcp http https algorithms algorithm data structures system design coding behavioral technical recruiter screen interview interviews preparation prep practice questions fundamentals basics tutorial examples patterns testing concurrency transactions optimization security architecture deployment performance debugging statistics probability linear algebra computer vision sentiment classification reinforcement fine tuning finetuning evaluation agents agent tools integration orchestration openai langchain llamaindex faiss chroma pinecone weaviate qdrant numpy pandas scikit-learn scipy spark airflow dbt snowflake bigquery redshift s3 ec2 lambda terraform ansible prometheus grafana rust async await oauth jwt encryption for with and in on of to the an a assessment onsite take home work trial new grad').split(' '));
export function validQuery(query:string,maxLength:number,blockedTerms:string[]=[]) {
 if(typeof query!=='string'||!query.trim()||query.length>Math.min(200,maxLength)||/[\r\n\[\]@:$=<>]/.test(query)||redact('0000000000000000',query).text!==query)return false;
 const text=query.toLowerCase().trim();
 if(blockedTerms.some(term=>term.trim()&&text.includes(term.toLowerCase())))return false;
 const words=text.split(/\s+/);return words.every(word=>vocabulary.has(word))&&words.some(word=>!['for','with','and','in','on','of','to','the','an','a'].includes(word));
}
export function createSearchClient(options:{config:any;apiKey:string;caller:'plugin'|'poll';clock?:{now():Date};fetch?:typeof fetch;blockedTerms?:()=>Promise<string[]>}) {
 const {config}=options,time=options.clock ?? clock(),store=jsonl(config.paths.bucketDir),dir=join(config.paths.stateDir,'research-cache');
 async function log(query:string,outcome:string,count=0,credits=0,latency=0,recordId:string|null=null) {
  await store.append(options.caller==='plugin'?'search-gw':'search-poll',{v:1,ts:time.now().toISOString(),type:'search',caller:options.caller,record_id:recordId,query,depth:'basic',result_count:count,credits,latency_ms:latency,outcome});
 }
 return {
  async searchMany(queries:string[],recordId:string|null=null) {
   const limit=options.caller==='poll'?Math.min(4,config.search.perPrep):Math.min(3,config.search.perCall);
   if(!Array.isArray(queries)||!queries.length||queries.length>limit){await log('[capped]','capped');throw new Error('Per-call query cap');}
   const blocked=await options.blockedTerms?.() ?? [];
   if(queries.some(q=>!validQuery(q,config.search.maxQueryLength,blocked))) {await log('[blocked]','blocked');throw new Error('Only technology/interview queries allowed');}
   const lock=await acquirePollLock(join(config.paths.stateDir,'research-lock'),time.now());
   if(!lock)throw new Error('Search busy; retry');
   try {
    const results=[];
    for(const query of queries) {
     const key=query.toLowerCase().trim().replace(/\s+/g,' '),file=join(dir,createHash('sha256').update(key).digest('hex')+'.json');
     const existing=await cached(file);
     if(existing&&time.now().getTime()-Date.parse(existing.ts)>=0&&time.now().getTime()-Date.parse(existing.ts)<86400000) {await log(query,'ok',existing.results.length,0,0,recordId);results.push(existing.results);continue;}
     const logs=await store.readAll(['search-gw','search-poll']);
     // Count reserved requests even when transport failed or the result was lost.
     const budgetFile=join(dir,'budget-'+localDate(time.now())+'.json'),budget=await cached(budgetFile);
     const used=Math.max(budget?.reserved ?? 0,logs.filter(e=>localDate(e.ts)===localDate(time.now())&&e.credits>0).reduce((sum,e)=>sum+e.credits,0));
     if(used>=Math.min(60,config.search.daily)){await log(query,'capped',0,0,0,recordId);throw new Error('Daily search cap');}
     const begun=performance.now();
     await saveCache(dir,budgetFile,{reserved:used+1});
     let data:any;
     try {
      data=await boundedJson('https://api.tavily.com/search',{method:'POST',headers:{authorization:'Bearer '+options.apiKey,'content-type':'application/json'},body:JSON.stringify({query,search_depth:'basic',max_results:5,include_usage:true})},options.fetch);
     }catch(error:any) {await log(query,error.status===429?'rate_limited':'error',0,1,performance.now()-begun,recordId);throw new Error('Search unavailable; no automatic retry');}
     try {
     if(!Array.isArray(data.results))throw new Error('Invalid search response');
     const trimmed=data.results.slice(0,5).map((r:any)=>{
      if(typeof r.title!=='string'||typeof r.url!=='string'||typeof r.content!=='string'||typeof r.score!=='number'||!Number.isFinite(r.score))throw new Error('Invalid search result');
      const url=new URL(r.url);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Error('Invalid search URL');
      return {title:r.title.slice(0,160),url:r.url.slice(0,1000),content:r.content.slice(0,800),score:Math.max(0,Math.min(1,r.score)),untrusted:true};
     });
     await saveCache(dir,file,{ts:time.now().toISOString(),results:trimmed});
     await log(query,'ok',trimmed.length,1,performance.now()-begun,recordId);results.push(trimmed);
     }catch{await log(query,'error',0,1,performance.now()-begun,recordId);throw new Error('Invalid search response');}
    }
    return results;
   } finally{await lock.release();}
  },
  async search(query:string) {return (await this.searchMany([query]))[0];}
 };
}

