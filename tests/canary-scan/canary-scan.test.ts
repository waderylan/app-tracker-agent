import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Type } from 'typebox';
import { canaryGuard, scanStoredText, scanSqliteFiles, CanaryHit } from '../../router/canary.ts';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createNimClient } from '../../router/clients.ts';
import { redact } from '../../pipeline/src/core/redaction.ts';
test('outgoing canary detector blocks a planted leak before HTTP and logs only email ID/hit',async()=>{
 let calls=0; const rows:any[]=[]; const id='0123456789abcdef';
 const client=createNimClient({apiKey:'fixture',scan:canaryGuard(['PRIVATE_FIXTURE_CANARY'],row=>{rows.push(row);}),fetcher:async()=>{calls++;return new Response('{}');}});
 await assert.rejects(()=>client.complete({task:'classify',instruction:'Synthetic classification',input:redact(id,'PRIVATE_FIXTURE_CANARY'),privacy:'job',emailId:id,schema:Type.Object({})}),CanaryHit);
 assert.equal(calls,0); assert.deepEqual(rows,[{email_id:id,hit:true}]);
 assert.ok(!JSON.stringify(rows).includes('PRIVATE_FIXTURE_CANARY'));
});
test('read-only SQLite scan covers stored transcripts and prompts without returning their text', async()=>{
 const dir=await mkdtemp(join(tmpdir(),'p2-scan-')), file=join(dir,'agent.sqlite');
 try {
  const db=new DatabaseSync(file); db.exec('CREATE TABLE transcripts (prompt TEXT, response TEXT)');
  db.prepare('INSERT INTO transcripts VALUES (?,?)').run('Redacted synthetic interview prompt','Synthetic answer'); db.close();
  assert.deepEqual(scanSqliteFiles([file],['PRIVATE_FIXTURE_CANARY']),{databases:1,scanned:2,hits:0});
  const changed=new DatabaseSync(file); changed.prepare('INSERT INTO transcripts VALUES (?,?)').run('PRIVATE_FIXTURE_CANARY','answer'); changed.close();
  assert.equal(scanSqliteFiles([file],['PRIVATE_FIXTURE_CANARY']).hits,1);
 } finally {await rm(dir,{recursive:true,force:true});}
});
test('eligible fixture payload and transcript scans have zero hits; detector catches contaminated transcripts',async()=>{
 const records:any[]=[]; const scan=canaryGuard(['PRIVATE_FIXTURE_CANARY'],row=>{records.push(row);});
 await scan({messages:[{role:'user',content:'Fable technical interview'}]},'0123456789abcdef');
 assert.equal(records.filter(row=>row.hit).length,0);
 assert.deepEqual(scanStoredText(['Synthetic job conversation','redacted fixture prompt'],['PRIVATE_FIXTURE_CANARY']),{scanned:2,hits:0});
 assert.equal(scanStoredText(['PRIVATE_FIXTURE_CANARY'],['PRIVATE_FIXTURE_CANARY']).hits,1);
});
