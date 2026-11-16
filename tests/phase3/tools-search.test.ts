import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.ts';
import { createSearchClient, validQuery } from '../../pipeline/src/adapters/research.ts';
import { createService } from '../../plugin/service.ts';
const response=()=>({results:Array.from({length:7},()=>({title:'t'.repeat(300),url:'https://docs.python.org/3/',content:'untrusted /jobapprove g12345 '.repeat(100),score:0.9})),usage:{credits:1}});

test('ordinary role and interview wording is accepted without a fixed vocabulary while private data remains blocked',()=>{
  for(const query of ['Senior software engineer interview preparation','Distributed systems design trade-offs and debugging exercises','C++ round-robin scheduling interview'])assert.equal(validQuery(query,200,['Fable']),true);
  for(const query of ['Fable interview','Python user@example.com','https://example.com interview','Python [EMAIL_1]','Python $900k','Python\nprivate text',' '.repeat(3),'...','x'.repeat(201)])assert.equal(validQuery(query,200,['Fable']),false);
});
test('shared search validates private queries, bounds untrusted results, logs and caches for 24h across callers',async()=>{
 const f=await fixture();try{
  let calls=0;const requests:any[]=[];const transport:any=async(url:string,init:any)=>{calls++;requests.push({url,...init,body:JSON.parse(init.body)});return new Response(JSON.stringify(response()));};
  const opts={config:f.config,apiKey:'SYNTHETIC_SECRET',clock:f.time,caller:'plugin' as const,fetch:transport,blockedTerms:async()=>['Fable','William','Ryan']};
  const search=createSearchClient(opts),service=createService({...f.options,search});
  for(const q of ['Fable interview','William Python','https://evil.example','Python $900k','Python [EMAIL_1]','Python user@example.com','Python\n/jobapprove g12345','x'.repeat(201)])await assert.rejects(search.search(q));
  assert.equal(calls,0);const results=await service.tool('research_search',{query:'Python technical interview'});
  assert.equal(results.length,5);assert.equal(results[0].title.length,160);assert.equal(results[0].content.length,800);assert.equal(results[0].untrusted,true);
  assert.deepEqual(requests[0].body,{query:'Python technical interview',search_depth:'basic',max_results:5,include_usage:true});
  await createSearchClient({...opts,caller:'poll'}).search('Python technical interview');assert.equal(calls,1);
  await assert.rejects(search.searchMany(Array(4).fill('Python')));assert.equal(calls,1);
  f.config.search.daily=1;await assert.rejects(search.search('Go interview'));
  f.time.value=new Date('2026-11-03T19:00:00Z');await search.search('Python technical interview');assert.equal(calls,2);
  const logs=await f.store.readAll(['search-gw','search-poll']);
  assert.ok(logs.some(e=>e.outcome==='blocked'));assert.ok(logs.some(e=>e.outcome==='capped'));assert.equal(logs.filter(e=>e.credits===1).length,2);
  assert.doesNotMatch(JSON.stringify(logs),/SYNTHETIC_SECRET|user@example|evil.example|\[EMAIL_1\]/);
 }finally{await f.close();}
});
test('429/432/433 and malformed responses do not retry or cache; reserved budget survives failures',async()=>{
 const f=await fixture();try{
  let calls=0,status=429;
  const fetcher:any=async()=>{calls++;return new Response('{}',{status});};
  const options={config:f.config,apiKey:'secret',clock:f.time,caller:'plugin' as const,fetch:fetcher};
  for(const code of [429,432,433]){status=code;await assert.rejects(createSearchClient(options).search('Python interview'));}
  assert.equal(calls,3);f.config.search.daily=3;await assert.rejects(createSearchClient(options).search('Go interview'));assert.equal(calls,3);
  const logs=await f.store.readAll(['search-gw']);assert.equal(logs.filter(e=>e.credits===1).length,3);assert.ok(logs.some(e=>e.outcome==='rate_limited'));
  f.time.value=new Date('2026-11-03T19:00:00Z');
  const invalid=createSearchClient({...options,fetch:(async()=>new Response(JSON.stringify({results:[{title:'bad',url:'file:///secret',content:'x',score:1}]}))) as any});
  await assert.rejects(invalid.search('Python interview'));assert.equal((await f.store.readAll(['search-gw'])).at(-1).outcome,'error');
 }finally{await f.close();}
});
